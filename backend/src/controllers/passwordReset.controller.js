
const crypto = require('crypto')
const bcrypt = require('bcrypt')

const { Estudiante, Profesor, PasswordReset } = require('../models')
const { enviarCorreoRecuperacion } = require('../services/email.service')

// Solicitar recuperación de contraseña

// Solicitar recuperación de contraseña
const solicitarRecuperacion = async (req, res) => {
    const mensajeGenerico =
        'Si el correo está asociado a una cuenta, recibirás instrucciones para restablecer tu contraseña.'

    try {
        // Normalizar el correo
        const emailNormalizado = req.body.email?.trim().toLowerCase()

        if (!emailNormalizado) {
            return res.status(400).json({
                mensaje: 'El email es obligatorio'
            })
        }

        // Buscar primero al estudiante y después al profesor
        let usuario = await Estudiante.findOne({
            where: { email: emailNormalizado }
        })

        let tipoUsuario = 'estudiante'

        if (!usuario) {
            usuario = await Profesor.findOne({
                where: { email: emailNormalizado }
            })

            tipoUsuario = 'profesor'
        }

        // No revelar si el correo existe
        if (!usuario) {
            return res.status(200).json({
                mensaje: mensajeGenerico
            })
        }

        const usuarioId = tipoUsuario === 'estudiante'
            ? usuario.id_estudiante
            : usuario.id_profesor

        // Eliminar solicitudes anteriores del mismo usuario
        await PasswordReset.destroy({
            where: {
                usuario_id: usuarioId,
                tipo_usuario: tipoUsuario
            }
        })

        // Generar token seguro
        const token = crypto.randomBytes(32).toString('hex')

        const tokenHash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex')

        // El token vence en 15 minutos
        const expiracion = new Date(Date.now() + 15 * 60 * 1000)

        await PasswordReset.create({
            usuario_id: usuarioId,
            tipo_usuario: tipoUsuario,
            token_hash: tokenHash,
            expiracion
        })

        // Intentar enviar el correo mediante Brevo
        try {
            await enviarCorreoRecuperacion({
                email: usuario.email,
                nombre: usuario.nombre,
                token
            })
        } catch (errorCorreo) {
            console.error('Error al enviar correo de recuperación:', errorCorreo)

            // Invalidar el token si no se pudo enviar el correo
            try {
                await PasswordReset.destroy({
                    where: { token_hash: tokenHash }
                })
            } catch (errorLimpieza) {
                console.error('Error al eliminar token de recuperación:', errorLimpieza)
            }
        }

        return res.status(200).json({
            mensaje: mensajeGenerico
        })

    } catch (error) {
        console.error('Error al solicitar recuperación:', error)

        return res.status(500).json({
            mensaje: 'No se pudo procesar la solicitud. Intentá nuevamente más tarde.'
        })
    }
}


// Restablecer contraseña
const restablecerPassword = async (req, res) => {
    try {
        const { token, nuevaPassword } = req.body

        if (!token || !nuevaPassword) {
            return res.status(400).json({
                mensaje: 'El token y la nueva contraseña son obligatorios'
            })
        }

        if (nuevaPassword.length < 8) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener al menos 8 caracteres'
            })
        }

        // Calcular el hash del token recibido
        const tokenHash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex')

        const solicitud = await PasswordReset.findOne({
            where: { token_hash: tokenHash }
        })

        if (!solicitud) {
            return res.status(400).json({
                mensaje: 'El token no es válido'
            })
        }

        if (new Date(solicitud.expiracion) < new Date()) {
            await solicitud.destroy()

            return res.status(400).json({
                mensaje: 'El token ha expirado. Solicitá uno nuevo'
            })
        }

        // Identificar el modelo correspondiente
        const modelo = solicitud.tipo_usuario === 'estudiante'
            ? Estudiante
            : solicitud.tipo_usuario === 'profesor'
                ? Profesor
                : null

        if (!modelo) {
            return res.status(400).json({
                mensaje: 'Tipo de usuario inválido'
            })
        }

        const campoId = solicitud.tipo_usuario === 'estudiante'
            ? 'id_estudiante'
            : 'id_profesor'

        const usuario = await modelo.findByPk(solicitud.usuario_id)

        if (!usuario) {
            await solicitud.destroy()

            return res.status(404).json({
                mensaje: 'No se encontró el usuario'
            })
        }

        // Encriptar la nueva contraseña
        const passwordHash = await bcrypt.hash(nuevaPassword, 10)

        usuario.password = passwordHash
        await usuario.save()

        // El token se elimina para impedir que vuelva a utilizarse
        await solicitud.destroy()

        return res.status(200).json({
            mensaje: 'Contraseña actualizada correctamente'
        })

    } catch (error) {
        console.error('Error al restablecer contraseña:', error)

        return res.status(500).json({
            mensaje: 'Error interno del servidor'
        })
    }
}

module.exports = {
    solicitarRecuperacion,
    restablecerPassword
}
