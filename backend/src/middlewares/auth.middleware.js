const jwt = require('jsonwebtoken');

const verificarToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                mensaje: 'Acceso denegado: No se proporcionó un token válido'
            });
        }

        const token = authHeader.split(' ')[1];

        const decodificado = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = decodificado;

        next();
    } catch (error) {
        return res.status(401).json({
            mensaje: 'Token inválido o expirado. Por favor, inicie sesión nuevamente.'
        });
    }
};

// Comprueba que el usuario autenticado sea administrador
const verificarAdministrador = (req, res, next) => {
    if (!req.usuario || req.usuario.tipo !== 'administrador') {
        return res.status(403).json({
            mensaje: 'Acceso denegado: solo el administrador puede realizar esta acción'
        });
    }

    next();
};

//Un estudiante modifique su propia cuenta.
//Un administrador modifique cualquier cuenta.
//Un estudiante no pueda modificar la cuenta de otra persona.
//Un profesor no pueda modificar perfiles de estudiantes.
const verificarEstudiantePropioAdministrador = (req, res, next) => {
    const esAdministrador =
        req.usuario?.tipo === 'administrador';

    const esPropioEstudiante =
        req.usuario?.tipo === 'estudiante' &&
        Number(req.usuario.id) === Number(req.params.id);

    if (!esAdministrador && !esPropioEstudiante) {
        return res.status(403).json({
            mensaje: 'No tenés permisos para modificar este perfil'
        });
    }

    next();
};

const verificarProfesorPropioAdministrador = (req, res, next) => {
    const esAdministrador =
        req.usuario?.tipo === 'administrador';

    const esPropioProfesor =
        req.usuario?.tipo === 'profesor' &&
        Number(req.usuario.id) === Number(req.params.id);

    if (!esAdministrador && !esPropioProfesor) {
        return res.status(403).json({
            mensaje: 'No tenés permisos para modificar este perfil'
        });
    }

    next();
};

module.exports = {
    verificarToken,
    verificarAdministrador,
    verificarEstudiantePropioAdministrador,
    verificarProfesorPropioAdministrador
};