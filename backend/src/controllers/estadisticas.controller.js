const { Estudiante, Profesor, Materia } = require('../models');

const obtenerEstadisticas = async (req, res) => {
    try {
        const [totalEstudiantes, profesores, materias] = await Promise.all([
            Estudiante.count(),
            Profesor.findAll({
                attributes: ['id_profesor', 'modalidad', 'precio_hora']
            }),
            Materia.findAll({
                attributes: ['id_materia', 'nombre'],
                include: [
                    {
                        model: Profesor,
                        attributes: ['id_profesor'],
                        through: { attributes: [] }
                    }
                ]
            })
        ]);

        const totalProfesores = profesores.length;
        const totalMaterias = materias.length;

        let sumaPrecios = 0;
        const modalidades = {
            Virtual: 0,
            Presencial: 0,
            Mixta: 0
        };

        for (const prof of profesores) {
            sumaPrecios += Number(prof.precio_hora || 0);

            const modalidadNormalizada =
                prof.modalidad === 'Híbrida' ? 'Mixta' : prof.modalidad;

            if (modalidadNormalizada && modalidades[modalidadNormalizada] !== undefined) {
                modalidades[modalidadNormalizada] += 1;
            }
        }

        const precioPromedio =
            totalProfesores > 0 ? Math.round(sumaPrecios / totalProfesores) : 0;

        const profesoresPorMateria = {};
        for (const mat of materias) {
            const asociados = mat.Profesors || mat.Profesor || mat.profesores || [];
            profesoresPorMateria[mat.nombre] = asociados.length;
        }

        return res.status(200).json({
            totalProfesores,
            totalMaterias,
            totalEstudiantes,
            precioPromedio,
            modalidades,
            profesoresPorMateria
        });
    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        return res.status(500).json({
            mensaje: 'Error interno al calcular las estadísticas del sistema'
        });
    }
};

module.exports = {
    obtenerEstadisticas
};