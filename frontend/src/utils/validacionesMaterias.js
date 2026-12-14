
export const validarNombreMateria = (nombre) => {
    if (typeof nombre !== 'string') return false

    const nombreLimpio = nombre.trim()

    if (nombreLimpio.length < 3) return false

    const caracteresValidos = /^[\p{L}\p{N}\s+\-/().]+$/u

    return caracteresValidos.test(nombreLimpio)
}

export const validarMateriaDuplicada = (
    nombre,
    materias,
    idMateriaActual = null
) => {
    if (typeof nombre !== 'string' || !Array.isArray(materias)) {
        return false
    }

    const nombreNormalizado = nombre.trim().toLowerCase()

    return materias.some((materia) => {
        if (materia.id_materia === idMateriaActual) return false

        return materia.nombre?.trim().toLowerCase() === nombreNormalizado
    })
}

export const mapearFilasMateriasPDF = (materias) => {
    return materias.map((materia) => [
        materia.id_materia || '-',
        materia.nombre || 'Sin Nombre',
        materia.descripcion || 'Sin descripción'
    ])
}

export const mapearFilasMateriasExcel = (materias) => {
    return materias.map((materia) => ({
        ID: materia.id_materia || '-',
        'Nombre de la Materia': materia.nombre || 'Sin Nombre',
        'Descripción': materia.descripcion || 'Sin descripción'
    }))
}
