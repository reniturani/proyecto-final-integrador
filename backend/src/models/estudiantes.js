const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Estudiante = sequelize.define('Estudiante', {
    id_estudiante: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },

    nombre: {
        type: DataTypes.STRING,
        allowNull: false //obligatorio
    },

    apellido: {
        type: DataTypes.STRING,
        allowNull: false
    },

    email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true //unico
    },

    password: {
        type: DataTypes.STRING,
        allowNull: false
    },

    foto_url: {
        type: DataTypes.STRING,
        allowNull: true // opcional
    },
    presentacion: {
        type: DataTypes.TEXT,
        allowNull: true
    },

    materias: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: []
    },

    verificado: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
    },

    token_verificacion: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'estudiantes', // Nombre de la tabla en la base de datos
    timestamps: false // Desactiva los campos de creación y actualización
});

module.exports = Estudiante;