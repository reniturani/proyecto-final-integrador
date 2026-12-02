import { apiFetch } from './api'

// GET: obtener materias con búsqueda, orden y paginación
export async function obtenerMaterias({
    pagina = 1,
    limite = 10,
    buscar = '',
    orden = 'id_materia',
    direccion = 'ASC'
} = {}) {
    const parametros = new URLSearchParams({
        pagina: String(pagina),
        limite: String(limite),
        buscar: buscar.trim(),
        orden,
        direccion
    })

    return apiFetch(`/api/materias?${parametros}`)
}

// GET: obtener una materia por ID
export async function obtenerMateriaPorId(id) {
    return apiFetch(`/api/materias/${id}`)
}

// POST: crear una materia
export async function crearMateria(materia) {
    return apiFetch('/api/materias', {
        method: 'POST',
        body: JSON.stringify(materia)
    })
}

// PUT: actualizar una materia
export async function actualizarMateria(id, materia) {
    return apiFetch(`/api/materias/${id}`, {
        method: 'PUT',
        body: JSON.stringify(materia)
    })
}

// DELETE: eliminar una materia
export async function eliminarMateria(id) {
    return apiFetch(`/api/materias/${id}`, {
        method: 'DELETE'
    })
}