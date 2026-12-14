import { describe, test, expect } from 'vitest'
import {
    normalizarTexto,
    formatearNombre,
    obtenerIniciales,
    redondearTarifa,
    validarNombre,
    validarEmail,
    validarPasswordRegistro,
    validarPrecioHora,
    validarPresentacionProfesor,
    validarExperienciaProfesor,
    validarFormacion,
    validarFormacionesDuplicadas,
    mapearFilasProfesoresPDF,
    mapearFilasProfesoresExcel,
    } from '../../utils/validacionesProfesor'
    import { obtenerInstituciones } from '../../services/instituciones'
    import {
    obtenerCarrerasPorInstitucion,
    obtenerInstitucionesPorCarrera,
    } from '../../services/carrerasPorInstitucion'

    describe('Entidad Profesores - Tests Unitarios', () => {
    describe('Validaciones de datos personales', () => {
        test('acepta nombres y apellidos reales con acentos, espacios o guiones', () => {
        expect(validarNombre('María José')).toBe(true)
        expect(validarNombre("O'Connor")).toBe(true)
        expect(validarNombre('Pérez-Gómez')).toBe(true)
        })

        test('rechaza nombres y apellidos con números, símbolos, palabras basura o letras repetidas', () => {
        expect(validarNombre('Juan123')).toBe(false)
        expect(validarNombre('Ana@')).toBe(false)
        expect(validarNombre('asdf')).toBe(false)
        expect(validarNombre('qwerty')).toBe(false)
        expect(validarNombre('test')).toBe(false)
        expect(validarNombre('admin')).toBe(false)
        expect(validarNombre('Juaaan')).toBe(false)
        })

        test('valida formato de correo electrónico', () => {
        expect(validarEmail('docente@profy.com')).toBe(true)
        expect(validarEmail('docente@')).toBe(false)
        expect(validarEmail('sin-arroba.com')).toBe(false)
        })

        test('valida contraseña mínima de 8 caracteres y coincidencia exacta', () => {
        expect(validarPasswordRegistro('1234567', '1234567')).toBe(
            'La contraseña debe tener al menos 8 caracteres.'
        )
        expect(validarPasswordRegistro('clave1234', 'clave9999')).toBe(
            'Las contraseñas no coinciden.'
        )
        expect(validarPasswordRegistro('clave1234', 'clave1234')).toBe('')
        })
    })

    describe('Validaciones de reglas de negocio docentes', () => {
        test('valida precio_hora > 0 y redondea decimales .00', () => {
        expect(validarPrecioHora(5000)).toBe(true)
        expect(validarPrecioHora(0)).toBe(false)
        expect(validarPrecioHora(-100)).toBe(false)
        expect(redondearTarifa('7600.00')).toBe(7600)
        expect(redondearTarifa('')).toBe('')
        })

        test('valida longitud de presentación (30-500 caracteres), abreviaturas técnicas y bloquea frases de estudiante', () => {
        expect(validarPresentacionProfesor('Texto muy corto')).toBe(
            'La presentación debe tener entre 30 y 500 caracteres.'
        )
        expect(validarPresentacionProfesor('a'.repeat(501))).toBe(
            'La presentación debe tener entre 30 y 500 caracteres.'
        )
        expect(
            validarPresentacionProfesor(
            'Hola soy estudiante y busco aprender programación web desde cero.'
            )
        ).toBe(
            'La presentación debe describir tu perfil como profesor, tu experiencia o tu metodología de enseñanza.'
        )
        expect(
            validarPresentacionProfesor(
            'Enseño desarrollo web con html, css, js, sql y jwt mediante proyectos prácticos.'
            )
        ).toBe('')
        })

        test('valida experiencia laboral condicional', () => {
        expect(validarExperienciaProfesor(null, '')).toBe(
            'Indicá si tenés experiencia dando clases.'
        )
        expect(validarExperienciaProfesor(false, '')).toBe('')
        expect(validarExperienciaProfesor(true, 'Poco texto')).toBe(
            'Describí tu experiencia con al menos 15 caracteres y 3 palabras.'
        )
        expect(validarExperienciaProfesor(true, 'asdf qwerty 123456')).toBe(
            'Ingresá una descripción válida de tu experiencia laboral.'
        )
        expect(
            validarExperienciaProfesor(
            true,
            'Dicté clases particulares de matemática durante tres años.'
            )
        ).toBe('')
        })

        test('valida formación académica e impide títulos duplicados entre categorías', () => {
        expect(validarFormacion('abc')).toBe(false)
        expect(validarFormacion('12345')).toBe(false)
        expect(validarFormacion('aaaa')).toBe(false)
        expect(validarFormacion('Ingeniería en Sistemas')).toBe(true)

        const formacionDuplicada = {
            universitario: {
            seleccionado: true,
            titulo: 'Tecnicatura en Programación',
            institucion: 'UTN',
            },
            terciario: {
            seleccionado: true,
            titulo: 'tecnicatura en programacion',
            institucion: 'Instituto',
            },
            cursos: { seleccionado: false, titulo: '', institucion: '' },
        }
        expect(validarFormacionesDuplicadas(formacionDuplicada)).toBe(false)
        })
    })

    describe('Helpers de texto, autocompletado y reportes', () => {
        test('normaliza oraciones, formatea nombres y calcula iniciales', () => {
        expect(normalizarTexto('  hola mundo. segunda oracion  ')).toBe(
            'Hola mundo. Segunda oracion'
        )
        expect(formatearNombre('  maría laura  ')).toBe('María Laura')
        expect(obtenerIniciales('Renata', 'Turani')).toBe('RT')
        })

        test('filtra sugerencias de instituciones y carreras por sigla o nombre', () => {
        const porSigla = obtenerInstituciones('UTN')
        expect(porSigla.some((i) => i.nombre === 'Universidad Tecnológica Nacional')).toBe(true)

        const ofertaUNS = obtenerCarrerasPorInstitucion('UNS')
        expect(ofertaUNS?.grado).toContain('Licenciatura en Ciencias de la Computación')

        const instConProgramacion = obtenerInstitucionesPorCarrera('Programación')
        expect(
            instConProgramacion.some((i) => i.nombre === 'Universidad Tecnológica Nacional')
        ).toBe(true)
        })

        test('mapea correctamente columnas y filas para exportación PDF y Excel', () => {
        const lista = [
            {
            id_profesor: 1,
            nombre: 'Carlos',
            apellido: 'López',
            email: 'carlos@profy.com',
            modalidad: 'Virtual',
            precio_hora: '4500.00',
            },
        ]

        expect(mapearFilasProfesoresPDF(lista)).toEqual([
            [1, 'Carlos López', 'carlos@profy.com', 'Virtual', '$4500.00'],
        ])

        expect(mapearFilasProfesoresExcel(lista)).toEqual([
            {
            ID: 1,
            'Nombre Completo': 'Carlos López',
            Email: 'carlos@profy.com',
            Modalidad: 'Virtual',
            'Tarifa/Hora ($)': 4500,
            },
        ])
        })
    })
    })