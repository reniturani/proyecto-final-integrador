
import { describe, test, expect } from 'vitest'
import {
    normalizarTexto,
    formatearNombre,
    obtenerIniciales,
    validarNombre,
    validarEmail,
    validarEmailEstudiante,
    validarPasswordRegistro,
    validarPresentacionEstudiante
} from '../../utils/validacionesEstudiantes'

describe('Entidad Estudiantes - Tests Unitarios', () => {
    describe('Validaciones de datos personales', () => {
        test('acepta nombres y apellidos reales', () => {
            expect(validarNombre('María José')).toBe(true)
            expect(validarNombre("O'Connor")).toBe(true)
            expect(validarNombre('Pérez-Gómez')).toBe(true)
        })

        test('rechaza nombres y apellidos inválidos', () => {
            expect(validarNombre('Juan123')).toBe(false)
            expect(validarNombre('Ana@')).toBe(false)
            expect(validarNombre('asdf')).toBe(false)
            expect(validarNombre('qwerty')).toBe(false)
            expect(validarNombre('test')).toBe(false)
            expect(validarNombre('Juaaan')).toBe(false)
        })

        test('valida formato de correo electrónico', () => {
            expect(validarEmail('estudiante@profy.com')).toBe(true)
            expect(validarEmail('estudiante@')).toBe(false)
            expect(validarEmail('sin-arroba.com')).toBe(false)
        })

        test('protege el correo de la cuenta de demostración', () => {
            const perfilDemo = { id_estudiante: 13 }

            expect(
                validarEmailEstudiante('estudiante.prueba@profy.com', perfilDemo)
            ).toBe('')

            expect(
                validarEmailEstudiante('otro@profy.com', perfilDemo)
            ).toBe('El correo de la cuenta de demostración no se puede modificar.')
        })

        test('valida contraseña mínima y coincidencia exacta', () => {
            expect(validarPasswordRegistro('1234567', '1234567')).toBe(
                'La contraseña debe tener al menos 8 caracteres.'
            )

            expect(validarPasswordRegistro('clave1234', 'clave9999')).toBe(
                'Las contraseñas no coinciden.'
            )

            expect(validarPasswordRegistro('clave1234', 'clave1234')).toBe('')
        })
    })

    describe('Validaciones de reglas de negocio estudiantiles', () => {
        test('rechaza presentaciones demasiado cortas o largas', () => {
            expect(validarPresentacionEstudiante('Texto muy corto')).toBe(
                'La presentación debe tener entre 30 y 500 caracteres.'
            )

            expect(validarPresentacionEstudiante('a'.repeat(501))).toBe(
                'La presentación debe tener entre 30 y 500 caracteres.'
            )
        })

        test('rechaza presentaciones que describen un perfil docente', () => {
            expect(
                validarPresentacionEstudiante(
                    'Soy profesor de matemática y tengo experiencia dando clases particulares.'
                )
            ).toBe(
                'La presentación debe describir tu perfil como estudiante.'
            )
        })

        test('rechaza presentaciones sin sentido', () => {
            expect(
                validarPresentacionEstudiante(
                    'asdf qwerty zxcv bnmkl ñññññ'
                )
            ).not.toBe('')
        })

        test('acepta presentaciones válidas de estudiantes', () => {
            expect(
                validarPresentacionEstudiante(
                    'Soy estudiante de programación y quiero aprender desarrollo web mediante proyectos prácticos.'
                )
            ).toBe('')
        })
    })

    describe('Helpers de texto', () => {
        test('normaliza oraciones, formatea nombres y calcula iniciales', () => {
            expect(normalizarTexto('  hola mundo. segunda oracion  ')).toBe(
                'Hola mundo. Segunda oracion'
            )

            expect(formatearNombre('  maría laura  ')).toBe('María Laura')

            expect(obtenerIniciales('Maitena', 'Surop')).toBe('MS')
        })
    })
})
