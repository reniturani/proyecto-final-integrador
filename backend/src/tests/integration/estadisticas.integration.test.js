import { createRequire } from 'node:module'
import { describe, test, expect, vi, beforeEach } from 'vitest'

const require = createRequire(import.meta.url)
const jwt = require('jsonwebtoken')
const request = require('supertest')

process.env.JWT_SECRET = process.env.JWT_SECRET || 'secreto-test-estadisticas-profy'

const { Estudiante, Profesor, Materia } = require('../../models')

const spyEstudianteCount = vi.spyOn(Estudiante, 'count')
const spyProfesorFindAll = vi.spyOn(Profesor, 'findAll')
const spyMateriaFindAll = vi.spyOn(Materia, 'findAll')

const app = require('../../app')

describe('Módulo de Estadísticas (/api/estadisticas) - Tests de Integración Backend', () => {
    const tokenAdmin = jwt.sign(
        { id: 'admin', tipo: 'administrador' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    )

    const tokenEstudiante = jwt.sign(
        { id: 10, tipo: 'estudiante' },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    )

    beforeEach(() => {
        vi.clearAllMocks()
    })

    test('rechaza peticiones sin token (401) o de usuarios que no son administrador (403)', async () => {
        const resSinToken = await request(app).get('/api/estadisticas')
        expect(resSinToken.status).toBe(401)

        const resEstudiante = await request(app)
        .get('/api/estadisticas')
        .set('Authorization', `Bearer ${tokenEstudiante}`)
        expect(resEstudiante.status).toBe(403)
        expect(resEstudiante.body.mensaje).toBe(
        'Acceso denegado: solo el administrador puede realizar esta acción'
        )
    })

    test('calcula totales, tarifa promedio, distribución por modalidad y profesores por materia', async () => {
        spyEstudianteCount.mockResolvedValue(42)

        spyProfesorFindAll.mockResolvedValue([
        { id_profesor: 1, modalidad: 'Virtual', precio_hora: '5000' },
        { id_profesor: 2, modalidad: 'Virtual', precio_hora: '7000' },
        { id_profesor: 3, modalidad: 'Presencial', precio_hora: '6000' },
        { id_profesor: 4, modalidad: 'Híbrida', precio_hora: '8000' },
        ])

        spyMateriaFindAll.mockResolvedValue([
        {
            id_materia: 1,
            nombre: 'Análisis Matemático I',
            Profesors: [{ id_profesor: 1 }, { id_profesor: 2 }, { id_profesor: 4 }],
        },
        {
            id_materia: 2,
            nombre: 'Programación I',
            Profesors: [{ id_profesor: 1 }, { id_profesor: 3 }],
        },
        {
            id_materia: 3,
            nombre: 'Física II',
            Profesors: [],
        },
        ])

        const res = await request(app)
        .get('/api/estadisticas')
        .set('Authorization', `Bearer ${tokenAdmin}`)

        expect(res.status).toBe(200)
        expect(res.body).toEqual({
        totalProfesores: 4,
        totalMaterias: 3,
        totalEstudiantes: 42,
        precioPromedio: 6500,
        modalidades: {
            Virtual: 2,
            Presencial: 1,
            Mixta: 1,
        },
        profesoresPorMateria: {
            'Análisis Matemático I': 3,
            'Programación I': 2,
            'Física II': 0,
        },
        })
    })

    test('devuelve valores en cero sin errores de división cuando la base está vacía', async () => {
        spyEstudianteCount.mockResolvedValue(0)
        spyProfesorFindAll.mockResolvedValue([])
        spyMateriaFindAll.mockResolvedValue([])

        const res = await request(app)
        .get('/api/estadisticas')
        .set('Authorization', `Bearer ${tokenAdmin}`)

        expect(res.status).toBe(200)
        expect(res.body).toEqual({
        totalProfesores: 0,
        totalMaterias: 0,
        totalEstudiantes: 0,
        precioPromedio: 0,
        modalidades: {
            Virtual: 0,
            Presencial: 0,
            Mixta: 0,
        },
        profesoresPorMateria: {},
        })
    })

    test('devuelve 500 si falla una consulta en la base de datos', async () => {
        spyEstudianteCount.mockRejectedValue(new Error('Fallo de conexión'))

        const res = await request(app)
        .get('/api/estadisticas')
        .set('Authorization', `Bearer ${tokenAdmin}`)

        expect(res.status).toBe(500)
        expect(res.body.mensaje).toBe(
        'Error interno al calcular las estadísticas del sistema'
        )
    })
})