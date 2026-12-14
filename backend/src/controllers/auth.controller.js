const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const Estudiante = require('../models/estudiantes');
const Profesor = require('../models/profesores');

const verificarRecaptcha = async (recaptchaToken) => {
    const secretKey = process.env.RECAPTCHA_SECRET_KEY

    if (!secretKey) {
        throw new Error('RECAPTCHA_SECRET_KEY no está configurada')
    }

    if (!recaptchaToken) {
        return false
    }

    const parametros = new URLSearchParams({
        secret: secretKey,
        response: recaptchaToken
    })

    const response = await fetch(
        'https://www.google.com/recaptcha/api/siteverify',
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            body: parametros
        }
    )

    if (!response.ok) {
        throw new Error('No se pudo verificar reCAPTCHA con Google')
    }

    const resultado = await response.json()

    return resultado.success === true
}

const login = async (req, res) => {
    try {
        const { email, password, tipo, recaptchaToken } = req.body;

        if (!email || !password || !tipo) {
            return res.status(400).json({
                mensaje: 'Email, contraseña y tipo son obligatorios'
            });
        }
        if (!recaptchaToken) {
    return res.status(400).json({
        mensaje: 'Debés completar la verificación reCAPTCHA'
    });
}

        const captchaValido = await verificarRecaptcha(recaptchaToken);

        if (!captchaValido) {
            return res.status(401).json({
                mensaje: 'La verificación reCAPTCHA no es válida'
            });
        }

        // Login del administrador
        if (tipo === 'administrador') {
            const emailValido = email === process.env.ADMIN_EMAIL;
            const passwordValida = password === process.env.ADMIN_PASSWORD;

            if (!emailValido || !passwordValida) {
                return res.status(401).json({
                    mensaje: 'Credenciales incorrectas'
                });
            }

            const token = jwt.sign(
                { id: 'admin', tipo: 'administrador' },
                process.env.JWT_SECRET,
                { expiresIn: '1h' }
            );

            return res.status(200).json({
                mensaje: 'Login exitoso',
                token
            });
        }

        // Login de estudiantes y profesores
        let modelo;

        if (tipo === 'estudiante') {
            modelo = Estudiante;
        } else if (tipo === 'profesor') {
            modelo = Profesor;
        } else {
            return res.status(400).json({
                mensaje: 'Tipo de usuario inválido'
            });
        }

        const usuario = await modelo.findOne({
            where: { email }
        });

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        const passwordValida = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Credenciales incorrectas'
            });
        }

        if (usuario.verificado === false && usuario.token_verificacion) {
            return res.status(403).json({
                mensaje: 'Debés verificar tu correo electrónico antes de iniciar sesión'
            });
        }

        const id = tipo === 'estudiante'
            ? usuario.id_estudiante
            : usuario.id_profesor;

        const token = jwt.sign(
            { id, tipo },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        return res.status(200).json({
            mensaje: 'Login exitoso',
            token
        });
    } catch (error) {
        console.error('Error al iniciar sesión:', error);

        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        });
    }
};

const verificarCuenta = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                mensaje: 'El token de verificación es obligatorio'
            });
        }

        let usuario = await Profesor.findOne({
            where: { token_verificacion: token }
        });

        if (!usuario) {
            usuario = await Estudiante.findOne({
                where: { token_verificacion: token }
            });
        }

        if (!usuario) {
            return res.status(400).json({
                mensaje: 'El enlace de verificación no es válido o ya fue utilizado'
            });
        }

        usuario.verificado = true;
        usuario.token_verificacion = null;
        await usuario.save();

        return res.status(200).json({
            mensaje: '¡Cuenta verificada con éxito! Ya podés iniciar sesión.'
        });
    } catch (error) {
        console.error('Error al verificar cuenta:', error);
        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        });
    }
};

module.exports = { login, verificarCuenta};