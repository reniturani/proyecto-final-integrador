
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret_profy';
process.env.DATABASE_URL =
    process.env.DATABASE_URL ||
    'postgres://user:pass@localhost:5432/profy_test';

const app = require('../../app');
const Materia = require('../../models/materias');

const generarToken = (payload) =>
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

const tokenAdmin = generarToken({
    id: 1,
    tipo: 'administrador'
});

const tokenEstudiante = generarToken({
    id: 7,
    tipo: 'estudiante'
});

const tokenProfesor = generarToken({
    id: 8,
    tipo: 'profesor'
});

describe('Entidad Materias - Tests de Integración Backend (/api/materias)', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    const materiaPayload = {
        nombre: 'Programación Avanzada',
        descripcion: 'Materia sobre programación y desarrollo de software.'
    };

    describe('GET /api/materias', () => {
        test('devuelve listado paginado, filtrado y ordenado correctamente', async () => {
            const findAndCountSpy = vi
                .spyOn(Materia, 'findAndCountAll')
                .mockResolvedValue({
                    count: 12,
                    rows: [
                        {
                            id_materia: 3,
                            nombre: 'Programación Avanzada',
                            descripcion: 'Desarrollo de software'
                        }
                    ]
                });

            const res = await request(app)
                .get('/api/materias?pagina=2&limite=5&buscar=Programación&orden=nombre&direccion=DESC');

            expect(res.status).toBe(200);

            expect(res.body).toEqual({
                datos: expect.any(Array),
                totalRegistros: 12,
                pagina: 2,
                limite: 5,
                totalPaginas: 3
            });

            const opcionesConsulta = findAndCountSpy.mock.calls[0][0];

            expect(opcionesConsulta.limit).toBe(5);
            expect(opcionesConsulta.offset).toBe(5);
            expect(opcionesConsulta.order).toHaveLength(1);
            expect(opcionesConsulta.order[0][0]).toMatchObject({
                fn: 'TRANSLATE',
                args: [
                    { fn: 'LOWER', args: [{ col: 'nombre' }] },
                    'áéíóúüñ',
                    'aeiouun'
                ]
            });
            expect(opcionesConsulta.order[0][1]).toBe('DESC');
            expect(opcionesConsulta.where).toBeDefined();
        });

        test('devuelve un listado vacío cuando no hay materias para la búsqueda', async () => {
            vi.spyOn(Materia, 'findAndCountAll').mockResolvedValue({
                count: 0,
                rows: []
            });

            const res = await request(app)
                .get('/api/materias?buscar=Inexistente');

            expect(res.status).toBe(200);
            expect(res.body.datos).toEqual([]);
            expect(res.body.totalRegistros).toBe(0);
            expect(res.body.totalPaginas).toBe(0);
        });

        test('permite consultar el listado sin autenticación', async () => {
            vi.spyOn(Materia, 'findAndCountAll').mockResolvedValue({
                count: 0,
                rows: []
            });

            const res = await request(app)
                .get('/api/materias');

            expect(res.status).toBe(200);
        });
    });

    describe('GET /api/materias/:id', () => {
        test('devuelve una materia existente por su ID', async () => {
            vi.spyOn(Materia, 'findByPk').mockResolvedValue({
                id_materia: 3,
                nombre: 'Programación Avanzada',
                descripcion: 'Desarrollo de software'
            });

            const res = await request(app)
                .get('/api/materias/3');

            expect(res.status).toBe(200);
            expect(res.body.id_materia).toBe(3);
            expect(res.body.nombre).toBe('Programación Avanzada');
        });

        test('devuelve 404 si la materia no existe', async () => {
            vi.spyOn(Materia, 'findByPk').mockResolvedValue(null);

            const res = await request(app)
                .get('/api/materias/999');

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Materia no encontrada');
        });
    });

    describe('POST /api/materias', () => {
        test('permite crear una materia cuando el usuario es administrador', async () => {
            const createSpy = vi
                .spyOn(Materia, 'create')
                .mockImplementation(async (datos) => ({
                    id_materia: 15,
                    ...datos
                }));

            const res = await request(app)
                .post('/api/materias')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send(materiaPayload);

            expect(res.status).toBe(201);
            expect(res.body.mensaje).toBe('Materia creada correctamente');
            expect(res.body.materia).toEqual({
                id_materia: 15,
                nombre: 'Programación Avanzada',
                descripcion: 'Materia sobre programación y desarrollo de software.'
            });

            expect(createSpy).toHaveBeenCalledWith({
                nombre: 'Programación Avanzada',
                descripcion: 'Materia sobre programación y desarrollo de software.'
            });
        });

        test('devuelve 400 si el nombre está vacío', async () => {
            const createSpy = vi.spyOn(Materia, 'create');

            const res = await request(app)
                .post('/api/materias')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({
                    nombre: '   ',
                    descripcion: 'Descripción de prueba'
                });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe(
                'El nombre es un campo obligatorio y debe ser un texto válido'
            );
            expect(createSpy).not.toHaveBeenCalled();
        });

        test('devuelve 409 si el nombre ya existe', async () => {
            const errorDuplicado = new Error('Unique constraint');
            errorDuplicado.name = 'SequelizeUniqueConstraintError';

            vi.spyOn(Materia, 'create')
                .mockRejectedValue(errorDuplicado);

            const res = await request(app)
                .post('/api/materias')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send(materiaPayload);

            expect(res.status).toBe(409);
            expect(res.body.mensaje).toBe(
                'Ya existe una materia con ese nombre'
            );
        });

        test('devuelve 400 si la descripción no es un texto', async () => {
            const res = await request(app)
                .post('/api/materias')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({
                    nombre: 'Programación Avanzada',
                    descripcion: 123
                });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe(
                'La descripción debe ser un texto'
            );
        });
    });

    describe('PUT /api/materias/:id', () => {
        test('permite actualizar una materia existente como administrador', async () => {
            const updateMock = vi.fn().mockImplementation(async (cambios) => {
                Object.assign(materiaMock, cambios);
            });

            const materiaMock = {
                id_materia: 3,
                nombre: 'Programación I',
                descripcion: 'Descripción anterior',
                update: updateMock
            };

            vi.spyOn(Materia, 'findByPk')
                .mockResolvedValue(materiaMock);

            const res = await request(app)
                .put('/api/materias/3')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({
                    nombre: 'Programación Avanzada',
                    descripcion: 'Nueva descripción'
                });

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe(
                'Materia actualizada correctamente'
            );

            expect(updateMock).toHaveBeenCalledWith({
                nombre: 'Programación Avanzada',
                descripcion: 'Nueva descripción'
            });
        });

        test('devuelve 404 si se intenta actualizar una materia inexistente', async () => {
            vi.spyOn(Materia, 'findByPk').mockResolvedValue(null);

            const res = await request(app)
                .put('/api/materias/999')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({
                    nombre: 'Materia inexistente'
                });

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Materia no encontrada');
        });

        test('devuelve 400 si no se envían campos para actualizar', async () => {
            vi.spyOn(Materia, 'findByPk').mockResolvedValue({
                id_materia: 3,
                nombre: 'Programación I',
                update: vi.fn()
            });

            const res = await request(app)
                .put('/api/materias/3')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({});

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe(
                'Debe enviar al menos un campo para actualizar'
            );
        });

        test('devuelve 409 si el nuevo nombre ya pertenece a otra materia', async () => {
            const errorDuplicado = new Error('Unique constraint');
            errorDuplicado.name = 'SequelizeUniqueConstraintError';

            const updateMock = vi.fn().mockRejectedValue(errorDuplicado);

            vi.spyOn(Materia, 'findByPk').mockResolvedValue({
                id_materia: 3,
                nombre: 'Programación I',
                update: updateMock
            });

            const res = await request(app)
                .put('/api/materias/3')
                .set('Authorization', `Bearer ${tokenAdmin}`)
                .send({
                    nombre: 'Programación II'
                });

            expect(res.status).toBe(409);
            expect(res.body.mensaje).toBe(
                'Ya existe una materia con ese nombre'
            );
        });
    });

    describe('DELETE /api/materias/:id', () => {
        test('permite eliminar una materia cuando el usuario es administrador', async () => {
            const destroyMock = vi.fn().mockResolvedValue(true);

            vi.spyOn(Materia, 'findByPk').mockResolvedValue({
                id_materia: 3,
                nombre: 'Programación I',
                destroy: destroyMock
            });

            const res = await request(app)
                .delete('/api/materias/3')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe(
                'Materia eliminada correctamente'
            );
            expect(destroyMock).toHaveBeenCalledTimes(1);
        });

        test('devuelve 404 si se intenta eliminar una materia inexistente', async () => {
            vi.spyOn(Materia, 'findByPk').mockResolvedValue(null);

            const res = await request(app)
                .delete('/api/materias/999')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Materia no encontrada');
        });

        test('maneja el error de integridad referencial si la materia está asociada a un profesor', async () => {
            const errorFK = new Error('Foreign key constraint');
            errorFK.name = 'SequelizeForeignKeyConstraintError';

            const destroyMock = vi.fn().mockRejectedValue(errorFK);

            vi.spyOn(Materia, 'findByPk').mockResolvedValue({
                id_materia: 3,
                nombre: 'Programación I',
                destroy: destroyMock
            });

            const res = await request(app)
                .delete('/api/materias/3')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(500);
            expect(res.body.mensaje).toBe(
                'Error interno al eliminar la materia'
            );
            expect(destroyMock).toHaveBeenCalledTimes(1);
        });
    });

    describe('Control de permisos de escritura', () => {
        const endpoints = [
            {
                metodo: 'post',
                ruta: '/api/materias',
                datos: materiaPayload
            },
            {
                metodo: 'put',
                ruta: '/api/materias/3',
                datos: { nombre: 'Programación Actualizada' }
            },
            {
                metodo: 'delete',
                ruta: '/api/materias/3'
            }
        ];

        test.each(endpoints)(
            '$metodo $ruta devuelve 401 cuando no se envía token',
            async ({ metodo, ruta, datos }) => {
                let req = request(app)[metodo](ruta);

                if (datos) req = req.send(datos);

                const res = await req;

                expect(res.status).toBe(401);
            }
        );

        test.each([
            ['estudiante', tokenEstudiante],
            ['profesor', tokenProfesor]
        ])(
            'bloquea con 403 las operaciones de escritura para el rol %s',
            async (rol, token) => {
                for (const endpoint of endpoints) {
                    let req = request(app)[endpoint.metodo](endpoint.ruta)
                        .set('Authorization', `Bearer ${token}`);

                    if (endpoint.datos) {
                        req = req.send(endpoint.datos);
                    }

                    const res = await req;

                    expect(res.status).toBe(403);
                }
            }
        );
    });
});
