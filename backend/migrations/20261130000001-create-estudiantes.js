'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('estudiantes', {
            id_estudiante: {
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
        await queryInterface.dropTable('estudiantes');
    }
};