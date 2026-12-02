'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('estudiantes', 'presentacion', {
            type: Sequelize.TEXT,
            allowNull: true
        });

        await queryInterface.addColumn('estudiantes', 'materias', {
            type: Sequelize.JSONB,
            allowNull: false,
            defaultValue: []
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('estudiantes', 'materias');
        await queryInterface.removeColumn('estudiantes', 'presentacion');
    }
};