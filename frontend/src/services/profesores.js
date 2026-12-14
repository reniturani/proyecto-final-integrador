import { apiFetch } from './api'

// Normalizar las materias para mantener la compatibilidad con el frontend.
function normalizarProfesor(profesor) {
    const materiasRelacionadas = profesor.Materias || []

    return {
        ...profesor,
        Materias: materiasRelacionadas,
        materias: materiasRelacionadas.map(materia => materia.id_materia)
    }
}

// Consultar profesores al backend.
async function consultarProfesores({
    page = 1,
    limit = 10,
    sortBy = 'id_profesor',
    order = 'ASC',
    nombre = '',
    modalidad = '',
    materia = ''
} = {}) {
    const parametros = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        order
    })

    // Solo enviamos estos filtros cuando tienen un valor.
    if (nombre.trim()) {
        parametros.set('nombre', nombre.trim())
    }

    if (modalidad) {
        parametros.set('modalidad', modalidad)
    }

    if (materia) {
        parametros.set('materia', materia)
    }

    try {
        return await apiFetch(`/api/profesores?${parametros}`)
    } catch (error) {
        // El backend devuelve 404 cuando no encuentra profesores.
        if (
            error.status === 404 &&
            error.message.includes('No se encontraron profesores')
        ) {
            return {
                totalRegistros: 0,
                totalPaginas: 0,
                paginaActual: page,
                profesores: []
            }
        }

        throw error
    }
}

// GET: obtener profesores con búsqueda, filtros y paginación.
export async function obtenerProfesores({
    pagina = 1,
    limite = 10,
    buscar = '',
    modalidad = '',
    orden = 'id_profesor',
    direccion = 'ASC'
} = {}) {
    const respuesta = await consultarProfesores({
        page: pagina,
        limit: limite,
        sortBy: orden,
        order: direccion,
        nombre: buscar,
        modalidad
    })

    const lista = respuesta.profesores || []

    return {
        datos: lista.map(normalizarProfesor),
        totalRegistros: respuesta.totalRegistros ?? lista.length,
        pagina: respuesta.paginaActual ?? pagina,
        limite,
        totalPaginas: respuesta.totalPaginas ?? 0
    }
}

// GET: obtener todos los profesores.
export async function obtenerTodosLosProfesores() {
    const respuesta = await consultarProfesores({
        page: 1,
        limit: 1000
    })

    return (respuesta.profesores || []).map(normalizarProfesor)
}

// GET: obtener un profesor por ID.
export async function obtenerProfesorPorId(id) {
    const respuesta = await apiFetch(`/api/profesores/${id}`)

    return normalizarProfesor(respuesta)
}

// POST: crear un profesor.
export async function crearProfesor(datos) {
    return apiFetch('/api/profesores', {
        method: 'POST',
        body: JSON.stringify(datos)
    })
}

// PUT: actualizar un profesor.
export async function actualizarProfesor(id, datos) {
    return apiFetch(`/api/profesores/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datos)
    })
}

// DELETE: eliminar un profesor.
export async function eliminarProfesor(id) {
    return apiFetch(`/api/profesores/${id}`, {
        method: 'DELETE'
    })
}

// Buscar profesores por materia y modalidad.
export async function buscarProfesores({
    materia = '',
    modalidad = ''
} = {}) {
    const respuesta = await consultarProfesores({
        page: 1,
        limit: 100,
        materia,
        modalidad
    })

    return {
        profesores: (respuesta.profesores || []).map(normalizarProfesor)
    }
}