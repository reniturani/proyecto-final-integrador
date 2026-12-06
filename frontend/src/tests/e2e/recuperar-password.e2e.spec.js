    import { test, expect } from '@playwright/test'
    const obtenerUltimoCorreo = async (request) => {
    const response = await request.get(
        'http://127.0.0.1:3001/last-email'
    )

    return response.json()
}
    const obtenerTokenRecuperacion = (correo) => {
    const coincidencia = correo.htmlContent.match(
        /resetToken=([^"&\s]+)/
    )

    if (!coincidencia) {
        throw new Error('No se encontró el token de recuperación en el correo')
    }

    return coincidencia[1]
}

    test.describe('Recuperación de contraseña - E2E', () => {

    test('1. Solicitar recuperación de contraseña', async ({ page, request }) => {
        // Limpiar cualquier correo anterior
        await request.delete('http://127.0.0.1:3001/last-email')
        
        await page.goto('/')

        // Ir al Login
        await page.getByRole('button', {
        name: 'Ingresar a la plataforma'
        }).click()

        // Ir a recuperar contraseña
        await page.getByText('¿Olvidaste tu contraseña?').click()

        await expect(
        page.getByRole('heading', { name: /recuperar contraseña/i })
        ).toBeVisible()

        // Ingresar email
        await page.locator('#email-recuperacion').fill('surop.maite@gmail.com')

        await page.getByRole('button', {
        name: 'Recuperar contraseña'
        }).click()

        // Comprobar mensaje de confirmación
        await expect(
        page.getByText(/si el correo está asociado a una cuenta/i)
        ).toBeVisible()
        // Obtener el correo enviado por el backend
        const correo = await obtenerUltimoCorreo(request)

        expect(correo).not.toBeNull()
        expect(correo.subject).toContain('Recuperación de contraseña')

        // Extraer el token real
        const token = obtenerTokenRecuperacion(correo)

        expect(token).toBeTruthy()

        // Comprobar botón para continuar
        await expect(
        page.getByRole('button', {
            name: 'Ya tengo mi código, continuar'
        })
        ).toBeVisible()
        // Abrir la pantalla de restablecimiento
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
        // Esperar la redirección al login
        await expect(
            page.getByRole('heading', { name: /iniciar sesión/i })
        ).toBeVisible()

        // Seleccionar estudiante
        await page.locator('select').selectOption('estudiante')

        // Ingresar credenciales
        await page.locator('input[type="email"]').fill('surop.maite@gmail.com')
        await page.locator('input.password-input').fill(nuevaPassword)


        // Completar reCAPTCHA de prueba
        const recaptchaFrame = page.frameLocator('iframe[title="reCAPTCHA"]')

        await recaptchaFrame.locator('#recaptcha-anchor').click()
        
        await expect(
        recaptchaFrame.locator('#recaptcha-anchor')
        ).toHaveAttribute('aria-checked', 'true', { timeout: 10000 })

        // Iniciar sesión con la nueva contraseña
        await page.getByRole('button', {
            name: 'Ingresar',
            exact: true
        }).click()

        // Comprobar que se generó la sesión
        await expect.poll(
            () => page.evaluate(() => localStorage.getItem('token'))
        ).toBeTruthy()
    })

})