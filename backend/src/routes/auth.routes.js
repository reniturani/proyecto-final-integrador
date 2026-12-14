
const express = require('express');
const router = express.Router();

const { login, verificarCuenta } = require('../controllers/auth.controller');

router.post('/login', login);
router.post('/verify-email', verificarCuenta);

module.exports = router;
