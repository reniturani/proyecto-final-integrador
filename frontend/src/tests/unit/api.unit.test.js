import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

describe('Cliente HTTP (apiFetch) - Tests Unitarios', () => {
    const mockFetch = vi.fn()

    beforeEach(() => {
        vi.resetModules()
        vi.clearAllMocks()
        localStorage.clear()
        vi.stubEnv('VITE_API_URL', 'http://localhost:3000/')
        vi.stubGlobal('fetch', mockFetch)
    })

    afterEach(() => {
        vi.unstubAllEnvs()
        vi.unstubAllGlobals()
    })

    test('incluye Authorization: Bearer <token> cuando existe sesión en localStorage y limpia barras finales de VITE_API_URL', async () => {
        localStorage.setItem('token', 'jwt-sesion-activa-999')
        mockFetch.mockResolvedValue({
        ok: true,
        text: async () => JSON.stringify({ datos: [{ id: 1 }] }),
        })

        const { apiFetch } = await import('../../services/api')
        const resultado = await apiFetch('/api/materias', {
        method: 'POST',
        body: JSON.stringify({ nombre: 'Álgebra' }),
        })

        expect(resultado).toEqual({ datos: [{ id: 1 }] })
        expect(mockFetch).toHaveBeenCalledTimes(1)

        const [url, opciones] = mockFetch.mock.calls[0]
        expect(url).toBe('http://localhost:3000/api/materias')
        expect(opciones.headers.get('Authorization')).toBe('Bearer jwt-sesion-activa-999')
        expect(opciones.headers.get('Content-Type')).toBe('application/json')
    })

    test('no envía header Authorization cuando no hay token guardado en localStorage', async () => {
        mockFetch.mockResolvedValue({
        ok: true,
        text: async () => JSON.stringify({ ok: true }),
        })

        const { apiFetch } = await import('../../services/api')
        await apiFetch('/api/profesores')

        const [, opciones] = mockFetch.mock.calls[0]
        expect(opciones.headers.get('Authorization')).toBeNull()
    })

    test('propaga el mensaje de error y status HTTP del servidor cuando la respuesta no es ok', async () => {
        mockFetch.mockResolvedValue({
        ok: false,
        status: 403,
        text: async () =>
            JSON.stringify({ mensaje: 'Debés verificar tu correo electrónico antes de iniciar sesión' }),
        })

        const { apiFetch } = await import('../../services/api')

        await expect(apiFetch('/api/auth/login', { method: 'POST' })).rejects.toMatchObject({
        message: 'Debés verificar tu correo electrónico antes de iniciar sesión',
        status: 403,
        })
    })

    test('lanza un error descriptivo cuando falla la conexión con el backend', async () => {
        mockFetch.mockRejectedValue(new TypeError('Failed to fetch'))

        const { apiFetch } = await import('../../services/api')

        await expect(apiFetch('/api/materias')).rejects.toThrow(
        'No se pudo conectar con el backend. Verificá que esté funcionando.'
        )
    })
})