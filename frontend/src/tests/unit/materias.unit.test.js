
import { describe, test, expect } from 'vitest'

import {
    validarNombreMateria,
    validarMateriaDuplicada,
    mapearFilasMateriasPDF,
    mapearFilasMateriasExcel
} from '../../utils/validacionesMaterias'

describe('Entidad Materias - Tests Unitarios', () => {
    describe('Validaciones del nombre de materia', () => {
        test('acepta nombres válidos con acentos, números y caracteres académicos', () => {
            expect(validarNombreMateria('Matemática')).toBe(true)
            expect(validarNombreMateria('Análisis Matemático II')).toBe(true)
            expect(validarNombreMateria('Programación Web')).toBe(true)
            expect(validarNombreMateria('C++')).toBe(true)
            expect(validarNombreMateria('Física / Química')).toBe(true)
            expect(validarNombreMateria('Base de Datos (SQL)')).toBe(true)
        })

        test('rechaza nombres vacíos o compuestos solamente por espacios', () => {
            expect(validarNombreMateria('')).toBe(false)
            expect(validarNombreMateria('   ')).toBe(false)
            expect(validarNombreMateria('\t  \n')).toBe(false)
        })

        test('rechaza nombres demasiado cortos', () => {
            expect(validarNombreMateria('A')).toBe(false)
            expect(validarNombreMateria('AB')).toBe(false)
        })

        test('rechaza caracteres inválidos', () => {
            expect(validarNombreMateria('Matemática@')).toBe(false)
            expect(validarNombreMateria('Historia!')).toBe(false)
            expect(validarNombreMateria('Programación*')).toBe(false)
        })

        test('rechaza valores que no sean cadenas de texto', () => {
            expect(validarNombreMateria(null)).toBe(false)
            expect(validarNombreMateria(undefined)).toBe(false)
            expect(validarNombreMateria(123)).toBe(false)
        })
    })

    describe('Validaciones de materias duplicadas', () => {
        const materias = [
            { id_materia: 1, nombre: 'Matemática' },
            { id_materia: 2, nombre: 'Historia' },
            { id_materia: 3, nombre: 'Programación' }
        ]

        test('detecta materias duplicadas ignorando mayúsculas y espacios', () => {
            expect(
                validarMateriaDuplicada('matemática', materias)
            ).toBe(true)

            expect(
                validarMateriaDuplicada('  HISTORIA  ', materias)
            ).toBe(true)
        })

        test('permite nombres que todavía no existen', () => {
            expect(
                validarMateriaDuplicada('Física', materias)
            ).toBe(false)
        })

        test('permite conservar el nombre de la materia que se está editando', () => {
            expect(
                validarMateriaDuplicada('Matemática', materias, 1)
            ).toBe(false)
        })

        test('detecta duplicados al editar con el nombre de otra materia', () => {
            expect(
                validarMateriaDuplicada('Historia', materias, 1)
            ).toBe(true)
        })
    })

    describe('Helpers de reportes PDF y Excel', () => {
        const listaMaterias = [
            {
                id_materia: 1,
                nombre: 'Matemática',
                descripcion: 'Estudio de números y operaciones.'
            },
            {
                id_materia: 2,
                nombre: 'Programación',
                descripcion: 'Introducción al desarrollo de software.'
            }
        ]

        test('mapea correctamente las filas para exportación PDF', () => {
            expect(mapearFilasMateriasPDF(listaMaterias)).toEqual([
                [
                    1,
                    'Matemática',
                    'Estudio de números y operaciones.'
                ],
                [
                    2,
                    'Programación',
                    'Introducción al desarrollo de software.'
                ]
            ])
        })

        test('mapea correctamente las filas para exportación Excel', () => {
            expect(mapearFilasMateriasExcel(listaMaterias)).toEqual([
                {
                    ID: 1,
                    'Nombre de la Materia': 'Matemática',
                    'Descripción': 'Estudio de números y operaciones.'
                },
                {
                    ID: 2,
                    'Nombre de la Materia': 'Programación',
                    'Descripción': 'Introducción al desarrollo de software.'
                }
            ])
        })

        test('utiliza valores alternativos cuando faltan datos', () => {
            const materiaIncompleta = [
                {
                    id_materia: null,
                    nombre: '',
                    descripcion: null
                }
            ]

            expect(mapearFilasMateriasPDF(materiaIncompleta)).toEqual([
                ['-', 'Sin Nombre', 'Sin descripción']
            ])

            expect(mapearFilasMateriasExcel(materiaIncompleta)).toEqual([
                {
                    ID: '-',
                    'Nombre de la Materia': 'Sin Nombre',
                    'Descripción': 'Sin descripción'
                }
            ])
        })

        test('devuelve arreglos vacíos cuando no hay materias', () => {
            expect(mapearFilasMateriasPDF([])).toEqual([])
            expect(mapearFilasMateriasExcel([])).toEqual([])
        })
    })
})
