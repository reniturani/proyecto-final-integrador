import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const backendEnvPath = path.resolve(__dirname, '../backend/.env')

if (fs.existsSync(backendEnvPath)) {
    const contenido = fs.readFileSync(backendEnvPath, 'utf-8')
    for (const linea of contenido.split('\n')) {
        const limpia = linea.trim()
        if (!limpia || limpia.startsWith('#')) continue
        const indiceIgual = limpia.indexOf('=')
        if (indiceIgual > 0) {
        const clave = limpia.slice(0, indiceIgual).trim()
        const valor = limpia.slice(indiceIgual + 1).trim().replace(/^['"]|['"]$/g, '')
        if (!process.env[clave]) {
            process.env[clave] = valor
        }
        }
    }
    }

    export default defineConfig({
    testDir: './src/tests/e2e',
    timeout: 60000,
    fullyParallel: false,
    workers: 1,
    use: {
        baseURL: 'http://localhost:5173',
        headless: true,
        acceptDownloads: true,
    },
    webServer: [
        {
        command: 'npm start',
        cwd: '../backend',
        url: 'http://localhost:3000',
        reuseExistingServer: true,
        timeout: 30000,
        },
        {
        command: 'npm run dev',
        cwd: '.',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
        timeout: 30000,
        },
    ],
})