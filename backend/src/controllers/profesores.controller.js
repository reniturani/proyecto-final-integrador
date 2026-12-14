const Profesor = require('../models/profesores.js');
const Materia = require('../models/materias.js');
const ProfesorMateria = require('../models/profesorMateria.js');
const bcrypt = require('bcrypt');
const { Op, fn, col, where: sqlWhere } = require('sequelize');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { enviarCorreoVerificacion } = require('../services/email.service');

const normalizarTexto = (texto) =>
    texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

// GET: obtener todos los profesores (con paginacion, busqueda por nombre, filtrado por modalidad y materia, y ordenamiento)
// GET: obtener todos los profesores (con paginacion, busqueda por nombre, filtrado por modalidad y materia, y ordenamiento)
const obtenerProfesores = async (req, res) => {
    try {
        // extraigo los parametros de la url. les di valores por defecto si no vienen
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const sortBy = req.query.sortBy || 'id_profesor'; // ordena por ID por defecto
        const order = req.query.order || 'ASC';
        
        const { modalidad, materia, nombre } = req.query; 

        // calcula cuantos registros saltearse segun la pagina
        const offset = (page - 1) * limit;

        let whereCondition = {};
        
        // validar y aplicar filtro de modalidad (ignorando mayúsculas y tildes)
        if (modalidad !== undefined) {
            if (!modalidad.trim()) {
                return res.status(400).json({ mensaje: 'La modalidad no puede estar vacía' });
            }
            const modalidadNormalizada = normalizarTexto(modalidad.trim());
            const profesorConModalidad = await Profesor.findOne({
                attributes: ['modalidad'],
                where: sqlWhere(
                    fn('TRANSLATE', fn('LOWER', col('modalidad')), 'áéíóúüñ', 'aeiouun'),
                    modalidadNormalizada
                )
            });
            if (!profesorConModalidad) {
                return res.status(404).json({ mensaje: 'La modalidad no existe' });
            }
            whereCondition.modalidad = profesorConModalidad.modalidad;
        }

        // Búsqueda inteligente por nombre y/o apellido (ignorando mayúsculas y tildes)
        if (nombre && nombre.trim()) {
            const termino = normalizarTexto(nombre.trim());
            const coincideSinTildes = (campo, valor) =>
                sqlWhere(
                    fn('TRANSLATE', fn('LOWER', col(campo)), 'áéíóúüñ', 'aeiouun'),
                    { [Op.like]: `%${valor}%` }
                );

            if (termino.includes(' ')) {
                const partes = termino.split(/\s+/);
                whereCondition[Op.and] = [
                    coincideSinTildes('Profesor.nombre', partes[0]),
                    coincideSinTildes('Profesor.apellido', partes[1])
                ];
            } else {
                whereCondition[Op.or] = [
                    coincideSinTildes('Profesor.nombre', termino),
                    coincideSinTildes('Profesor.apellido', termino)
                ];
            }
        }

        // validamos que la materia exista si la enviaron (ignorando mayúsculas y tildes)
        let materiaEncontrada = null;
        if (materia !== undefined) {
            if (!materia.trim()) {
                return res.status(400).json({ mensaje: 'La materia no puede estar vacía' });
            }
            const materiaNormalizada = normalizarTexto(materia.trim());
            materiaEncontrada = await Materia.findOne({
                where: sqlWhere(
                    fn('TRANSLATE', fn('LOWER', col('nombre')), 'áéíóúüñ', 'aeiouun'),
                    materiaNormalizada
                )
            });
            if (!materiaEncontrada) {
                return res.status(404).json({ mensaje: 'La materia no existe' });
            }
        }

        const criterioOrden = (sortBy === 'nombre' || sortBy === 'apellido')
            ? [fn('TRANSLATE', fn('LOWER', col(`Profesor.${sortBy}`)), 'áéíóúüñ', 'aeiouun'), order.toUpperCase()]
            : [sortBy, order.toUpperCase()];

        // ejecuta la consulta con findAndCountAll (trae los datos y el total de registros)
        const { count, rows } = await Profesor.findAndCountAll({
            where: whereCondition,
            limit: limit,
            offset: offset,
            order: [criterioOrden], // ordenamiento
            attributes: { exclude: ['password'] },
            distinct: true,
            include: materiaEncontrada ? [
                {
                    model: Materia,
                    where: { nombre: materiaEncontrada.nombre },
                    through: { attributes: [] }
                }
            ] : [
                {
                    model: Materia,
                    through: { attributes: [] }
                }
            ]
        });

        // si no hay resultados
        if (rows.length === 0) {
            return res.status(404).json({
                mensaje: 'No se encontraron profesores para los filtros indicados'
            });
        }

        // respuesta con la estructura paginada
        res.status(200).json({
            totalRegistros: count,
            totalPaginas: Math.ceil(count / limit),
            paginaActual: page,
            profesores: rows
        });

    } catch (error) {
        console.error('Error al obtener profesores:', error);
        res.status(500).json({ mensaje: 'Error interno al cargar la lista' });
    }
};

// GET: obtener un profesor especifico por su ID
const obtenerProfesorPorId = async (req, res) => {
    try {
        const { id } = req.params; 
        
        const profesor = await Profesor.findByPk(id, {
            attributes: { exclude: ['password'] }
        });

        // si mandan un ID que no existe, devolvemos un error 404 not found
        if (!profesor) {
            return res.status(404).json({ mensaje: 'Profesor no encontrado' });
        }

        res.status(200).json(profesor);
    } catch (error) {
        console.error('Error al obtener el profesor:', error);
        res.status(500).json({ mensaje: 'Error interno al buscar el profesor' });
    }
};

