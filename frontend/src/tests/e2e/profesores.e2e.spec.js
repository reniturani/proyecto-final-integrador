import { test, expect } from '@playwright/test'
import pg from 'pg'

const { Pool } = pg

const connectionString = process.env.DATABASE_URL
const pool = new Pool({
    connectionString,
    ssl:
        connectionString &&
        (connectionString.includes('localhost') || connectionString.includes('127.0.0.1'))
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

    test.describe.serial('Entidad Profesores - Tests End-to-End (E2E)', () => {
    const timestamp = Date.now()
    const emailProfesor = `e2e.profe.${timestamp}@profy.com`
    const emailAdminAlta = `e2e.admin.profe.${timestamp}@profy.com`
    const passwordProfesor = 'ClaveSegura123'

    let materiasPrueba = []
    const idsMateriasCreadas = []

    test.beforeAll(async () => {
        const resMaterias = await pool.query(
        'SELECT id_materia, nombre FROM materia ORDER BY id_materia ASC LIMIT 2'
        )
        materiasPrueba = resMaterias.rows

        while (materiasPrueba.length < 2) {
        const idx = materiasPrueba.length + 1
        const insert = await pool.query(
            'INSERT INTO materia (nombre, descripcion) VALUES ($1, $2) RETURNING id_materia, nombre',
            [`Materia E2E ${timestamp}-${idx}`, 'Materia temporal para test E2E']
        )
        materiasPrueba.push(insert.rows[0])
        idsMateriasCreadas.push(insert.rows[0].id_materia)
        }
    })

    test.afterAll(async () => {
        const emails = [emailProfesor, emailAdminAlta]
        const resProfes = await pool.query(
        'SELECT id_profesor FROM profesores WHERE email = ANY($1)',
        [emails]
        )
        const idsProfes = resProfes.rows.map((r) => r.id_profesor)

        if (idsProfes.length > 0) {
        await pool.query('DELETE FROM profesor_materia WHERE id_profesor = ANY($1)', [idsProfes])
        await pool.query('DELETE FROM profesores WHERE id_profesor = ANY($1)', [idsProfes])
        }

        if (idsMateriasCreadas.length > 0) {
        await pool.query('DELETE FROM profesor_materia WHERE id_materia = ANY($1)', [
            idsMateriasCreadas,
        ])
        await pool.query('DELETE FROM materia WHERE id_materia = ANY($1)', [idsMateriasCreadas])
        }

        await pool.end()
    })

    test('1. Onboarding y gestión de perfil de Profesor: registro, bloqueo sin verificar, activación por URL, edición y persistencia tras F5', async ({
        page,
    }) => {
        const [materia1, materia2] = materiasPrueba

        await page.goto('/')
        await page.getByRole('button', { name: 'Quiero enseñar' }).click()

        await expect(page.getByRole('heading', { name: 'Crear cuenta de profesor' })).toBeVisible()

        await page.locator('#nombre').fill('Marcos')
        await page.locator('#apellido').fill('Valdez')
        await page.locator('#email').fill(emailProfesor)
        await page.getByLabel(materia1.nombre, { exact: true }).check()
        await page.locator('#modalidad').selectOption('Virtual')
        await page.locator('#precio_hora').fill('6500')
        await page
        .locator('#presentacion')
        .fill('Profesor universitario especializado en matemática y programación práctica.')
        await page.getByLabel('No tengo experiencia').check()
        await page.locator('#password').fill(passwordProfesor)
        await page.locator('#confirmarPassword').fill(passwordProfesor)

        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Crear cuenta' }).click()

        await expect(
        page.getByText('¡Tu cuenta de profesor fue creada correctamente! Ya podés iniciar sesión.')
        ).toBeVisible()

        const resDb = await pool.query(
        'SELECT verificado, token_verificacion FROM profesores WHERE email = $1',
        [emailProfesor]
        )
        expect(resDb.rows.length).toBe(1)
        expect(resDb.rows[0].verificado).toBe(false)
        const tokenVerificacion = resDb.rows[0].token_verificacion
        expect(tokenVerificacion).toBeTruthy()

        await page.getByRole('button', { name: 'Iniciar sesión' }).click()
        await page.locator('select').selectOption('profesor')
        await page.locator('input[type="email"]').fill(emailProfesor)
        await page.locator('input[type="password"]').fill(passwordProfesor)
        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Ingresar', exact: true }).click()

        await expect(
        page.getByText('Debés verificar tu correo electrónico antes de iniciar sesión')
        ).toBeVisible()

        await page.goto(`/?verifyToken=${tokenVerificacion}`)

        await expect(
        page.getByText('¡Cuenta verificada con éxito! Ya podés iniciar sesión.')
        ).toBeVisible()

        // Quitar el token de la URL sin recargar la página.
        await page.evaluate(() => window.history.replaceState({}, '', '/'))

        await page.locator('select').selectOption('profesor')
        await page.locator('input[type="email"]').fill(emailProfesor)
        await page.locator('input[type="password"]').fill(passwordProfesor)
        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Ingresar', exact: true }).click()

        await expect(page.getByRole('heading', { name: 'Mi perfil de profesor' })).toBeVisible()

        await page.getByRole('button', { name: 'Editar perfil' }).click()

        await page.getByLabel(materia2.nombre, { exact: true }).check()
        const nuevaPresentacion =
        'Docente con amplia experiencia en clases personalizadas y resolución de ejercicios.'
        await page.locator('#profesor-presentacion').fill(nuevaPresentacion)

        await page.getByLabel('No tengo experiencia').uncheck()
        await page.getByLabel('Sí, tengo experiencia').check()
        const detalleExp = 'Cinco años dictando clases particulares y universitarias.'
        await page.locator('textarea[name="detalleExperiencia"]').fill(detalleExp)

        await page.getByRole('button', { name: 'Guardar cambios' }).click()

        await expect(page.getByText('Profesor actualizado correctamente')).toBeVisible()

        await page.reload()

        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Mi perfil' }).click()

        await expect(page.getByRole('heading', { name: 'Mi perfil de profesor' })).toBeVisible()
        await expect(page.locator('#profesor-presentacion')).toHaveValue(nuevaPresentacion)
        await expect(page.getByText(detalleExp)).toBeVisible()
        await expect(page.getByText(materia1.nombre)).toBeVisible()
        await expect(page.getByText(materia2.nombre)).toBeVisible()
    })

    test('2. Administración de Profesores y reportes: login admin, alta/edición con materias precargadas y descarga de PDF/Excel', async ({
        page,
    }) => {
        const [materia1, materia2] = materiasPrueba
        const adminEmail = process.env.ADMIN_EMAIL
        const adminPassword = process.env.ADMIN_PASSWORD

        expect(adminEmail, 'ADMIN_EMAIL debe estar definido en backend/.env').toBeTruthy()
        expect(adminPassword, 'ADMIN_PASSWORD debe estar definido en backend/.env').toBeTruthy()

        await page.goto('/')
        await page.getByRole('button', { name: 'Ingresar a la plataforma' }).click()

        await page.locator('input[type="email"]').fill(adminEmail)
        await page.locator('input[type="password"]').fill(adminPassword)
        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Ingresar', exact: true }).click()

        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Profesores' }).click()

        await expect(page.getByRole('heading', { name: 'Gestión de Profesores' })).toBeVisible()

        await page.getByRole('button', { name: '+ Nuevo Registro' }).click()

        const modalForm = page.locator('form')
        const textInputs = modalForm.locator('input[type="text"]')
        await textInputs.nth(0).fill('ElenaAdmin')
        await textInputs.nth(1).fill('Soria')
        await modalForm.locator('input[type="email"]').fill(emailAdminAlta)
        await modalForm.locator('input[type="password"]').fill('AdminPass123')
        await modalForm
        .locator('textarea')
        .fill('Profesora creada desde el panel de administración de Profy.')
        await modalForm.locator('select').selectOption('Presencial')
        await modalForm.locator('input[type="number"]').fill('8200')
        await modalForm
        .locator('input[placeholder="Ej: Centro, Bahía Blanca"]')
        .fill('Centro, Bahía Blanca')
        await modalForm.getByLabel(materia1.nombre, { exact: true }).check()

        await modalForm.getByRole('button', { name: 'Confirmar Alta' }).click()
        await expect(modalForm).toBeHidden({ timeout: 10000 }) // <-- LÍNEA NUEVA 1 (entre Confirmar Alta y el buscador)

        await page.getByPlaceholder('Ej: Juan Pérez...').fill('ElenaAdmin')

        const filaProfesor = page.locator('tr', { hasText: 'ElenaAdmin Soria' })
        await expect(filaProfesor).toBeVisible()

        await filaProfesor.getByRole('button', { name: 'Editar' }).click()

        await expect(modalForm.getByLabel(materia1.nombre, { exact: true })).toBeChecked()
        await expect(modalForm.getByLabel(materia2.nombre, { exact: true })).not.toBeChecked()
        await expect(modalForm.locator('input[type="number"]')).toHaveValue('8200')

        await modalForm.getByLabel(materia2.nombre, { exact: true }).check()
        await modalForm.getByRole('button', { name: 'Actualizar Registro' }).click()
        await expect(modalForm).toBeHidden({ timeout: 10000 }) 

        await filaProfesor.getByRole('button', { name: 'Editar' }).click()

        await expect(modalForm.getByLabel(materia1.nombre, { exact: true })).toBeChecked()
        await expect(modalForm.getByLabel(materia2.nombre, { exact: true })).not.toBeChecked()
        await expect(modalForm.locator('input[type="number"]')).toHaveValue('8200')

        await modalForm.getByLabel(materia2.nombre, { exact: true }).check()
        await modalForm.getByRole('button', { name: 'Actualizar Registro' }).click()

        await filaProfesor.getByRole('button', { name: 'Editar' }).click()
        await expect(modalForm.getByLabel(materia1.nombre, { exact: true })).toBeChecked()
        await expect(modalForm.getByLabel(materia2.nombre, { exact: true })).toBeChecked()
        await modalForm.getByRole('button', { name: 'Descartar Cambios' }).click()

        const [descargaPdf] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Descargar PDF' }).click(),
        ])
        expect(descargaPdf.suggestedFilename()).toMatch(/^Profy_Profesores_.*\.pdf$/)

        const [descargaExcel] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Descargar Excel' }).click(),
        ])
        expect(descargaExcel.suggestedFilename()).toMatch(/^Profy_Profesores_.*\.xlsx$/)
    })
})