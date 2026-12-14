'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.addColumn('profesores', 'formacion', {
            type: Sequelize.JSONB,
            allowNull: true
        });
        await queryInterface.addColumn('profesores', 'tiene_experiencia', {
            type: Sequelize.BOOLEAN,
            allowNull: true
        });
        await queryInterface.addColumn('profesores', 'detalle_experiencia', {
            type: Sequelize.TEXT,
            allowNull: true
        });
    },

    async down(queryInterface) {
        await queryInterface.removeColumn('profesores', 'detalle_experiencia');
        await queryInterface.removeColumn('profesores', 'tiene_experiencia');
        await queryInterface.removeColumn('profesores', 'formacion');
    }
};