const express = require('express');
const cors = require('cors');
require('dotenv').config();

const sequelize = require('./config/database');

require('./models');
const profesorRoutes = require('./routes/profesor.routes');
const materiaRoutes = require('./routes/materias.routes');
const profesorMateriaRoutes = require('./routes/profesorMateria.routes');
const estudianteRoutes = require('./routes/estudiante.routes');
const authRoutes = require('./routes/auth.routes'); 
const passwordResetRoutes = require('./routes/passwordReset.routes');
const estadisticasRoutes = require('./routes/estadisticas.routes');

const app = express();
app.use(express.json());
app.use(cors());

app.use('/api/profesores', profesorRoutes);
app.use('/api/materias', materiaRoutes);
app.use('/api', profesorMateriaRoutes);
app.use('/api/estudiantes', estudianteRoutes);
app.use('/api/auth', authRoutes); 
app.use('/api/auth', passwordResetRoutes);
app.use('/api/estadisticas', estadisticasRoutes);

app.get('/', (req, res) => {
    res.send('Backend funcionando');
});

if (require.main === module) {
    sequelize.authenticate()
        .then(() => {
            console.log('Base de datos conectada correctamente');

            const PORT = process.env.PORT || 3000;

            app.listen(PORT, () => {
                console.log(`Servidor corriendo en http://localhost:${PORT}`);
            });
        })
        .catch((error) => {
            console.error('Error al conectar con la base de datos:', error);
        });
}

module.exports = app;