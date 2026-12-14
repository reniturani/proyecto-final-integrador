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

test.describe.serial('Entidad Estudiantes - Tests End-to-End (E2E)', () => {
    const timestamp = Date.now()

    const emailEstudiante = `e2e.estudiante.${timestamp}@profy.com`
    const emailAdminAlta = `e2e.admin.estudiante.${timestamp}@profy.com`
    const passwordEstudiante = 'ClaveSegura123'

    let materiasPrueba = []
    const idsMateriasCreadas = []
    let idProfesorPrueba = null

    test.beforeAll(async () => {
        // Obtener dos materias existentes.
        const resMaterias = await pool.query(
            'SELECT id_materia, nombre FROM materia ORDER BY id_materia ASC LIMIT 2'
        )

        materiasPrueba = resMaterias.rows

        // Crear materias temporales si no hay suficientes.
        while (materiasPrueba.length < 2) {
            const idx = materiasPrueba.length + 1

            const insert = await pool.query(
                `INSERT INTO materia (nombre, descripcion)
                 VALUES ($1, $2)
                 RETURNING id_materia, nombre`,
                [
                    `Materia E2E Estudiantes ${timestamp}-${idx}`,
                    'Materia temporal para test E2E',
                ]
            )

            materiasPrueba.push(insert.rows[0])
            idsMateriasCreadas.push(insert.rows[0].id_materia)
        }

        const materia = materiasPrueba[0]

        // Crear un profesor verificado para probar los filtros de Aprender.
        const insertProfesor = await pool.query(
            `INSERT INTO profesores (
                nombre,
                apellido,
                email,
                password,
                descripcion,
                precio_hora,
                modalidad,
                verificado
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            RETURNING id_profesor`,
            [
                'ProfesorE2E',
                'Prueba',
                `e2e.profesor.${timestamp}@profy.com`,
                'password-no-utilizada',
                'Profesor creado para pruebas automatizadas de búsqueda.',
                6500,
                'Virtual',
                true,
            ]
        )

        idProfesorPrueba = insertProfesor.rows[0].id_profesor

        await pool.query(
            `INSERT INTO profesor_materia (id_profesor, id_materia)
             VALUES ($1, $2)`,
            [idProfesorPrueba, materia.id_materia]
        )
    })

    test.afterAll(async () => {
        // Eliminar el estudiante registrado desde el onboarding.
        await pool.query(
            'DELETE FROM estudiantes WHERE email = $1',
            [emailEstudiante]
        )

        // Eliminar el estudiante creado desde administración,
        // por si la prueba no llegó a completar la baja.
        await pool.query(
            'DELETE FROM estudiantes WHERE email = $1',
            [emailAdminAlta]
        )

        // Eliminar profesor y relación de prueba.
        if (idProfesorPrueba) {
            await pool.query(
                'DELETE FROM profesor_materia WHERE id_profesor = $1',
                [idProfesorPrueba]
            )

            await pool.query(
                'DELETE FROM profesores WHERE id_profesor = $1',
                [idProfesorPrueba]
            )
        }

        // Eliminar materias temporales.
        if (idsMateriasCreadas.length > 0) {
            await pool.query(
                'DELETE FROM profesor_materia WHERE id_materia = ANY($1)',
                [idsMateriasCreadas]
            )

            await pool.query(
                'DELETE FROM materia WHERE id_materia = ANY($1)',
                [idsMateriasCreadas]
            )
        }

        await pool.end()
    })

    test('1. Onboarding de estudiante: registro, verificación, login, edición del perfil y búsqueda de profesores', async ({
        page,
    }) => {
        const materia = materiasPrueba[0]

        // Registro.
        await page.goto('/')

        await page.getByRole('button', { name: 'Quiero aprender' }).click()

        await expect(
            page.getByRole('heading', {
                name: 'Crear cuenta de estudiante',
            })
        ).toBeVisible()

        await page.locator('#nombre').fill('Laura')
        await page.locator('#apellido').fill('Gómez')
        await page.locator('#email').fill(emailEstudiante)

        await page.getByLabel(materia.nombre, { exact: true }).check()

        await page.locator('#presentacion').fill(
            'Soy estudiante y quiero aprender nuevas habilidades para mejorar mis conocimientos.'
        )

        await page.locator('#password').fill(passwordEstudiante)
        await page.locator('#confirmarPassword').fill(passwordEstudiante)

        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Crear cuenta' }).click()

        await expect(
            page.getByRole('status')
        ).toContainText('Ya podés iniciar sesión.')

        // Obtener el token directamente de la base de datos.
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

        // Intentar iniciar sesión antes de verificar.
        await page.getByRole('button', { name: 'Iniciar sesión' }).click()

        await page.locator('select').selectOption('estudiante')
        await page.locator('input[type="email"]').fill(emailEstudiante)
        await page.locator('input[type="password"]').fill(passwordEstudiante)

        await completarRecaptcha(page)
        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true,
        }).click()

        await expect(
            page.getByText(
                'Debés verificar tu correo electrónico antes de iniciar sesión'
            )
        ).toBeVisible()

        // Verificar la cuenta mediante el token.
        await page.goto(`/?verifyToken=${tokenVerificacion}`)

        await expect(
            page.getByText(
                '¡Cuenta verificada con éxito! Ya podés iniciar sesión.'
            )
        ).toBeVisible()

        // Quitar el token de la URL sin recargar la página.
        await page.evaluate(() => window.history.replaceState({}, '', '/'))

        // Iniciar sesión después de verificar.
        await page.locator('select').selectOption('estudiante')
        await page.locator('input[type="email"]').fill(emailEstudiante)
        await page.locator('input[type="password"]').fill(passwordEstudiante)

        await completarRecaptcha(page)
        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true,
        }).click()

        await expect(
            page.getByRole('heading', { name: 'Mi perfil' })
        ).toBeVisible()

        // Editar presentación y materias.
        await page.getByRole('button', { name: 'Editar perfil' }).click()

        const nuevaPresentacion =
            'Soy estudiante universitaria y me interesa aprender programación y matemática para desarrollar nuevos proyectos.'

        await page.locator('#perfil-presentacion').fill(nuevaPresentacion)

        await page.getByLabel(materia.nombre, { exact: true }).check()

        await page.getByRole('button', {
            name: 'Guardar cambios',
        }).click()

        await expect(page.getByRole('status')).toBeVisible()

        // Comprobar persistencia después de recargar.
        await page.reload()

        // Volver al perfil del estudiante.
        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Mi perfil' }).click()

        await expect(
            page.getByRole('heading', { name: 'Mi perfil' })
        ).toBeVisible()

        await expect(
            page.locator('#perfil-presentacion')
        ).toHaveValue(nuevaPresentacion)

        // Volver al modo edición para comprobar las materias guardadas.
        await page.getByRole('button', { name: 'Editar perfil' }).click()

        await expect(
            page.getByLabel(materia.nombre, { exact: true })
        ).toBeChecked()

        // Navegar a Aprender.
        await page.locator('.navbar-menu-button').click()

        await page.getByRole('link', { name: 'Aprender' }).click()

        // Filtrar profesores por materia y modalidad.
        await page.locator('#materia').selectOption(materia.nombre)
        await page.locator('#modalidad').selectOption('Virtual')

        await page.getByRole('button', {
            name: 'Buscar profesores',
        }).click()

        await expect(
            page.locator('.profesor-tarjeta').filter({
                hasText: 'ProfesorE2E',
            })
        ).toBeVisible()
    })

    test('2. Administración de estudiantes: alta, búsqueda, edición, baja y exportaciones', async ({
        page,
    }) => {
        const adminEmail = process.env.ADMIN_EMAIL
        const adminPassword = process.env.ADMIN_PASSWORD

        expect(
            adminEmail,
            'ADMIN_EMAIL debe estar definido en backend/.env'
        ).toBeTruthy()

        expect(
            adminPassword,
            'ADMIN_PASSWORD debe estar definido en backend/.env'
        ).toBeTruthy()

        // Login administrador.
        await page.goto('/')

        await page.getByRole('button', {
            name: 'Ingresar a la plataforma',
        }).click()

        await page.locator('input[type="email"]').fill(adminEmail)
        await page.locator('input[type="password"]').fill(adminPassword)

        await completarRecaptcha(page)
        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true,
        }).click()

        // Ir a gestión de estudiantes.
        await page.locator('.navbar-menu-button').click()

        await page.getByRole('link', {
            name: 'Estudiantes',
        }).click()

        await expect(
            page.getByRole('heading', { name: 'Gestión de Estudiantes' })
        ).toBeVisible()

        // Alta de estudiante.
        await page.getByRole('button', {
            name: '+ Nuevo estudiante',
        }).click()

        const modalForm = page.locator('form')

        const inputs = modalForm.locator('input')

        await inputs.nth(0).fill('EstudianteE2E')
        await inputs.nth(1).fill('Prueba')
        await inputs.nth(2).fill(emailAdminAlta)
        await inputs.nth(3).fill('ClaveAdmin123')

        await modalForm.getByRole('button', {
            name: 'Crear estudiante',
        }).click()

        // Búsqueda.
        const buscador = page.getByPlaceholder(
            'Nombre, apellido o email...'
        )

        await buscador.fill(emailAdminAlta)

        const filaEstudiante = page.locator('tr', {
            hasText: emailAdminAlta,
        })

        await expect(filaEstudiante).toBeVisible()

        // Edición.
        await filaEstudiante.getByRole('button', {
            name: 'Ver / Editar',
        }).click()

        await expect(
            page.getByRole('heading', {
                name: 'Visualización y edición del estudiante',
            })
        ).toBeVisible()

        const formularioEdicion = page.locator('form')
        const inputsEdicion = formularioEdicion.locator('input')

        await inputsEdicion.nth(0).fill('EstudianteEditado')

        await formularioEdicion.getByRole('button', {
            name: 'Guardar cambios',
        }).click()

        await expect(
            page.locator('tr', {
                hasText: 'EstudianteEditado Prueba',
            })
        ).toBeVisible()

        // Exportación PDF.
        const [descargaPdf] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: 'Descargar PDF' }).click(),
        ])

        expect(descargaPdf.suggestedFilename()).toMatch(
            /^Profy_Estudiantes_.*\.pdf$/
        )

        // Exportación Excel.
        const [descargaExcel] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: 'Descargar Excel' }).click(),
        ])

        expect(descargaExcel.suggestedFilename()).toMatch(
            /^Profy_Estudiantes_.*\.xlsx$/
        )

        // Baja del estudiante.
        page.once('dialog', (dialog) => dialog.accept())

        await page.locator('tr', {
            hasText: 'EstudianteEditado Prueba',
        }).getByRole('button', {
            name: 'Eliminar',
        }).click()

        await expect(
            page.locator('tr', {
                hasText: emailAdminAlta,
            })
        ).not.toBeVisible()
    })
})