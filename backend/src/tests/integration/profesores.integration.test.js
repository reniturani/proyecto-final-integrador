import { describe, test, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test_secret_profy';
process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgres://user:pass@localhost:5432/profy_test';

const emailService = require('../../services/email.service');
const enviarCorreoMock = vi
    .spyOn(emailService, 'enviarCorreoVerificacion')
    .mockResolvedValue({ messageId: 'mock-id' });

const app = require('../../app');
const Profesor = require('../../models/profesores');
const Materia = require('../../models/materias');
const ProfesorMateria = require('../../models/profesorMateria');

const generarToken = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

describe('Entidad Profesores - Tests de Integración Backend (/api/profesores)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('POST /api/profesores', () => {
        const nuevoProfesorPayload = {
            nombre: 'Laura',
            apellido: 'Gómez',
            email: 'laura@profy.com',
            password: 'Password123',
            descripcion: 'Profesora universitaria con experiencia en programación y algoritmos.',
            precio_hora: 5500,
            modalidad: 'Virtual',
            ubicacion: 'Bahía Blanca',
            materias: [1, 2]
        };

        test('crea el docente con contraseña hasheada, verificado: false, token_verificacion, materias asociadas y dispara correo en Brevo', async () => {
            const createSpy = vi.spyOn(Profesor, 'create').mockImplementation(async (datos) => ({
                id_profesor: 15,
                ...datos
            }));
            const bulkCreateSpy = vi.spyOn(ProfesorMateria, 'bulkCreate').mockResolvedValue([]);

            const res = await request(app)
                .post('/api/profesores')
                .send(nuevoProfesorPayload);

            expect(res.status).toBe(201);
            expect(res.body.profesor).toEqual({
                id_profesor: 15,
                nombre: 'Laura',
                email: 'laura@profy.com'
            });

            const datosGuardados = createSpy.mock.calls[0][0];
            expect(datosGuardados.password).not.toBe('Password123');
            expect(datosGuardados.password.startsWith('$2')).toBe(true);
            expect(datosGuardados.verificado).toBe(false);
            expect(typeof datosGuardados.token_verificacion).toBe('string');
            expect(datosGuardados.token_verificacion.length).toBe(64);

            expect(bulkCreateSpy).toHaveBeenCalledWith([
                { id_profesor: 15, id_materia: 1 },
                { id_profesor: 15, id_materia: 2 }
            ]);

            expect(enviarCorreoMock).toHaveBeenCalledWith({
                email: 'laura@profy.com',
                nombre: 'Laura',
                token: datosGuardados.token_verificacion
            });
        });

        test('devuelve 400 si faltan campos obligatorios', async () => {
            const res = await request(app)
                .post('/api/profesores')
                .send({ nombre: 'Laura', email: 'laura@profy.com' });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe('Faltan campos obligatorios');
        });

        test('devuelve 400 si precio_hora es negativo', async () => {
            const res = await request(app)
                .post('/api/profesores')
                .send({ ...nuevoProfesorPayload, precio_hora: -500 });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe('El precio por hora no puede ser negativo');
        });

        test('devuelve 400 ante correo duplicado (SequelizeUniqueConstraintError)', async () => {
            const errorDuplicado = new Error('Unique constraint');
            errorDuplicado.name = 'SequelizeUniqueConstraintError';
            vi.spyOn(Profesor, 'create').mockRejectedValue(errorDuplicado);

            const res = await request(app)
                .post('/api/profesores')
                .send(nuevoProfesorPayload);

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toBe('El email ya está registrado');
        });
    });

    describe('GET /api/profesores', () => {
        test('devuelve listado paginado, filtrado por modalidad y ordenado correctamente', async () => {
            vi.spyOn(Profesor, 'findOne').mockResolvedValue({ id_profesor: 1, modalidad: 'Virtual' });
            const findAndCountSpy = vi.spyOn(Profesor, 'findAndCountAll').mockResolvedValue({
                count: 12,
                rows: [
                    {
                        id_profesor: 3,
                        nombre: 'Carlos',
                        apellido: 'Ruiz',
                        email: 'carlos@profy.com',
                        modalidad: 'Virtual',
                        precio_hora: '6000.00',
                        Materias: [{ id_materia: 1, nombre: 'Análisis Matemático I' }]
                    }
                ]
            });

            const res = await request(app).get(
                '/api/profesores?page=2&limit=5&modalidad=Virtual&nombre=Carlos&sortBy=precio_hora&order=DESC'
            );

            expect(res.status).toBe(200);
            expect(res.body).toEqual({
                totalRegistros: 12,
                totalPaginas: 3,
                paginaActual: 2,
                profesores: expect.any(Array)
            });

            const opcionesConsulta = findAndCountSpy.mock.calls[0][0];
            expect(opcionesConsulta.limit).toBe(5);
            expect(opcionesConsulta.offset).toBe(5);
            expect(opcionesConsulta.order).toEqual([['precio_hora', 'DESC']]);
            expect(opcionesConsulta.where.modalidad).toBe('Virtual');
        });

        test('devuelve 404 cuando no se encuentran profesores para los filtros', async () => {
            vi.spyOn(Profesor, 'findAndCountAll').mockResolvedValue({ count: 0, rows: [] });

            const res = await request(app).get('/api/profesores?nombre=Inexistente');

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('No se encontraron profesores para los filtros indicados');
        });
    });

    describe('GET /api/profesores/:id y GET /api/profesores/:id/materias', () => {
        test('obtiene ficha completa del profesor por ID', async () => {
            vi.spyOn(Profesor, 'findByPk').mockResolvedValue({
                id_profesor: 7,
                nombre: 'Sofía',
                apellido: 'Martínez',
                email: 'sofia@profy.com',
                modalidad: 'Mixta',
                precio_hora: '7600.00'
            });

            const res = await request(app).get('/api/profesores/7');

            expect(res.status).toBe(200);
            expect(res.body.id_profesor).toBe(7);
            expect(res.body.password).toBeUndefined();
        });

        test('devuelve 404 si el profesor no existe', async () => {
            vi.spyOn(Profesor, 'findByPk').mockResolvedValue(null);

            const res = await request(app).get('/api/profesores/999');

            expect(res.status).toBe(404);
            expect(res.body.mensaje).toBe('Profesor no encontrado');
        });

        test('obtiene listado paginado de materias asignadas a un profesor', async () => {
            vi.spyOn(Profesor, 'findByPk').mockResolvedValue({ id_profesor: 7, nombre: 'Sofía' });
            vi.spyOn(Materia, 'findAndCountAll').mockResolvedValue({
                count: 2,
                rows: [
                    { id_materia: 1, nombre: 'Análisis Matemático I' },
                    { id_materia: 2, nombre: 'Programación I' }
                ]
            });

            const res = await request(app).get('/api/profesores/7/materias?pagina=1&limite=10');

            expect(res.status).toBe(200);
            expect(res.body).toEqual({
                materias: [
                    { id_materia: 1, nombre: 'Análisis Matemático I' },
                    { id_materia: 2, nombre: 'Programación I' }
                ],
                totalRegistros: 2,
                pagina: 1,
                limite: 10,
                totalPaginas: 1
            });
        });
    });

    describe('PUT /api/profesores/:id', () => {
        test('bloquea con 401 sin token y con 403 si otro profesor intenta editar el perfil', async () => {
            const resSinToken = await request(app)
                .put('/api/profesores/7')
                .send({ nombre: 'Hack' });
            expect(resSinToken.status).toBe(401);

            const tokenOtroProfesor = generarToken({ id: 99, tipo: 'profesor' });
            const resOtroProf = await request(app)
                .put('/api/profesores/7')
                .set('Authorization', `Bearer ${tokenOtroProfesor}`)
                .send({ nombre: 'Hack' });
            expect(resOtroProf.status).toBe(403);
        });

        test('permite actualizar datos, contraseña nueva y sincronizar materias en profesor_materia', async () => {
            const updateMock = vi.fn().mockResolvedValue(true);
            vi.spyOn(Profesor, 'findByPk').mockResolvedValue({
                id_profesor: 7,
                nombre: 'Sofía',
                apellido: 'Martínez',
                email: 'sofia@profy.com',
                password: 'hash_anterior',
                descripcion: 'Desc anterior',
                precio_hora: '7000.00',
                modalidad: 'Virtual',
                ubicacion: 'Centro',
                foto_url: null,
                formacion: {},
                tiene_experiencia: true,
                detalle_experiencia: 'Experiencia previa',
                update: updateMock
            });

            const destroyMateriasSpy = vi.spyOn(ProfesorMateria, 'destroy').mockResolvedValue(1);
            const bulkCreateSpy = vi.spyOn(ProfesorMateria, 'bulkCreate').mockResolvedValue([]);

            const tokenPropio = generarToken({ id: 7, tipo: 'profesor' });
            const res = await request(app)
                .put('/api/profesores/7')
                .set('Authorization', `Bearer ${tokenPropio}`)
                .send({
                    nombre: 'Sofía Elena',
                    precio_hora: 8000,
                    password: 'NuevaPassword123',
                    materias: [2, 3]
                });

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe('Profesor actualizado correctamente');

            const camposActualizados = updateMock.mock.calls[0][0];
            expect(camposActualizados.nombre).toBe('Sofía Elena');
            expect(camposActualizados.precio_hora).toBe(8000);
            expect(camposActualizados.password).not.toBe('NuevaPassword123');
            expect(camposActualizados.password.startsWith('$2')).toBe(true);

            expect(destroyMateriasSpy).toHaveBeenCalledWith({ where: { id_profesor: '7' } });
            expect(bulkCreateSpy).toHaveBeenCalledWith([
                { id_profesor: '7', id_materia: 2 },
                { id_profesor: '7', id_materia: 3 }
            ]);
        });
    });

    describe('DELETE /api/profesores/:id', () => {
        test('bloquea con 403 si el usuario no es administrador', async () => {
            const tokenProfesor = generarToken({ id: 7, tipo: 'profesor' });

            const res = await request(app)
                .delete('/api/profesores/7')
                .set('Authorization', `Bearer ${tokenProfesor}`);

            expect(res.status).toBe(403);
        });

        test('elimina el profesor cuando el usuario es administrador', async () => {
            const destroyMock = vi.fn().mockResolvedValue(true);
            vi.spyOn(Profesor, 'findByPk').mockResolvedValue({
                id_profesor: 7,
                destroy: destroyMock
            });

            const tokenAdmin = generarToken({ id: 1, tipo: 'administrador' });

            const res = await request(app)
                .delete('/api/profesores/7')
                .set('Authorization', `Bearer ${tokenAdmin}`);

            expect(res.status).toBe(200);
            expect(res.body.mensaje).toBe('Profesor eliminado correctamente');
            expect(destroyMock).toHaveBeenCalledTimes(1);
        });
    });
});