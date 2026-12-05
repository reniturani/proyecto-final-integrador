import { createRequire } from 'node:module'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

const require = createRequire(import.meta.url)
const {
    enviarCorreoVerificacion,
    enviarCorreoRecuperacion,
    } = require('../../services/email.service')

    describe('Servicio de Correos Brevo (email.service.js) - Tests Unitarios', () => {
    const mockFetch = vi.fn()
    const envOriginal = { ...process.env }

    beforeEach(() => {
        vi.clearAllMocks()
        vi.stubGlobal('fetch', mockFetch)
        process.env.BREVO_API_KEY = 'xkeysib-test-api-key-123'
        process.env.BREVO_SENDER_NAME = 'Profy Soporte'
        process.env.BREVO_SENDER_EMAIL = 'no-reply@profy.com'
        process.env.FRONTEND_URL = 'https://profy.vercel.app'
    })

    afterEach(() => {
        vi.unstubAllGlobals()
        process.env = { ...envOriginal }
    })

    test('enviarCorreoVerificacion construye el payload JSON correcto, enlace ?verifyToken y header api-key', async () => {
        mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ messageId: '<msg-verif-001>' }),
        })

        const resultado = await enviarCorreoVerificacion({
        email: 'laura@profy.com',
        nombre: 'Laura',
        token: 'token-verif-abc',
        })

        expect(resultado).toEqual({ messageId: '<msg-verif-001>' })
        expect(mockFetch).toHaveBeenCalledTimes(1)

        const [url, opciones] = mockFetch.mock.calls[0]
        expect(url).toBe('https://api.brevo.com/v3/smtp/email')
        expect(opciones.method).toBe('POST')
        expect(opciones.headers).toEqual({
        accept: 'application/json',
        'api-key': 'xkeysib-test-api-key-123',
        'content-type': 'application/json',
        })

        const body = JSON.parse(opciones.body)
        expect(body.sender).toEqual({
        name: 'Profy Soporte',
        email: 'no-reply@profy.com',
        })
        expect(body.to).toEqual([
        {
            email: 'laura@profy.com',
            name: 'Laura',
        },
        ])
        expect(body.subject).toBe('Verificá tu cuenta en Profy')
        expect(body.htmlContent).toContain('https://profy.vercel.app/?verifyToken=token-verif-abc')
        expect(body.htmlContent).toContain('Laura')
    })

    test('enviarCorreoRecuperacion incluye enlace ?resetToken, código manual y aviso de vencimiento de 15 minutos', async () => {
        mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ messageId: '<msg-reset-002>' }),
        })

        await enviarCorreoRecuperacion({
        email: 'marcos@profy.com',
        nombre: 'Marcos',
        token: 'reset-987654',
        })

        expect(mockFetch).toHaveBeenCalledTimes(1)
        const [, opciones] = mockFetch.mock.calls[0]
        const body = JSON.parse(opciones.body)

        expect(body.subject).toBe('Recuperación de contraseña - Profy')
        expect(body.to).toEqual([{ email: 'marcos@profy.com', name: 'Marcos' }])
        expect(body.htmlContent).toContain('https://profy.vercel.app/?resetToken=reset-987654')
        expect(body.htmlContent).toContain('reset-987654')
        expect(body.htmlContent).toContain('vence en 15 minutos')
    })

    test('lanza una excepción con el detalle del error cuando Brevo responde con status >= 400', async () => {
        mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: async () => ({ message: 'Key not found' }),
        })

        await expect(
        enviarCorreoVerificacion({
            email: 'error@profy.com',
            nombre: 'Test',
            token: 'tok-err',
        })
        ).rejects.toThrow('Error al enviar correo con Brevo (401): Key not found')
    })

    test('usa statusText como respaldo si el cuerpo de error de Brevo no es JSON válido', async () => {
        mockFetch.mockResolvedValue({
        ok: false,
        status: 502,
        statusText: 'Bad Gateway',
        json: async () => {
            throw new Error('Unexpected token')
        },
        })

        await expect(
        enviarCorreoRecuperacion({
            email: 'error@profy.com',
            nombre: 'Test',
            token: 'tok-502',
        })
        ).rejects.toThrow('Error al enviar correo con Brevo (502): Bad Gateway')
    })
})