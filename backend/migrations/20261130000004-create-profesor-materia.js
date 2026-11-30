'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('profesor_materia', {
            id_profesor: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                allowNull: false,
                references: {
                    model: 'profesores',
                    key: 'id_profesor'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            },
            id_materia: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                allowNull: false,
                references: {
                    model: 'materia',
                    key: 'id_materia'
                },
                onUpdate: 'CASCADE',
                onDelete: 'CASCADE'
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('profesor_materia');
    }
};