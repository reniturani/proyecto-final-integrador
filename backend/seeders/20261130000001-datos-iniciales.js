'use strict';
const bcrypt = require('bcrypt');

module.exports = {
    async up(queryInterface) {
        // 1. Materias iniciales
        const [materiasCount] = await queryInterface.sequelize.query(
            'SELECT COUNT(*) AS total FROM materia;'
        );

        if (Number(materiasCount[0].total) === 0) {
            await queryInterface.bulkInsert('materia', [
                { nombre: 'Análisis Matemático I', descripcion: 'Límites, derivadas, integrales y sucesiones' },
                { nombre: 'Programación I', descripcion: 'Lógica de programación, algoritmos y estructuras de datos' },
                { nombre: 'Física General', descripcion: 'Cinemática, dinámica, trabajo y energía' },
                { nombre: 'Inglés Técnico', descripcion: 'Comprensión lectora y conversación aplicada' },
                { nombre: 'Base de Datos', descripcion: 'Modelado relacional, normalización y consultas SQL' }
            ]);
        }

        // 2. Profesores iniciales (incluye cuenta de prueba)
        const [profesoresCount] = await queryInterface.sequelize.query(
            'SELECT COUNT(*) AS total FROM profesores;'
        );

        if (Number(profesoresCount[0].total) === 0) {
            const passwordProfesor = await bcrypt.hash('Profesor123!', 10);

            await queryInterface.bulkInsert('profesores', [
                {
                    nombre: 'Carlos',
                    apellido: 'Mendoza',
                    email: 'profesor.prueba@profy.com',
                    password: passwordProfesor,
                    foto_url: null,
                    descripcion: 'Ingeniero con 8 años de experiencia dictando clases particulares de matemática y física universitaria.',
                    precio_hora: 8500.00,
                    modalidad: 'Virtual',
                    ubicacion: 'Bahía Blanca',
                    verificado: true,
                    token_verificacion: null
                },
                {
                    nombre: 'Laura',
                    apellido: 'Fernández',
                    email: 'laura.fernandez@profy.com',
                    password: passwordProfesor,
                    foto_url: null,
                    descripcion: 'Desarrolladora de software y docente de programación y bases de datos relacionales.',
                    precio_hora: 9500.00,
                    modalidad: 'Híbrida',
                    ubicacion: 'Bahía Blanca',
                    verificado: true,
                    token_verificacion: null
                },
                {
                    nombre: 'Martín',
                    apellido: 'Sosa',
                    email: 'martin.sosa@profy.com',
                    password: passwordProfesor,
                    foto_url: null,
                    descripcion: 'Traductor público especializado en inglés técnico para carreras de ingeniería y sistemas.',
                    precio_hora: 7000.00,
                    modalidad: 'Presencial',
                    ubicacion: 'Bahía Blanca',
                    verificado: true,
                    token_verificacion: null
                }
            ]);
        }

        // 3. Relaciones Profesor - Materia
        const [relacionesCount] = await queryInterface.sequelize.query(
            'SELECT COUNT(*) AS total FROM profesor_materia;'
        );

        if (Number(relacionesCount[0].total) === 0) {
            const [profesores] = await queryInterface.sequelize.query(
                'SELECT id_profesor, email FROM profesores;'
            );
            const [materias] = await queryInterface.sequelize.query(
                'SELECT id_materia, nombre FROM materia;'
            );

            const profByEmail = Object.fromEntries(profesores.map(p => [p.email, p.id_profesor]));
            const matByName = Object.fromEntries(materias.map(m => [m.nombre, m.id_materia]));

            const relaciones = [
                { id_profesor: profByEmail['profesor.prueba@profy.com'], id_materia: matByName['Análisis Matemático I'] },
                { id_profesor: profByEmail['profesor.prueba@profy.com'], id_materia: matByName['Física General'] },
                { id_profesor: profByEmail['laura.fernandez@profy.com'], id_materia: matByName['Programación I'] },
                { id_profesor: profByEmail['laura.fernandez@profy.com'], id_materia: matByName['Base de Datos'] },
                { id_profesor: profByEmail['martin.sosa@profy.com'], id_materia: matByName['Inglés Técnico'] }
            ].filter(r => r.id_profesor && r.id_materia);

            if (relaciones.length > 0) {
                await queryInterface.bulkInsert('profesor_materia', relaciones);
            }
        }

        // 4. Estudiantes iniciales (incluye cuenta de prueba)
        const [estudiantesCount] = await queryInterface.sequelize.query(
            'SELECT COUNT(*) AS total FROM estudiantes;'
        );

        if (Number(estudiantesCount[0].total) === 0) {
            const passwordEstudiante = await bcrypt.hash('Estudiante123!', 10);

            await queryInterface.bulkInsert('estudiantes', [
                {
                    nombre: 'Lucía',
                    apellido: 'Gómez',
                    email: 'estudiante.prueba@profy.com',
                    password: passwordEstudiante,
                    foto_url: null,
                    verificado: true,
                    token_verificacion: null
                },
                {
                    nombre: 'Julián',
                    apellido: 'Pereyra',
                    email: 'julian.pereyra@profy.com',
                    password: passwordEstudiante,
                    foto_url: null,
                    verificado: true,
                    token_verificacion: null
                }
            ]);
        }
    },

    async down(queryInterface) {
        await queryInterface.bulkDelete('profesor_materia', null, {});
        await queryInterface.bulkDelete('estudiantes', null, {});
        await queryInterface.bulkDelete('profesores', null, {});
        await queryInterface.bulkDelete('materia', null, {});
    }
};