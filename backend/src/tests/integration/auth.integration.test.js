import { createRequire } from 'node:module'
import { describe, test, expect, vi, beforeEach, afterAll } from 'vitest'

const require = createRequire(import.meta.url)
const crypto = require('node:crypto')
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const request = require('supertest')

process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto-test-auth-profy'
process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@profy.com'
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminClave123'
process.env.RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY || 'secret-key-test-recaptcha'

const { Estudiante, Profesor, PasswordReset } = require('../../models')
const emailService = require('../../services/email.service')

vi.spyOn(emailService, 'enviarCorreoRecuperacion').mockResolvedValue({
    messageId: '<mock-reset-id>',
    })

    const mockFetch = vi.fn()
    vi.stubGlobal('fetch', mockFetch)

    const spyEstudianteFindOne = vi.spyOn(Estudiante, 'findOne')
    const spyEstudianteFindByPk = vi.spyOn(Estudiante, 'findByPk')
    const spyProfesorFindOne = vi.spyOn(Profesor, 'findOne')
    const spyProfesorFindByPk = vi.spyOn(Profesor, 'findByPk')
    const spyResetDestroy = vi.spyOn(PasswordReset, 'destroy')
    const spyResetCreate = vi.spyOn(PasswordReset, 'create')
    const spyResetFindOne = vi.spyOn(PasswordReset, 'findOne')

    const app = require('../../app')

    describe('Módulo de Autenticación (/api/auth) - Tests de Integración Backend', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true }),
        })
        spyEstudianteFindOne.mockResolvedValue(null)
        spyEstudianteFindByPk.mockResolvedValue(null)
        spyProfesorFindOne.mockResolvedValue(null)
        spyProfesorFindByPk.mockResolvedValue(null)
        spyResetDestroy.mockResolvedValue(1)
        spyResetCreate.mockImplementation(async (data) => data)
        spyResetFindOne.mockResolvedValue(null)
    })

    afterAll(() => {
        vi.unstubAllGlobals()
    })

    describe('POST /api/auth/login - Validación de Google reCAPTCHA', () => {
        test('rechaza con 400 si no se envía recaptchaToken', async () => {
        const res = await request(app).post('/api/auth/login').send({
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            tipo: 'administrador',
        })

        expect(res.status).toBe(400)
        expect(res.body.mensaje).toBe('Debés completar la verificación reCAPTCHA')
        expect(mockFetch).not.toHaveBeenCalled()
        })

        test('rechaza con 401 cuando Google reCAPTCHA invalida el token (success: false)', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({ success: false, 'error-codes': ['invalid-input-response'] }),
        })

        const res = await request(app).post('/api/auth/login').send({
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            tipo: 'administrador',
            recaptchaToken: 'token-captcha-invalido',
        })

        expect(res.status).toBe(401)
        expect(res.body.mensaje).toBe('La verificación reCAPTCHA no es válida')
        expect(mockFetch).toHaveBeenCalledTimes(1)

        const [url, opciones] = mockFetch.mock.calls[0]
        expect(url).toBe('https://www.google.com/recaptcha/api/siteverify')
        expect(opciones.method).toBe('POST')
        expect(opciones.body.toString()).toContain(`secret=${process.env.RECAPTCHA_SECRET_KEY}`)
        expect(opciones.body.toString()).toContain('response=token-captcha-invalido')
        })

        test('devuelve 500 si falla la comunicación con el servidor de Google reCAPTCHA', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 503,
        })

        const res = await request(app).post('/api/auth/login').send({
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            tipo: 'administrador',
            recaptchaToken: 'token-captcha-valido',
        })

        expect(res.status).toBe(500)
        expect(res.body.mensaje).toBe('Error interno del servidor')
        })
    })

    describe('POST /api/auth/login - Roles y credenciales', () => {
        test('permite iniciar sesión como administrador y devuelve un JWT con tipo administrador', async () => {
        const res = await request(app).post('/api/auth/login').send({
            email: process.env.ADMIN_EMAIL,
            password: process.env.ADMIN_PASSWORD,
            tipo: 'administrador',
            recaptchaToken: 'token-captcha-valido',
        })

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe('Login exitoso')
        expect(res.body.token).toBeTruthy()

        const payload = jwt.verify(res.body.token, process.env.JWT_SECRET)
        expect(payload).toMatchObject({ id: 'admin', tipo: 'administrador' })
        })

        test('permite iniciar sesión como profesor verificado y devuelve un JWT con su id', async () => {
        const passwordHash = await bcrypt.hash('ProfeClave123', 10)
        spyProfesorFindOne.mockResolvedValue({
            id_profesor: 14,
            email: 'profe@profy.com',
            password: passwordHash,
            verificado: true,
            token_verificacion: null,
        })

        const res = await request(app).post('/api/auth/login').send({
            email: 'profe@profy.com',
            password: 'ProfeClave123',
            tipo: 'profesor',
            recaptchaToken: 'token-captcha-valido',
        })

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe('Login exitoso')

        const payload = jwt.verify(res.body.token, process.env.JWT_SECRET)
        expect(payload).toMatchObject({ id: 14, tipo: 'profesor' })
        })

        test('permite iniciar sesión como estudiante verificado y devuelve un JWT con su id', async () => {
        const passwordHash = await bcrypt.hash('EstuClave123', 10)
        spyEstudianteFindOne.mockResolvedValue({
            id_estudiante: 27,
            email: 'estudiante@profy.com',
            password: passwordHash,
            verificado: true,
            token_verificacion: null,
        })

        const res = await request(app).post('/api/auth/login').send({
            email: 'estudiante@profy.com',
            password: 'EstuClave123',
            tipo: 'estudiante',
            recaptchaToken: 'token-captcha-valido',
        })

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe('Login exitoso')

        const payload = jwt.verify(res.body.token, process.env.JWT_SECRET)
        expect(payload).toMatchObject({ id: 27, tipo: 'estudiante' })
        })

        test('rechaza con 401 credenciales incorrectas en cualquiera de los roles', async () => {
        const passwordHash = await bcrypt.hash('ClaveReal123', 10)
        spyProfesorFindOne.mockResolvedValue({
            id_profesor: 14,
            email: 'profe@profy.com',
            password: passwordHash,
            verificado: true,
            token_verificacion: null,
        })

        const resAdmin = await request(app).post('/api/auth/login').send({
            email: process.env.ADMIN_EMAIL,
            password: 'PasswordIncorrecta',
            tipo: 'administrador',
            recaptchaToken: 'token-captcha-valido',
        })
        expect(resAdmin.status).toBe(401)
        expect(resAdmin.body.mensaje).toBe('Credenciales incorrectas')

        const resProfe = await request(app).post('/api/auth/login').send({
            email: 'profe@profy.com',
            password: 'OtraPassword',
            tipo: 'profesor',
            recaptchaToken: 'token-captcha-valido',
        })
        expect(resProfe.status).toBe(401)
        expect(resProfe.body.mensaje).toBe('Credenciales incorrectas')
        })

        test('rechaza con 403 cuentas con verificado === false y token de verificación pendiente', async () => {
        const passwordHash = await bcrypt.hash('EstuClave123', 10)
        spyEstudianteFindOne.mockResolvedValue({
            id_estudiante: 31,
            email: 'sinverificar@profy.com',
            password: passwordHash,
            verificado: false,
            token_verificacion: 'token-pendiente-123',
        })

        const res = await request(app).post('/api/auth/login').send({
            email: 'sinverificar@profy.com',
            password: 'EstuClave123',
            tipo: 'estudiante',
            recaptchaToken: 'token-captcha-valido',
        })

        expect(res.status).toBe(403)
        expect(res.body.mensaje).toBe(
            'Debés verificar tu correo electrónico antes de iniciar sesión'
        )
        })
    })

    describe('POST /api/auth/verify-email', () => {
        test('activa la cuenta (verificado: true, token_verificacion: null) con un token válido', async () => {
        const mockSave = vi.fn().mockResolvedValue(true)
        const usuarioPendiente = {
            id_profesor: 9,
            verificado: false,
            token_verificacion: 'token-verif-valido',
            save: mockSave,
        }
        spyProfesorFindOne.mockResolvedValue(usuarioPendiente)

        const res = await request(app).post('/api/auth/verify-email').send({
            token: 'token-verif-valido',
        })

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe('¡Cuenta verificada con éxito! Ya podés iniciar sesión.')
        expect(usuarioPendiente.verificado).toBe(true)
        expect(usuarioPendiente.token_verificacion).toBeNull()
        expect(mockSave).toHaveBeenCalledTimes(1)
        })

        test('rechaza con 400 tokens inexistentes o ya utilizados', async () => {
        const res = await request(app).post('/api/auth/verify-email').send({
            token: 'token-inexistente-o-usado',
        })

        expect(res.status).toBe(400)
        expect(res.body.mensaje).toBe(
            'El enlace de verificación no es válido o ya fue utilizado'
        )
        })
    })

    describe('POST /api/auth/forgot-password y POST /api/auth/reset-password', () => {
        test('forgot-password genera token con expiración de 15 minutos, guarda su hash SHA-256 y envía correo por Brevo', async () => {
        spyEstudianteFindOne.mockResolvedValue({
            id_estudiante: 18,
            nombre: 'Sofía',
            email: 'sofia@profy.com',
        })

        const antes = Date.now()
        const res = await request(app).post('/api/auth/forgot-password').send({
            email: '  SOFIA@profy.com ',
        })
        const despues = Date.now()

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe(
            'Si el correo está asociado a una cuenta, recibirás instrucciones para restablecer tu contraseña.'
        )

        expect(spyResetDestroy).toHaveBeenCalledWith({
            where: { usuario_id: 18, tipo_usuario: 'estudiante' },
        })

        expect(spyResetCreate).toHaveBeenCalledTimes(1)
        const registroCreado = spyResetCreate.mock.calls[0][0]
        expect(registroCreado.usuario_id).toBe(18)
        expect(registroCreado.tipo_usuario).toBe('estudiante')

        const expMs = new Date(registroCreado.expiracion).getTime()
        const quinceMinMs = 15 * 60 * 1000
        expect(expMs).toBeGreaterThanOrEqual(antes + quinceMinMs - 1000)
        expect(expMs).toBeLessThanOrEqual(despues + quinceMinMs + 1000)

        expect(emailService.enviarCorreoRecuperacion).toHaveBeenCalledTimes(1)
        const payloadMail = emailService.enviarCorreoRecuperacion.mock.calls[0][0]
        expect(payloadMail.email).toBe('sofia@profy.com')
        expect(payloadMail.nombre).toBe('Sofía')

        const hashEsperado = crypto
            .createHash('sha256')
            .update(payloadMail.token)
            .digest('hex')
        expect(registroCreado.token_hash).toBe(hashEsperado)
        })

        test('reset-password rechaza con 400 tokens vencidos y los elimina', async () => {
        const mockDestroySolicitud = vi.fn().mockResolvedValue(true)
        spyResetFindOne.mockResolvedValue({
            usuario_id: 18,
            tipo_usuario: 'estudiante',
            token_hash: 'hash-vencido',
            expiracion: new Date(Date.now() - 60 * 1000),
            destroy: mockDestroySolicitud,
        })

        const res = await request(app).post('/api/auth/reset-password').send({
            token: 'token-vencido-123',
            nuevaPassword: 'NuevaPassword123',
        })

        expect(res.status).toBe(400)
        expect(res.body.mensaje).toBe('El token ha expirado. Solicitá uno nuevo')
        expect(mockDestroySolicitud).toHaveBeenCalledTimes(1)
        })

        test('reset-password actualiza la contraseña hasheada con bcrypt y limpia el token usado', async () => {
        const mockSaveUsuario = vi.fn().mockResolvedValue(true)
        const mockDestroySolicitud = vi.fn().mockResolvedValue(true)

        const usuarioMock = {
            id_profesor: 5,
            password: 'hash-anterior',
            save: mockSaveUsuario,
        }

        spyResetFindOne.mockResolvedValue({
            usuario_id: 5,
            tipo_usuario: 'profesor',
            token_hash: 'hash-valido',
            expiracion: new Date(Date.now() + 10 * 60 * 1000),
            destroy: mockDestroySolicitud,
        })
        spyProfesorFindByPk.mockResolvedValue(usuarioMock)

        const res = await request(app).post('/api/auth/reset-password').send({
            token: 'token-valido-456',
            nuevaPassword: 'NuevaPasswordSegura99',
        })

        expect(res.status).toBe(200)
        expect(res.body.mensaje).toBe('Contraseña actualizada correctamente')
        expect(usuarioMock.password).not.toBe('NuevaPasswordSegura99')
        expect(await bcrypt.compare('NuevaPasswordSegura99', usuarioMock.password)).toBe(true)
        expect(mockSaveUsuario).toHaveBeenCalledTimes(1)
        expect(mockDestroySolicitud).toHaveBeenCalledTimes(1)
        })
    })
})