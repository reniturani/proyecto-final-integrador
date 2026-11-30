'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('profesores', {
            id_profesor: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            nombre: {
                type: Sequelize.STRING,
                allowNull: false
            },
            apellido: {
                type: Sequelize.STRING,
                allowNull: false
            },
            email: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            password: {
                type: Sequelize.STRING,
                allowNull: false
            },
            foto_url: {
                type: Sequelize.STRING,
                allowNull: true
            },
            descripcion: {
                type: Sequelize.TEXT,
                allowNull: false
            },
            precio_hora: {
                type: Sequelize.DECIMAL(10, 2),
                allowNull: false
            },
            modalidad: {
                type: Sequelize.STRING,
                allowNull: false
            },
            ubicacion: {
                type: Sequelize.STRING,
                allowNull: true
            },
            verificado: {
                type: Sequelize.BOOLEAN,
                allowNull: false,
                defaultValue: false
            },
            token_verificacion: {
                type: Sequelize.STRING,
                allowNull: true
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('profesores');
    }
};