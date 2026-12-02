const express = require('express');
const router = express.Router();

const {
    obtenerEstudiantes,
    obtenerEstudiantePorId,
    crearEstudiante,
    actualizarEstudiante,
    eliminarEstudiante
} = require('../controllers/estudiantes.controller');

// importamos el middleware de autenticacion
const { verificarToken, verificarAdministrador, verificarEstudiantePropioAdministrador } = require('../middlewares/auth.middleware');

// GET: obtener todos los estudiantes (protegido)
router.get(
    '/',
    verificarToken,
    verificarAdministrador,
    obtenerEstudiantes
);

// GET: obtener un estudiante especifico por su ID (protegido)
router.get(
    '/:id',
    verificarToken,
    verificarEstudiantePropioAdministrador,
    obtenerEstudiantePorId
);

// POST: crear un estudiante (publico - registro)
router.post('/', crearEstudiante);

// PUT: actualizar un estudiante existente (protegido)
router.put('/:id', verificarToken, verificarEstudiantePropioAdministrador, actualizarEstudiante);

// DELETE: eliminar un estudiante (protegido)
router.delete('/:id', verificarToken, verificarAdministrador, eliminarEstudiante);

module.exports = router;