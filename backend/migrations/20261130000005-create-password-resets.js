'use strict';

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('password_resets', {
            id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                autoIncrement: true,
                allowNull: false
            },
            usuario_id: {
                type: Sequelize.INTEGER,
                allowNull: false
            },
            tipo_usuario: {
                type: Sequelize.STRING,
                allowNull: false
            },
            token_hash: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true
            },
            expiracion: {
                type: Sequelize.DATE,
                allowNull: false
            }
        });
    },

    async down(queryInterface) {
        await queryInterface.dropTable('password_resets');
    }
};