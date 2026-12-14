import { apiFetch } from './api'

export async function obtenerEstudiantes({
    pagina = 1,
    limite = 10,
    buscar = '',
    orden = 'id_estudiante',
    direccion = 'ASC'
} = {}) {
    const parametros = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite),
        buscar: buscar.trim(),
        orden,
        direccion
    })

    return apiFetch(`/api/estudiantes?${parametros}`)
}

export async function obtenerEstudiantePorId(id) {
    return apiFetch(`/api/estudiantes/${id}`)
}

export async function crearEstudiante(estudiante) {
    return apiFetch('/api/estudiantes', {
        method: 'POST',
        body: JSON.stringify(estudiante)
    })
}

export async function actualizarEstudiante(id, estudiante) {
    return apiFetch(`/api/estudiantes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(estudiante)
    })
}

export async function eliminarEstudiante(id) {
    return apiFetch(`/api/estudiantes/${id}`, {
        method: 'DELETE'
    })
}