// POST: crear un nuevo profesor
const crearProfesor = async (req, res) => {
    try {
        const { nombre, apellido, email, password, descripcion, precio_hora, modalidad, ubicacion, foto_url, materias, formacion, tiene_experiencia, detalle_experiencia } = req.body;

        // validacion basica
        if (!nombre || !apellido || !email || !password || !descripcion || !precio_hora || !modalidad) {
            return res.status(400).json({ mensaje: 'Faltan campos obligatorios' });
        }

        // validacion: el precio no puede ser menor a 0
        if (precio_hora < 0) {
            return res.status(400).json({ mensaje: 'El precio por hora no puede ser negativo' });
        }

        // encriptar la contraseña
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let creadoPorAdmin = false;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            try {
                const decoded = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
                creadoPorAdmin = decoded?.tipo === 'administrador';
            } catch {
                creadoPorAdmin = false;
            }
        }

        const tokenVerificacion = creadoPorAdmin ? null : crypto.randomBytes(32).toString('hex');

        // guardar en la base de datos
        const nuevoProfesor = await Profesor.create({
            nombre,
            apellido,
            email,
            password: hashedPassword,
            descripcion,
            precio_hora,
            modalidad,
            ubicacion,
            foto_url,
            formacion,
            tiene_experiencia,
            detalle_experiencia,
            verificado: creadoPorAdmin,
            token_verificacion: tokenVerificacion
        });

        if (materias && Array.isArray(materias) && materias.length > 0) {
            const vinculaciones = materias.map(id_materia => ({
                id_profesor: nuevoProfesor.id_profesor,
                id_materia: id_materia
            }));
            await ProfesorMateria.bulkCreate(vinculaciones);
        }

        if (!creadoPorAdmin) {
            await enviarCorreoVerificacion({
                email: nuevoProfesor.email,
                nombre: nuevoProfesor.nombre,
                token: tokenVerificacion
            });
        }
        res.status(201).json({ 
            mensaje: 'Profesor registrado con éxito. Revisá tu correo electrónico para verificar tu cuenta.', 
            profesor: { id_profesor: nuevoProfesor.id_profesor, nombre: nuevoProfesor.nombre, email: nuevoProfesor.email } 
        });
    } catch (error) {
        console.error('Error al crear profesor:', error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ mensaje: 'El email ya está registrado' });
        }
        res.status(500).json({ mensaje: 'Error interno al crear el profesor' });
    }
};

// PUT: actualizar un profesor existente
const actualizarProfesor = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, apellido, email, password, descripcion, precio_hora, modalidad, ubicacion, foto_url, materias, formacion, tiene_experiencia, detalle_experiencia } = req.body;
        
        // validacion: si ingresan un precio, que no sea negativo
        if (precio_hora !== undefined && precio_hora < 0) {
            return res.status(400).json({ mensaje: 'El precio por hora no puede ser negativo' });
        }

        const profesor = await Profesor.findByPk(id);
        if (!profesor) {
            return res.status(404).json({ mensaje: 'Profesor no encontrado' });
        }

        // si envian una nueva contraseña, la encriptamos, y si no conservamos la actual
        let hashedPassword = profesor.password;
        if (password) {
            const salt = await bcrypt.genSalt(10);
            hashedPassword = await bcrypt.hash(password, salt);
        }

        // actualizamos los campos (si no mandan un dato nuevo, conservamos el que ya tenía en la BD)
        await profesor.update({
            nombre: nombre || profesor.nombre,
            apellido: apellido || profesor.apellido,
            email: email || profesor.email,
            password: hashedPassword,
            descripcion: descripcion || profesor.descripcion,
            precio_hora: precio_hora || profesor.precio_hora,
            modalidad: modalidad || profesor.modalidad,
            ubicacion: ubicacion || profesor.ubicacion,
            foto_url: foto_url || profesor.foto_url,
            formacion: formacion !== undefined ? formacion : profesor.formacion,
            tiene_experiencia: tiene_experiencia !== undefined ? tiene_experiencia : profesor.tiene_experiencia,
            detalle_experiencia: detalle_experiencia !== undefined ? detalle_experiencia : profesor.detalle_experiencia
        });
        
        if (materias && Array.isArray(materias)) {
            await ProfesorMateria.destroy({ where: { id_profesor: id } });
            if (materias.length > 0) {
                const vinculaciones = materias.map(id_materia => ({
                    id_profesor: id,
                    id_materia: id_materia
                }));
                await ProfesorMateria.bulkCreate(vinculaciones);
            }
        }

        res.status(200).json({ mensaje: 'Profesor actualizado correctamente' });
    } catch (error) {
        console.error('Error al actualizar profesor:', error);
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(409).json({ mensaje: 'El email ya está registrado' });
        }
        res.status(500).json({ mensaje: 'Error interno al actualizar el profesor' });
    }
};

// DELETE: eliminar un profesor
const eliminarProfesor = async (req, res) => {
    try {
        const { id } = req.params;
        const profesor = await Profesor.findByPk(id);

        if (!profesor) {
            return res.status(404).json({ mensaje: 'Profesor no encontrado' });
        }

        await profesor.destroy();
        res.status(200).json({ mensaje: 'Profesor eliminado correctamente' });
    } catch (error) {
        console.error('Error al eliminar profesor:', error);
        res.status(500).json({ mensaje: 'Error interno al eliminar el profesor' });
    }
};

// exportamos las funciones
module.exports = {
    obtenerProfesores,
    obtenerProfesorPorId,
    crearProfesor,
    actualizarProfesor,
    eliminarProfesor
};