import { createRequire } from 'node:module'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

const require = createRequire(import.meta.url)
const jwt = require('jsonwebtoken')
const {
    verificarToken,
    verificarAdministrador,
    verificarEstudiantePropioAdministrador,
    verificarProfesorPropioAdministrador,
    } = require('../../middlewares/auth.middleware')

    const crearMockRes = () => {
    const res = {}
    res.status = vi.fn().mockReturnValue(res)
    res.json = vi.fn().mockReturnValue(res)
    return res
    }

    describe('Middlewares de Seguridad (auth.middleware.js) - Tests Unitarios', () => {
    const SECRET = 'clave-secreta-unit-test-profy'
    const envOriginal = { ...process.env }

    beforeEach(() => {
        process.env.JWT_SECRET = SECRET
    })

    afterEach(() => {
        process.env = { ...envOriginal }
    })

    describe('verificarToken', () => {
        test('decodifica un JWT válido, lo asigna en req.usuario y llama a next()', () => {
        const tokenValido = jwt.sign({ id: 12, tipo: 'profesor' }, SECRET, { expiresIn: '1h' })
        const req = { headers: { authorization: `Bearer ${tokenValido}` } }
        const res = crearMockRes()
        const next = vi.fn()

        verificarToken(req, res, next)

        expect(next).toHaveBeenCalledTimes(1)
        expect(req.usuario).toMatchObject({ id: 12, tipo: 'profesor' })
        expect(res.status).not.toHaveBeenCalled()
        })

        test('rechaza con 401 si no se envía header Authorization o no tiene prefijo Bearer', () => {
        const reqSinHeader = { headers: {} }
        const res1 = crearMockRes()
        const next1 = vi.fn()

        verificarToken(reqSinHeader, res1, next1)

        expect(next1).not.toHaveBeenCalled()
        expect(res1.status).toHaveBeenCalledWith(401)
        expect(res1.json).toHaveBeenCalledWith({
            mensaje: 'Acceso denegado: No se proporcionó un token válido',
        })

        const reqSinBearer = { headers: { authorization: 'Basic abc123' } }
        const res2 = crearMockRes()
        const next2 = vi.fn()

        verificarToken(reqSinBearer, res2, next2)

        expect(next2).not.toHaveBeenCalled()
        expect(res2.status).toHaveBeenCalledWith(401)
        })

        test('rechaza con 401 tokens expirados o firmados con otra clave (manipulados)', () => {
        const tokenExpirado = jwt.sign({ id: 5, tipo: 'estudiante' }, SECRET, { expiresIn: -10 })
        const reqExpirado = { headers: { authorization: `Bearer ${tokenExpirado}` } }
        const resExp = crearMockRes()
        const nextExp = vi.fn()

        verificarToken(reqExpirado, resExp, nextExp)

        expect(nextExp).not.toHaveBeenCalled()
        expect(resExp.status).toHaveBeenCalledWith(401)
        expect(resExp.json).toHaveBeenCalledWith({
            mensaje: 'Token inválido o expirado. Por favor, inicie sesión nuevamente.',
        })

        const tokenManipulado = jwt.sign({ id: 1, tipo: 'administrador' }, 'clave-incorrecta')
        const reqManipulado = { headers: { authorization: `Bearer ${tokenManipulado}` } }
        const resMan = crearMockRes()
        const nextMan = vi.fn()

        verificarToken(reqManipulado, resMan, nextMan)

        expect(nextMan).not.toHaveBeenCalled()
        expect(resMan.status).toHaveBeenCalledWith(401)
        })
    })

    describe('Control de acceso por rol (403)', () => {
        test('verificarAdministrador permite administrador y bloquea con 403 a profesor o estudiante', () => {
        const nextOk = vi.fn()
        const resOk = crearMockRes()
        verificarAdministrador({ usuario: { id: 'admin', tipo: 'administrador' } }, resOk, nextOk)
        expect(nextOk).toHaveBeenCalledTimes(1)

        const nextFail = vi.fn()
        const resFail = crearMockRes()
        verificarAdministrador({ usuario: { id: 3, tipo: 'profesor' } }, resFail, nextFail)
        expect(nextFail).not.toHaveBeenCalled()
        expect(resFail.status).toHaveBeenCalledWith(403)
        expect(resFail.json).toHaveBeenCalledWith({
            mensaje: 'Acceso denegado: solo el administrador puede realizar esta acción',
        })
        })

        test('verificarProfesorPropioAdministrador permite al propio profesor y al admin, pero bloquea a terceros (403)', () => {
        // Propio profesor
        const nextPropio = vi.fn()
        verificarProfesorPropioAdministrador(
            { usuario: { id: 7, tipo: 'profesor' }, params: { id: '7' } },
            crearMockRes(),
            nextPropio
        )
        expect(nextPropio).toHaveBeenCalledTimes(1)

        // Administrador sobre cualquier ID
        const nextAdmin = vi.fn()
        verificarProfesorPropioAdministrador(
            { usuario: { id: 'admin', tipo: 'administrador' }, params: { id: '7' } },
            crearMockRes(),
            nextAdmin
        )
        expect(nextAdmin).toHaveBeenCalledTimes(1)

        // Otro profesor intentando editar un perfil ajeno
        const nextAjeno = vi.fn()
        const resAjeno = crearMockRes()
        verificarProfesorPropioAdministrador(
            { usuario: { id: 8, tipo: 'profesor' }, params: { id: '7' } },
            resAjeno,
            nextAjeno
        )
        expect(nextAjeno).not.toHaveBeenCalled()
        expect(resAjeno.status).toHaveBeenCalledWith(403)
        expect(resAjeno.json).toHaveBeenCalledWith({
            mensaje: 'No tenés permisos para modificar este perfil',
        })
        })

        test('verificarEstudiantePropioAdministrador permite al propio estudiante y bloquea a profesores o terceros (403)', () => {
        const nextPropio = vi.fn()
        verificarEstudiantePropioAdministrador(
            { usuario: { id: 4, tipo: 'estudiante' }, params: { id: '4' } },
            crearMockRes(),
            nextPropio
        )
        expect(nextPropio).toHaveBeenCalledTimes(1)

        const nextProfesor = vi.fn()
        const resProfesor = crearMockRes()
        verificarEstudiantePropioAdministrador(
            { usuario: { id: 4, tipo: 'profesor' }, params: { id: '4' } },
            resProfesor,
            nextProfesor
        )
        expect(nextProfesor).not.toHaveBeenCalled()
        expect(resProfesor.status).toHaveBeenCalledWith(403)
        })
    })
})