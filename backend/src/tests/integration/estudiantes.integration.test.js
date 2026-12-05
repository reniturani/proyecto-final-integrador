
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

process.env.JWT_SECRET = 'test_secret_profy';
process.env.DATABASE_URL =
    process.env.DATABASE_URL ||
    'postgres://user:pass@localhost:5432/profy_test';

const emailService = require('../../services/email.service');

const enviarCorreoMock = vi
    .spyOn(emailService, 'enviarCorreoVerificacion')
    .mockResolvedValue({ messageId: 'mock-id' });

const app = require('../../app');

const Estudiante = require('../../models/estudiantes');

const generarToken = (payload) =>
    jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('Entidad Estudiantes - Tests de Integración Backend (/api/estudiantes)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    const estudiantePayload = {
        nombre: 'Laura',
        apellido: 'Gómez',
        email: 'laura@profy.com',
        password: 'Password123',
        presentacion: 'Soy estudiante y me interesa aprender programación y matemática.',
        materias: [1, 2]
    };

    describe('POST /api/estudiantes', () => {
        test('registra un estudiante con contraseña hasheada, verificación pendiente y envío de correo', async () => {
            vi.spyOn(Estudiante, 'findOne').mockResolvedValue(null);
            
            const createSpy = vi.spyOn(Estudiante, 'create');

            createSpy.mockImplementation(async (datos) => ({
                id_estudiante: 15,
                ...datos,
                toJSON() {
                    return {
                        id_estudiante: 15,
                        ...datos
                    };
                }
            }));

            const res = await request(app)
                .post('/api/estudiantes')
                .send(estudiantePayload);

            expect(res.status).toBe(201);
            expect(res.body.datos).toEqual({
                id_estudiante: 15,
                nombre: 'Laura',
                email: 'laura@profy.com'
            });

            const datosGuardados = createSpy.mock.calls[0][0];

            expect(datosGuardados.password).not.toBe('Password123');
            expect(datosGuardados.password.startsWith('$2')).toBe(true);
            expect(await bcrypt.compare(
                'Password123',
                datosGuardados.password
            )).toBe(true);

            expect(datosGuardados.verificado).toBe(false);
            expect(typeof datosGuardados.token_verificacion).toBe('string');
            expect(datosGuardados.token_verificacion).toHaveLength(64);

            expect(datosGuardados.materias).toEqual([1, 2]);

            expect(enviarCorreoMock).toHaveBeenCalledWith({
                email: 'laura@profy.com',
                nombre: 'Laura',
                token: datosGuardados.token_verificacion
            });
        });

        test('devuelve 400 si faltan campos obligatorios', async () => {
            const res = await request(app)
                .post('/api/estudiantes')
                .send({
                    nombre: 'Laura',
                    email: 'laura@profy.com'
                });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe(
                'Nombre, apellido, email y contraseña son obligatorios'
            );
        });

        test('devuelve 409 si el email ya está registrado', async () => {
            vi.spyOn(Estudiante, 'findOne').mockResolvedValue({
                id_estudiante: 10,
                email: 'laura@profy.com'
            });

            const res = await request(app)
                .post('/api/estudiantes')
                .send(estudiantePayload);

            expect(res.status).toBe(409);
            expect(res.body.mensaje).toBe('El email ya está registrado');
        });
    });

    describe('GET /api/estudiantes', () => {
        test('bloquea el listado sin token o con un usuario que no es administrador', async () => {
            const resSinToken = await request(app)
                .get('/api/estudiantes');

            expect(resSinToken.status).toBe(401);

            const tokenEstudiante = generarToken({
                id: 7,
                tipo: 'estudiante'
            });

            const resEstudiante = await request(app)
                .get('/api/estudiantes')
                .set('Authorization', `Bearer ${tokenEstudiante}`);

            expect(resEstudiante.status).toBe(403);

            const tokenProfesor = generarToken({
                id: 8,
                tipo: 'profesor'
            });

            const resProfesor = await request(app)
                .get('/api/estudiantes')
                .set('Authorization', `Bearer ${tokenProfesor}`);

            expect(resProfesor.status).toBe(403);
        });

        test('devuelve listado paginado, filtrado y ordenado correctamente para administrador', async () => {
            const findAndCountSpy = vi
                .spyOn(Estudiante, 'findAndCountAll')
                .mockResolvedValue({
                    count: 12,
                    rows: [
                        {
                            id_estudiante: 3,
                            nombre: 'Carlos',
                            apellido: 'Ruiz',
                            email: 'carlos@profy.com',
                            materias: [1, 2]
                        }
                    ]
                });

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .get('/api/estudiantes?pagina=2&limite=5&buscar=Carlos&orden=nombre&direccion=DESC')
                .set('Authorization', `Bearer ${tokenAdmin}`);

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
            expect(opcionesConsulta.order).toEqual([
                ['nombre', 'DESC']
            ]);

            expect(opcionesConsulta.where).toBeDefined();
            expect(opcionesConsulta.where[Object.getOwnPropertySymbols(
                opcionesConsulta.where
            )[0]]).toHaveLength(3);

            expect(opcionesConsulta.attributes).toEqual({
                exclude: ['password']
            });
        });

        test('devuelve un listado vacío cuando no existen estudiantes para la búsqueda', async () => {
            vi.spyOn(Estudiante, 'findAndCountAll').mockResolvedValue({
                count: 0,
                rows: []
            });

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .get('/api/estudiantes?buscar=Inexistente')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(200);
            expect(res.body.datos).toEqual([]);
            expect(res.body.totalRegistros).toBe(0);
            expect(res.body.totalPaginas).toBe(0);
        });
    });

    describe('GET /api/estudiantes/:id', () => {
        test('permite al estudiante consultar su propio perfil', async () => {
            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue({
                id_estudiante: 7,
                nombre: 'Sofía',
                apellido: 'Martínez',
                email: 'sofia@profy.com',
                materias: [1, 2]
            });

            const tokenPropio = generarToken({
                id: 7,
                tipo: 'estudiante'
            });

            const res = await request(app)
                .get('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenPropio}`);

            expect(res.status).toBe(200);
            expect(res.body.id_estudiante).toBe(7);
            expect(res.body.password).toBeUndefined();
        });

        test('devuelve 403 si un estudiante intenta consultar el perfil de otro', async () => {
            const tokenOtroEstudiante = generarToken({
                id: 99,
                tipo: 'estudiante'
            });

            const res = await request(app)
                .get('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenOtroEstudiante}`);

            expect(res.status).toBe(403);
        });

        test('permite al administrador consultar cualquier perfil', async () => {
            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue({
                id_estudiante: 7,
                nombre: 'Sofía',
                apellido: 'Martínez',
                email: 'sofia@profy.com'
            });

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .get('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(200);
            expect(res.body.id_estudiante).toBe(7);
        });

        test('devuelve 404 si el estudiante no existe', async () => {
            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue(null);

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .get('/api/estudiantes/999')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Estudiante no encontrado');
        });
    });

    describe('PUT /api/estudiantes/:id', () => {
        test('bloquea con 401 sin token y con 403 si otro estudiante intenta editar el perfil', async () => {
            const resSinToken = await request(app)
                .put('/api/estudiantes/7')
                .send({ nombre: 'Hack' });

            expect(resSinToken.status).toBe(401);

            const tokenOtroEstudiante = generarToken({
                id: 99,
                tipo: 'estudiante'
            });

            const resOtroEstudiante = await request(app)
                .put('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenOtroEstudiante}`)
                .send({ nombre: 'Hack' });

            expect(resOtroEstudiante.status).toBe(403);
        });

        test('permite actualizar los datos del propio perfil y las materias de interés', async () => {
            const estudianteMock = {
                id_estudiante: 7,
                nombre: 'Sofía',
                apellido: 'Martínez',
                email: 'sofia@profy.com',
                password: 'hash_anterior',
                presentacion: 'Presentación anterior',
                materias: [1],
                update: vi.fn(),
                toJSON() {
                    return {
                        id_estudiante: this.id_estudiante,
                        nombre: this.nombre,
                        apellido: this.apellido,
                        email: this.email,
                        presentacion: this.presentacion,
                        materias: this.materias
                    };
                }
            };

            estudianteMock.update.mockImplementation(async (cambios) => {
                Object.assign(estudianteMock, cambios);
            });

            vi.spyOn(Estudiante, 'findByPk')
                .mockResolvedValue(estudianteMock);

            const tokenPropio = generarToken({
                id: 7,
                tipo: 'estudiante'
            });

            const res = await request(app)
                .put('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenPropio}`)
                .send({
                    nombre: 'Sofía Elena',
                    apellido: 'Martínez',
                    presentacion: 'Me interesa aprender programación.',
                    materias: [2, 3]
                });

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe(
                'Estudiante actualizado correctamente'
            );

            const camposActualizados =
                estudianteMock.update.mock.calls[0][0];

            expect(camposActualizados.nombre).toBe('Sofía Elena');
            expect(camposActualizados.apellido).toBe('Martínez');
            expect(camposActualizados.presentacion).toBe(
                'Me interesa aprender programación.'
            );
            expect(camposActualizados.materias).toEqual([2, 3]);
        });

        test('devuelve 400 si las materias no se envían como una lista', async () => {
            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue({
                id_estudiante: 7,
                update: vi.fn()
            });

            const tokenPropio = generarToken({
                id: 7,
                tipo: 'estudiante'
            });

            const res = await request(app)
                .put('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenPropio}`)
                .send({ materias: 'programacion' });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe(
                'Las materias deben enviarse como una lista'
            );
        });
    });

    describe('DELETE /api/estudiantes/:id', () => {
        test('bloquea con 403 si el usuario no es administrador', async () => {
            const tokenEstudiante = generarToken({
                id: 7,
                tipo: 'estudiante'
            });

            const resEstudiante = await request(app)
                .delete('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenEstudiante}`);

            expect(resEstudiante.status).toBe(403);

            const tokenProfesor = generarToken({
                id: 8,
                tipo: 'profesor'
            });

            const resProfesor = await request(app)
                .delete('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenProfesor}`);

            expect(resProfesor.status).toBe(403);
        });

        test('elimina al estudiante cuando el usuario es administrador', async () => {
            const destroyMock = vi.fn().mockResolvedValue(true);

            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue({
                id_estudiante: 7,
                destroy: destroyMock
            });

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .delete('/api/estudiantes/7')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe(
                'Estudiante eliminado correctamente'
            );
            expect(destroyMock).toHaveBeenCalledTimes(1);
        });

        test('devuelve 404 si se intenta eliminar un estudiante inexistente', async () => {
            vi.spyOn(Estudiante, 'findByPk').mockResolvedValue(null);

            const tokenAdmin = generarToken({
                id: 1,
                tipo: 'administrador'
            });

            const res = await request(app)
                .delete('/api/estudiantes/999')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Estudiante no encontrado');
        });
    });
});
