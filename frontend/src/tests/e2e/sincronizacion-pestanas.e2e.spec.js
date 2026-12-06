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

test.describe.serial('Sincronización entre pestañas - E2E', () => {
    const timestamp = Date.now()
    const emailEstudiante = `e2e.sincronizacion.${timestamp}@profy.com`
    const passwordEstudiante = 'ClaveSegura123'
    let materiaPrueba = null

    test.beforeAll(async () => {
    // Obtener una materia existente para el registro.
    const resMaterias = await pool.query(
        'SELECT id_materia, nombre FROM materia ORDER BY id_materia ASC LIMIT 1'
    )

    expect(resMaterias.rows.length).toBeGreaterThan(0)

    materiaPrueba = resMaterias.rows[0]
    
})
    

    test.afterAll(async () => {
        await pool.query(
            'DELETE FROM estudiantes WHERE email = $1',
            [emailEstudiante]
        )
        await pool.end()
    })
    test('Sincronización de verificación y sesión entre dos pestañas', async ({ browser }) => {
    const context = await browser.newContext()

    const pestaña1 = await context.newPage()
    const pestaña2 = await context.newPage()

    // Registrar estudiante desde la pestaña 1.
    await pestaña1.goto('/')

    await pestaña1.getByRole('button', {
        name: 'Quiero aprender'
    }).click()

    await pestaña1.locator('#nombre').fill('Estudiante')
    await pestaña1.locator('#apellido').fill('Sincronizacion')
    await pestaña1.locator('#email').fill(emailEstudiante)

    await pestaña1.getByLabel(materiaPrueba.nombre, {
        exact: true
    }).check()

    await pestaña1.locator('#presentacion').fill(
        'Estudiante de prueba para sincronización entre pestañas.'
    )

    await pestaña1.locator('#password').fill(passwordEstudiante)
    await pestaña1.locator('#confirmarPassword').fill(passwordEstudiante)

    // Completar reCAPTCHA de prueba.
    const recaptchaFrameRegistro = pestaña1.frameLocator('iframe[title="reCAPTCHA"]')

    await recaptchaFrameRegistro.locator('#recaptcha-anchor').click()

    await expect(
        recaptchaFrameRegistro.locator('#recaptcha-anchor')
    ).toHaveAttribute('aria-checked', 'true', { timeout: 10000 })

    await pestaña1.getByRole('button', {
    name: 'Crear cuenta'
    }).click()

    await expect(pestaña1.getByText(/Estudiante registrado con éxito/)).toBeVisible()

    // Obtener token de verificación desde la base de datos.
    const resDb = await pool.query(
        `SELECT verificado, token_verificacion
        FROM estudiantes
        WHERE email = $1`,
        [emailEstudiante]
    )

    expect(resDb.rows.length).toBe(1)
    expect(resDb.rows[0].verificado).toBe(false)

    const tokenVerificacion = resDb.rows[0].token_verificacion

    expect(tokenVerificacion).toBeTruthy()

    // Abrir el Login en la pestaña 1.
    await pestaña1.getByRole('button', {
        name: 'Iniciar sesión'
    }).click()

    await expect(
        pestaña1.getByRole('heading', { name: /iniciar sesión/i })
    ).toBeVisible()

    // Verificar la cuenta desde la pestaña 2.
    await pestaña2.goto(`/?verifyToken=${tokenVerificacion}`)

    // Comprobar que la pestaña 2 recibió la confirmación.
    await expect(
        pestaña2.getByText(
            '¡Cuenta verificada con éxito! Ya podés iniciar sesión.'
        )
    ).toBeVisible()

    // Comprobar que la pestaña 1 recibió el aviso sin recargar.
    await expect(
        pestaña1.getByText(
            '¡Cuenta verificada con éxito! Ya podés iniciar sesión.'
        )
    ).toBeVisible()

    // Iniciar sesión desde la pestaña 2.
    await pestaña2.locator('select').selectOption('estudiante')

    await pestaña2.locator('input[type="email"]').fill(emailEstudiante)
    await pestaña2.locator('input[type="password"]').fill(passwordEstudiante)

    // Completar reCAPTCHA de prueba.
    const recaptchaFrame = pestaña2.frameLocator('iframe[title="reCAPTCHA"]')

    await recaptchaFrame.locator('#recaptcha-anchor').click()

    await expect(
        recaptchaFrame.locator('#recaptcha-anchor')
    ).toHaveAttribute('aria-checked', 'true', { timeout: 10000 })

    await pestaña2.getByRole('button', {
        name: 'Ingresar',
        exact: true
    }).click()

    // Comprobar que la pestaña 2 inició sesión.
    await expect(
        pestaña2.getByRole('heading', { name: 'Mi perfil' })
    ).toBeVisible()

    // Comprobar que la sesión se sincronizó en la pestaña 1.
    await expect.poll(
        () => pestaña1.evaluate(() => localStorage.getItem('token'))
    ).toBeTruthy()

    // La pestaña 1 debe salir del Login sin recargar.
    await expect(
        pestaña1.locator('input[type="email"]')
    ).not.toBeVisible()

    await context.close()

    })

})