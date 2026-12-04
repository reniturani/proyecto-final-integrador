export const normalizarTexto = (texto) => {
    return texto
        .toLowerCase()
        .replace(/(^\s*[a-záéíóúüñ]|[.!?]\s+[a-záéíóúüñ])/g, (letra) =>
        letra.toUpperCase()
        )
        .trim()
    }

    export const formatearNombre = (texto) => {
    return texto
    .trim()
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (_, separador, letra) => separador + letra.toUpperCase())
}

    export const obtenerIniciales = (nombre = '', apellido = '') => {
    return `${nombre.trim().charAt(0)}${apellido.trim().charAt(0)}`.toUpperCase()
    }

    export const redondearTarifa = (precio) => {
    if (precio === '' || precio === null || precio === undefined) return ''
    const numero = Number(precio)
    return Number.isFinite(numero) ? Math.round(numero) : ''
    }

    export const validarNombre = (texto) => {
    const valor = texto.trim()
    const compacto = valor.replace(/[\s'-]/g, '').toLowerCase()

    const datosInvalidos = [
        'aa',
        'abc',
        'asdf',
        'qwerty',
        'test',
        'nombre',
        'apellido',
        'usuario',
        'admin',
    ]

    return (
        valor.length >= 2 &&
        valor.length <= 40 &&
        /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u.test(valor) &&
        !datosInvalidos.includes(compacto) &&
        !/(.)\1{2,}/i.test(compacto)
    )
    }

    export const validarEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase())
    }

    export const validarPasswordRegistro = (password, confirmarPassword) => {
    if (!password || password.length < 8) {
        return 'La contraseña debe tener al menos 8 caracteres.'
    }
    if (password !== confirmarPassword) {
        return 'Las contraseñas no coinciden.'
    }
    return ''
    }

    export const validarPrecioHora = (precio) => {
    const valor = Number(precio)
    return Number.isFinite(valor) && valor > 0
    }

    export const validarPresentacionProfesor = (presentacion) => {
    const texto = presentacion.trim()
    const textoMinusculas = texto.toLowerCase()

    const expresionesEstudiante = [
        'estoy estudiando',
        'estudio',
        'estudiar',
        'soy estudiante',
        'busco aprender',
        'quiero aprender',
        'quiero estudiar',
        'busco reforzar',
        'preparar mis examenes',
        'preparar mis exámenes',
    ]

    if (expresionesEstudiante.some((exp) => textoMinusculas.includes(exp))) {
        return 'La presentación debe describir tu perfil como profesor, tu experiencia o tu metodología de enseñanza.'
    }

    if (texto.length < 30 || texto.length > 500) {
        return 'La presentación debe tener entre 30 y 500 caracteres.'
    }

    if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(texto)) {
        return 'La presentación debe contener texto válido.'
    }

    if (/(.)\1{5,}/i.test(texto.replace(/\s/g, ''))) {
        return 'La presentación contiene demasiados caracteres repetidos.'
    }

    const palabras = texto.match(/[a-záéíóúüñ]+/gi) || []
    const conectoresCortos = ['a', 'y', 'o', 'e', 'u']
    const abreviaturasPermitidas = [
        'sql', 'mysql', 'html', 'css', 'js', 'ts', 'php',
        'db', 'xml', 'http', 'https', 'jwt', 'orm', 'mvc',
        'tdd', 'bdd', 'ux', 'ui', 'pc', 'etc',
    ]

    const palabrasInvalidas = palabras.filter((palabra) => {
        const norm = palabra.toLowerCase()
        if (conectoresCortos.includes(norm)) return false
        const sinVocal = !/[aeiouáéíóúü]/i.test(palabra)
        const consonantesExcesivas = /[bcdfghjklmnñpqrstvwxyz]{5,}/i.test(palabra)

        return (
        palabra.length === 1 ||
        (sinVocal && !abreviaturasPermitidas.includes(norm)) ||
        consonantesExcesivas
        )
    })

    if (palabras.length < 5 || palabrasInvalidas.length > 0) {
        return 'La presentación profesional debe contener al menos 5 palabras y estar redactada con texto comprensible.'
    }

    return ''
    }

    export const validarExperienciaProfesor = (tieneExperiencia, detalleExperiencia) => {
    if (tieneExperiencia === null || tieneExperiencia === undefined) {
        return 'Indicá si tenés experiencia dando clases.'
    }

    if (tieneExperiencia === true) {
        const detalle = (detalleExperiencia || '').trim()
        const palabras = detalle.split(/\s+/).filter((p) => p.length > 1)

        if (detalle.length < 15 || palabras.length < 3) {
        return 'Describí tu experiencia con al menos 15 caracteres y 3 palabras.'
        }

        if (!/[a-záéíóúüñ]{2,}/i.test(detalle)) {
        return 'La experiencia laboral debe contener texto válido.'
        }

        if (/(.)\1{4,}/i.test(detalle.replace(/\s/g, ''))) {
        return 'La descripción contiene demasiados caracteres repetidos.'
        }

        if (/asdf|qwerty|123456|abcdef|prueba|^a+$/i.test(detalle.replace(/\s/g, ''))) {
        return 'Ingresá una descripción válida de tu experiencia laboral.'
        }
    }

    return ''
    }

    export const validarFormacion = (texto) => {
    const valor = texto.trim()
    if (valor.length < 4) return false

    const letras = valor.replace(/[^a-záéíóúüñ]/gi, '')
    if (letras.length < 2) return false

    if (letras.length >= 3 && new Set(letras.toLowerCase()).size === 1) {
        return false
    }

    if (/(.)\1{4,}/i.test(valor.replace(/\s/g, ''))) {
        return false
    }

    return true
    }

    export const validarFormacionesDuplicadas = (formacion) => {
    const normalizarDato = (texto) =>
        texto
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, ' ')

    const titulosRegistrados = new Set()

    for (const tipo of ['universitario', 'terciario', 'cursos']) {
        const item = formacion?.[tipo]
        if (!item?.seleccionado) continue

        const titulo = normalizarDato(item.titulo || '')
        if (titulosRegistrados.has(titulo)) {
        return false
        }
        titulosRegistrados.add(titulo)
    }

    return true
    }

    export const mapearFilasProfesoresPDF = (lista) => {
    return lista.map((prof) => [
        prof.id_profesor || '-',
        `${prof.nombre || ''} ${prof.apellido || ''}`.trim() || 'Sin Nombre',
        prof.email || '-',
        prof.modalidad || 'Virtual',
        `$${prof.precio_hora || 0}`,
    ])
    }

    export const mapearFilasProfesoresExcel = (lista) => {
    return lista.map((prof) => ({
        ID: prof.id_profesor || '-',
        'Nombre Completo': `${prof.nombre || ''} ${prof.apellido || ''}`.trim() || 'Sin Nombre',
        Email: prof.email || '-',
        Modalidad: prof.modalidad || 'Virtual',
        'Tarifa/Hora ($)': Number(prof.precio_hora || 0),
    }))
    }