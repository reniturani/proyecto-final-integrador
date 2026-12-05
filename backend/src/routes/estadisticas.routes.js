const express = require('express');
const router = express.Router();

const { obtenerEstadisticas } = require('../controllers/estadisticas.controller');
const { verificarToken, verificarAdministrador } = require('../middlewares/auth.middleware');

router.get('/', verificarToken, verificarAdministrador, obtenerEstadisticas);

module.exports = router;