import { test, expect } from '@playwright/test'
import pg from 'pg'

const { Pool } = pg

const connectionString = process.env.DATABASE_URL

const pool = new Pool({
    connectionString,
    ssl:
        connectionString &&
        (connectionString.includes('localhost') ||
            connectionString.includes('127.0.0.1'))
            ? false
            : { rejectUnauthorized: false },
})

async function completarRecaptcha(page) {
    const captchaFrame = page.frameLocator('iframe[src*="recaptcha/api2/anchor"]')
    const checkbox = captchaFrame.locator('#recaptcha-anchor')
    await expect(checkbox).toBeVisible({ timeout: 10000 })
    await checkbox.click()
    await expect(checkbox).toHaveAttribute('aria-checked', 'true', { timeout: 10000 })
}

const obtenerUltimoCorreo = async (request) => {
    const response = await request.get('http://127.0.0.1:3001/last-email')
    return response.json()
}

const obtenerTokenRecuperacion = (correo) => {
    const coincidencia = correo.htmlContent.match(/resetToken=([^"&\s]+)/)

    if (!coincidencia) {
        throw new Error('No se encontró el token de recuperación en el correo')
    }

    return coincidencia[1]
}

test.describe.serial('Recuperación de contraseña - E2E', () => {
    const timestamp = Date.now()
    const emailPrueba = `e2e.recupero.${timestamp}@profy.com`
    const passwordInicial = 'ClaveSegura123'
    let materiaPrueba = null
    let idMateriaCreada = null

    test.beforeAll(async () => {
        const resMaterias = await pool.query(
            'SELECT id_materia, nombre FROM materia ORDER BY id_materia ASC LIMIT 1'
        )

        if (resMaterias.rows.length > 0) {
            materiaPrueba = resMaterias.rows[0]
        } else {
            const insert = await pool.query(
                `INSERT INTO materia (nombre, descripcion)
                 VALUES ($1, $2)
                 RETURNING id_materia, nombre`,
                [`Materia E2E Recupero ${timestamp}`, 'Materia temporal para test E2E']
            )
            materiaPrueba = insert.rows[0]
            idMateriaCreada = insert.rows[0].id_materia
        }
    })

    test.afterAll(async () => {
        await pool.query(
            'DELETE FROM estudiantes WHERE email = $1',
            [emailPrueba]
        )

        if (idMateriaCreada) {
            await pool.query(
                'DELETE FROM materia WHERE id_materia = $1',
                [idMateriaCreada]
            )
        }

        await pool.end()
    })

    test('1. Solicitar recuperación de contraseña', async ({ page, request }) => {
        // 1. Registrar estudiante temporal
        await page.goto('/')

        await page.getByRole('button', { name: 'Quiero aprender' }).click()

        await expect(
            page.getByRole('heading', { name: 'Crear cuenta de estudiante' })
        ).toBeVisible()

        await page.locator('#nombre').fill('Laura')
        await page.locator('#apellido').fill('Gómez')
        await page.locator('#email').fill(emailPrueba)

        await page.getByLabel(materiaPrueba.nombre, { exact: true }).check()

        await page.locator('#presentacion').fill(
            'Estudiante temporal para prueba automatizada de recuperación de contraseña.'
        )

        await page.locator('#password').fill(passwordInicial)
        await page.locator('#confirmarPassword').fill(passwordInicial)

        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Crear cuenta' }).click()

        await expect(
            page.getByRole('status')
        ).toContainText('Ya podés iniciar sesión.')

        // 2. Activar la cuenta con el token de verificación en la base
        const resDb = await pool.query(
            `SELECT verificado, token_verificacion
             FROM estudiantes
             WHERE email = $1`,
            [emailPrueba]
        )

        expect(resDb.rows.length).toBe(1)
        const tokenVerificacion = resDb.rows[0].token_verificacion
        expect(tokenVerificacion).toBeTruthy()

        await page.goto(`/?verifyToken=${tokenVerificacion}`)

        await expect(
            page.getByText('¡Cuenta verificada con éxito! Ya podés iniciar sesión.')
        ).toBeVisible()

        // 3. Limpiar cualquier correo anterior e ir a recuperar contraseña
        await request.delete('http://127.0.0.1:3001/last-email')

        await page.goto('/')

        await page.getByRole('button', {
            name: 'Ingresar a la plataforma'
        }).click()

        await page.getByText('¿Olvidaste tu contraseña?').click()

        await expect(
            page.getByRole('heading', { name: /recuperar contraseña/i })
        ).toBeVisible()

        // 4. Solicitar recuperación con el email verificado
        await page.locator('#email-recuperacion').fill(emailPrueba)

        await page.getByRole('button', {
            name: 'Recuperar contraseña'
        }).click()

        await expect(
            page.getByText(/si el correo está asociado a una cuenta/i)
        ).toBeVisible()

        // 5. Esperar y leer el correo enviado por el backend
        let correo = null
        await expect.poll(async () => {
            correo = await obtenerUltimoCorreo(request)
            return correo
        }, { timeout: 10000 }).not.toBeNull()

        expect(correo.subject).toContain('Recuperación de contraseña')

        const token = obtenerTokenRecuperacion(correo)
        expect(token).toBeTruthy()

        await expect(
            page.getByRole('button', {
                name: 'Ya tengo mi código, continuar'
            })
        ).toBeVisible()

        // 6. Restablecer la contraseña
        await page.goto(`/?resetToken=${token}`)

        await expect(
            page.getByLabel(/nueva contraseña/i)
        ).toBeVisible()

        const nuevaPassword = 'ProfyE2E_2026!'

        await page.locator('#nueva-password').fill(nuevaPassword)
        await page.locator('#confirmar-password').fill(nuevaPassword)

        await page.getByRole('button', {
            name: 'Cambiar contraseña'
        }).click()

        await expect(
            page.getByText('Contraseña actualizada correctamente')
        ).toBeVisible()

        await expect(
            page.getByRole('heading', { name: /iniciar sesión/i })
        ).toBeVisible()

        // 7. Iniciar sesión con la nueva contraseña
        await page.locator('select').selectOption('estudiante')
        await page.locator('input[type="email"]').fill(emailPrueba)
        await page.locator('input.password-input').fill(nuevaPassword)

        await completarRecaptcha(page)

        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true
        }).click()

        await expect.poll(
            () => page.evaluate(() => localStorage.getItem('token'))
        ).toBeTruthy()

        // 8. Limpiar buzón al finalizar
        await request.delete('http://127.0.0.1:3001/last-email')
    })
})