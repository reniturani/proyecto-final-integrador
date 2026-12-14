const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

export async function apiFetch(endpoint, options = {}) {
    if (!API_BASE_URL) {
        throw new Error('Falta configurar la variable VITE_API_URL.')
    }

    const token = localStorage.getItem('token')
    const headers = new Headers(options.headers || {})

    // Agregar el tipo de contenido cuando se envía información.
    if (options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
    }

    // Enviar el JWT cuando el usuario haya iniciado sesión.
    if (token) {
        headers.set('Authorization', `Bearer ${token}`) //cuando no hay token no se envia ni inventa uno 
    }

    let respuesta

    try {
        respuesta = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        })
    } catch {
        throw new Error(
            'No se pudo conectar con el backend. Verificá que esté funcionando.'
        )
    }

    const contenido = await respuesta.text()
    let datos = null

    if (contenido) {
        try {
            datos = JSON.parse(contenido)
        } catch {
            datos = contenido
        }
    }

    if (!respuesta.ok) {
        const mensaje =
            typeof datos === 'object' && datos !== null
                ? datos.mensaje || datos.error
                : datos

        const error = new Error(mensaje || `Error HTTP ${respuesta.status}`)
        error.status = respuesta.status
        throw error
    }

    return datos
}