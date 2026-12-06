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

    test.describe.serial('Entidad Materias - Tests End-to-End (E2E)', () => {
    const timestamp = Date.now()
    const nombreMateriaInicial = `E2E Materia ${timestamp}`
    const nombreMateriaEditada = `E2E Materia Editada ${timestamp}`

    test.afterAll(async () => {
        const nombres = [nombreMateriaInicial, nombreMateriaEditada]
        const resMaterias = await pool.query(
        'SELECT id_materia FROM materia WHERE nombre = ANY($1)',
        [nombres]
        )
        const ids = resMaterias.rows.map((r) => r.id_materia)

        if (ids.length > 0) {
        await pool.query('DELETE FROM profesor_materia WHERE id_materia = ANY($1)', [ids])
        await pool.query('DELETE FROM materia WHERE id_materia = ANY($1)', [ids])
        }

        await pool.end()
    })

    test('Ciclo completo de administración de Materias: alta, búsqueda, disponibilidad en Aprender y Profesores, edición, reportes y eliminación', async ({
        page,
    }) => {
        const adminEmail = process.env.ADMIN_EMAIL
        const adminPassword = process.env.ADMIN_PASSWORD

        expect(adminEmail, 'ADMIN_EMAIL debe estar definido en backend/.env').toBeTruthy()
        expect(adminPassword, 'ADMIN_PASSWORD debe estar definido en backend/.env').toBeTruthy()

        // 1. Iniciar sesión como administrador
        await page.goto('/')
        await page.getByRole('button', { name: 'Ingresar a la plataforma' }).click()

        await page.locator('input[type="email"]').fill(adminEmail)
        await page.locator('input[type="password"]').fill(adminPassword)
        await completarRecaptcha(page)
        await page.getByRole('button', { name: 'Ingresar', exact: true }).click()

        // 2. Ir a Materias
        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Materias' }).click()
        await expect(page.getByRole('heading', { name: 'Gestión de Materias' })).toBeVisible()

        // 3. Crear una materia nueva
        await page.getByRole('button', { name: '+ Nuevo Registro' }).click()
        await expect(page.getByRole('heading', { name: 'Alta de Nueva Materia' })).toBeVisible()

        await page.getByPlaceholder('Ej: Análisis Matemático I').fill(nombreMateriaInicial)
        await page
        .getByPlaceholder('Agregá detalles o el enfoque de la materia...')
        .fill('Materia de prueba automatizada con Playwright.')

        await page.getByRole('button', { name: 'Confirmar Alta' }).click()
        await expect(page.getByRole('heading', { name: 'Alta de Nueva Materia' })).toBeHidden()

        // 4. Buscarla por nombre en el filtro
        await page.getByPlaceholder('Ej: Matemática, Historia...').fill(nombreMateriaInicial)

        const filaMateria = page.locator('tr', { hasText: nombreMateriaInicial })
        await expect(filaMateria).toBeVisible()

        // 5a. Verificar que aparezca disponible en el catálogo Aprender
        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Aprender' }).click()

        const selectMateriaCatalogo = page.locator('#materia')
        await expect(selectMateriaCatalogo).toBeVisible()
        await expect(
        selectMateriaCatalogo.locator('option', { hasText: nombreMateriaInicial })
        ).toHaveCount(1)

        // 5b. Verificar que aparezca disponible en el formulario de edición de Profesores
        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Profesores' }).click()
        await expect(page.getByRole('heading', { name: 'Gestión de Profesores' })).toBeVisible()

        const botonEditarProfesor = page
        .locator('tbody tr')
        .first()
        .getByRole('button', { name: 'Editar' })

        if ((await botonEditarProfesor.count()) > 0) {
        await botonEditarProfesor.click()
        } else {
        await page.getByRole('button', { name: '+ Nuevo Registro' }).click()
        }

        const modalProfesor = page.locator('form')
        await expect(
        modalProfesor.getByLabel(nombreMateriaInicial, { exact: true })
        ).toBeVisible()
        await modalProfesor.getByRole('button', { name: 'Descartar Cambios' }).click()

        // 6. Volver a Materias y editar su nombre
        await page.locator('.navbar-menu-button').click()
        await page.getByRole('link', { name: 'Materias' }).click()

        await page.getByPlaceholder('Ej: Matemática, Historia...').fill(nombreMateriaInicial)
        const filaParaEditar = page.locator('tr', { hasText: nombreMateriaInicial })
        await expect(filaParaEditar).toBeVisible()

        await filaParaEditar.getByRole('button', { name: 'Editar' }).click()
        await expect(
        page.getByRole('heading', { name: 'Visualización y Edición de Materia' })
        ).toBeVisible()

        await page.getByPlaceholder('Ej: Análisis Matemático I').fill(nombreMateriaEditada)
        await page.getByRole('button', { name: 'Actualizar Registro' }).click()
        await expect(
        page.getByRole('heading', { name: 'Visualización y Edición de Materia' })
        ).toBeHidden()

        await page.getByPlaceholder('Ej: Matemática, Historia...').fill(nombreMateriaEditada)
        const filaEditada = page.locator('tr', { hasText: nombreMateriaEditada })
        await expect(filaEditada).toBeVisible()

        // 7. Descargar PDF y Excel
        const [descargaPdf] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Descargar PDF' }).click(),
        ])
        expect(descargaPdf.suggestedFilename()).toMatch(/^Profy_Materias_.*\.pdf$/)

        const [descargaExcel] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Descargar Excel' }).click(),
        ])
        expect(descargaExcel.suggestedFilename()).toMatch(/^Profy_Materias_.*\.xlsx$/)

        // 8. Eliminar la materia de prueba
        page.once('dialog', (dialog) => dialog.accept())
        await filaEditada.getByRole('button', { name: 'Eliminar' }).click()

        await expect(filaEditada).toHaveCount(0)
    })
})