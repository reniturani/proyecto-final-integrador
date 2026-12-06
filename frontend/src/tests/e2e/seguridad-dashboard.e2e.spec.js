
import { test, expect } from '@playwright/test'

const paginasAdmin = [
    { nombre: 'Profesores', heading: 'Gestión de Profesores' },
    { nombre: 'Materias', heading: 'Gestión de Materias' },
    { nombre: 'Estudiantes', heading: 'Gestión de Estudiantes' },
    { nombre: 'Estadísticas', heading: 'Panel de Control' },
]

test.describe.serial('Seguridad de rutas y Dashboard - E2E', () => {

    test('1. Un usuario sin sesión no puede acceder a las vistas de administración', async ({ browser }) => {
        for (const pagina of paginasAdmin) {
            const context = await browser.newContext()
            const page = await context.newPage()

            // Preparar el menú para simular un intento de acceso directo.
            await page.goto('/')
            await page.evaluate(() => {
                localStorage.setItem('usuarioRol', 'administrador')
            })
            await page.reload()

            await page.locator('.navbar-menu-button').click()

            // Quitar la sesión antes de intentar ingresar.
            await page.evaluate(() => {
                localStorage.removeItem('token')
                localStorage.removeItem('usuarioRol')
                localStorage.removeItem('usuarioId')
            })

            await page.getByRole('link', {
                name: pagina.nombre,
                exact: true
            }).click()

            // Sin sesión debe volver a Bienvenida.
            await expect(
                page.getByRole('button', { name: 'Quiero aprender' })
            ).toBeVisible()

            await expect(
                page.getByRole('heading', { name: pagina.heading })
            ).toHaveCount(0)

            await context.close()
        }
    })

    for (const rol of ['estudiante', 'profesor']) {
        test(`2. Un ${rol} no puede acceder a las vistas de administración`, async ({ browser }) => {
            for (const pagina of paginasAdmin) {
                const context = await browser.newContext()
                const page = await context.newPage()

                await page.goto('/')

                // Mostrar temporalmente las opciones administrativas.
                await page.evaluate(() => {
                    localStorage.setItem('usuarioRol', 'administrador')
                })
                await page.reload()

                await page.locator('.navbar-menu-button').click()

                // Simular que la sesión pertenece al rol que se está probando.
                await page.evaluate((rolUsuario) => {
                    localStorage.setItem('usuarioRol', rolUsuario)
                    localStorage.setItem('token', 'token-prueba')
                    localStorage.setItem('usuarioId', '1')
                }, rol)

                await page.getByRole('link', {
                    name: pagina.nombre,
                    exact: true
                }).click()

                // Estudiante y profesor deben ser redirigidos a Aprender.
                await expect(
                    page.locator('#materia')
                ).toBeVisible()

                await expect(
                    page.getByRole('heading', { name: pagina.heading })
                ).toHaveCount(0)

                await context.close()
            }
        })
    }

    test('3. El administrador puede acceder al Dashboard y visualizar todas las estadísticas', async ({ page }) => {
        const adminEmail = process.env.ADMIN_EMAIL
        const adminPassword = process.env.ADMIN_PASSWORD

        expect(adminEmail, 'ADMIN_EMAIL debe estar definido en backend/.env').toBeTruthy()
        expect(adminPassword, 'ADMIN_PASSWORD debe estar definido en backend/.env').toBeTruthy()

        // Iniciar sesión como administrador.
        await page.goto('/')

        await page.getByRole('button', {
            name: 'Ingresar a la plataforma'
        }).click()

        await page.locator('input[type="email"]').fill(adminEmail)
        await page.locator('input[type="password"]').fill(adminPassword)

        // Completar reCAPTCHA de prueba.
        const recaptchaFrame = page.frameLocator('iframe[title="reCAPTCHA"]')

        await recaptchaFrame.locator('#recaptcha-anchor').click()

        await expect(
            recaptchaFrame.locator('#recaptcha-anchor')
        ).toHaveAttribute('aria-checked', 'true', { timeout: 10000 })

        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true
        }).click()

        // Comprobar que inició sesión como administrador.
        await expect(page.getByText('Admin')).toBeVisible()

        // Acceder a Estadísticas.
        await page.locator('.navbar-menu-button').click()

        await page.getByRole('link', {
            name: 'Estadísticas',
            exact: true
        }).click()

        await expect(
            page.getByRole('heading', { name: 'Panel de Control' })
        ).toBeVisible()

        // Esperar a que finalice la carga.
        await expect(
            page.getByText('Cargando estadísticas...')
        ).toHaveCount(0)

        // Comprobar que no haya errores de carga.
        await expect(page.getByRole('alert')).toHaveCount(0)

        // Comprobar las cuatro métricas.
        await expect(page.getByText('Profesores activos')).toBeVisible()
        await expect(page.getByText('Materias disponibles')).toBeVisible()
        await expect(page.getByText('Estudiantes registrados')).toBeVisible()
        await expect(page.getByText('Tarifa promedio / hora')).toBeVisible()

        // Comprobar los dos gráficos.
        await expect(
            page.getByRole('heading', { name: 'Profesores por Materia' })
        ).toBeVisible()

        await expect(
            page.getByRole('heading', { name: 'Distribución por Modalidad' })
        ).toBeVisible()

        await expect(page.locator('canvas')).toHaveCount(2)
    })
})
