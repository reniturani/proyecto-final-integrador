
import {
    validarNombre,
    validarEmail,
    validarPasswordRegistro,
    formatearNombre,
    normalizarTexto,
    obtenerIniciales
} from './validacionesProfesor'

// Validar que la presentación corresponda a un estudiante
export const validarPresentacionEstudiante = (presentacion) => {
    const texto = (presentacion || '').trim()
    const textoMinusculas = texto.toLowerCase()

    const expresionesProfesor = [
        'soy profesor',
        'soy profesora',
        'soy docente',
        'soy tutor',
        'soy tutora',
        'doy clases',
        'dicto clases',
        'enseño',
        'mi metodología de enseñanza',
        'mi experiencia docente',
        'experiencia como profesor',
        'experiencia como profesora',
        'mis alumnos',
        'mis estudiantes'
    ]

    if (expresionesProfesor.some(expresion =>
        textoMinusculas.includes(expresion)
    )) {
        return 'La presentación debe describir tu perfil como estudiante.'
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
    const abreviaturasPermitidas = ['sql', 'html', 'css', 'pc', 'etc']

    const palabrasInvalidas = palabras.filter(palabra => {
        const normalizada = palabra.toLowerCase()

        if (conectoresCortos.includes(normalizada)) return false

        const sinVocal = !/[aeiouáéíóúü]/i.test(palabra)
        const consonantesExcesivas =
            /[bcdfghjklmnñpqrstvwxyz]{5,}/i.test(palabra)

        return (
            palabra.length === 1 ||
            (sinVocal && !abreviaturasPermitidas.includes(normalizada)) ||
            consonantesExcesivas
        )
    })

    if (palabras.length < 5 || palabrasInvalidas.length > 0) {
        return 'La presentación debe contener al menos 5 palabras y estar redactada correctamente.'
    }

    return ''
}

// Validar el correo y proteger la cuenta de demostración
export const validarEmailEstudiante = (email, perfilInicial) => {
    const emailNormalizado = (email || '').trim().toLowerCase()

    if (!validarEmail(emailNormalizado)) {
        return 'Ingresá un correo electrónico válido.'
    }

    if (
        perfilInicial?.id_estudiante === 13 &&
        emailNormalizado !== 'estudiante.prueba@profy.com'
    ) {
        return 'El correo de la cuenta de demostración no se puede modificar.'
    }

    return ''
}

export {
    validarNombre,
    validarEmail,
    validarPasswordRegistro,
    formatearNombre,
    normalizarTexto,
    obtenerIniciales
}
