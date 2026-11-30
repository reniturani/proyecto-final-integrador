require('dotenv').config();

const dbConfig = {
    url: process.env.DATABASE_URL,
    dialect: 'postgres',
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: false
        }
    }
};

module.exports = {
    development: dbConfig,
    production: dbConfig
};