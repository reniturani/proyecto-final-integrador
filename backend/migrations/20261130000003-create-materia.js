'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('materia', {
            id_materia: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            nombre: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            descripcion: {
                type: Sequelize.TEXT,
                allowNull: true
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('materia');
    }
};