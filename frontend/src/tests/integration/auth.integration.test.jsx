
    import {
    render,
    screen,
    waitFor,
    act,
    fireEvent
    } from '@testing-library/react'

    const { mockApiFetch } = vi.hoisted(() => ({
    mockApiFetch: vi.fn(),
    }))

    vi.mock('../../services/api', () => ({
    apiFetch: mockApiFetch,
    }))

    vi.mock('../../components/Navbar', () => ({
    default: () => null,
    }))

    vi.mock('../../components/Footer', () => ({
    default: () => null,
    }))

    vi.mock('../../pages/Bienvenida.jsx', () => ({
    default: () => <div>Bienvenida mock</div>,
    }))

    vi.mock('../../pages/Login', () => ({
    default: ({ mensajeVerificacion }) => (
        <div>
        <h1>Login mock</h1>
        <p>{mensajeVerificacion}</p>
        </div>
    ),
    }))


    vi.mock('../../pages/Aprender', () => ({
    default: () => <div>Aprender mock</div>,
    }))

    vi.mock('../../pages/Dashboard.jsx', () => ({
    default: () => <div>Dashboard mock</div>,
    }))

    vi.mock('../../pages/QuienesSomos', () => ({ default: () => null }))
    vi.mock('../../pages/RegistroEstudiante.jsx', () => ({ default: () => null }))
    vi.mock('../../pages/RegistroProfesor.jsx', () => ({ default: () => null }))
    vi.mock('../../pages/Miperfil', () => ({ default: () => null }))
    vi.mock('../../pages/PerfilProfesor.jsx', () => ({ default: () => null }))
    vi.mock('../../pages/Profesores', () => ({ default: () => null }))
    vi.mock('../../pages/Materias', () => ({ default: () => null }))
    vi.mock('../../pages/Estudiantes', () => ({ default: () => null }))

    import App from '../../App'
    import RecuperarPassword from '../../pages/RecuperarPassword'
    import RestablecerPassword from '../../pages/RestablecerPassword'

    describe('Autenticación - Tests de Integración Frontend', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mockApiFetch.mockResolvedValue({})
        localStorage.clear()
        window.history.replaceState({}, '', '/')
    })

    describe('App.jsx - Parámetros URL', () => {
        test('verifica el correo cuando recibe verifyToken y muestra el mensaje en Login', async () => {
        mockApiFetch.mockResolvedValue({
            mensaje: '¡Cuenta verificada con éxito!',
        })

        window.history.replaceState(
            {},
            '',
            '/?verifyToken=token-verificacion-123'
        )

        render(<App />)

        await waitFor(() => {
            expect(mockApiFetch).toHaveBeenCalledWith(
            '/api/auth/verify-email',
            {
                method: 'POST',
                body: JSON.stringify({
                token: 'token-verificacion-123',
                }),
            }
        )
    })
        expect(window.location.search).toBe('')


        expect(await screen.findByText('Login mock')).toBeInTheDocument()

        expect(
            screen.getByText('¡Cuenta verificada con éxito!')
        ).toBeInTheDocument()

        expect(localStorage.getItem('cuentaVerificada')).toBeTruthy()
    })

        test('abre RestablecerPassword con el token recibido por URL', async () => {
        window.history.replaceState(
            {},
            '',
            '/?resetToken=token-recuperacion-456'
        )

        render(<App />)

        expect(
            await screen.findByRole('heading', { name: /Nueva contraseña/i })
        ).toBeInTheDocument()

        expect(screen.getByLabelText('Token de recuperación')).toHaveValue(
            'token-recuperacion-456'
        )

        expect(mockApiFetch).not.toHaveBeenCalled()
        })

        test('muestra un error si falla la verificación del correo', async () => {
        mockApiFetch.mockRejectedValue(
            new Error('El enlace no es válido')
        )

        window.history.replaceState(
            {},
            '',
            '/?verifyToken=token-invalido'
        )

        render(<App />)

        expect(await screen.findByText('Login mock')).toBeInTheDocument()

        expect(
            await screen.findByText('El enlace no es válido')
        ).toBeInTheDocument()
        })
    })

    describe('App.jsx - Sincronización entre pestañas', () => {
        test('muestra el mensaje de verificación al recibir el evento storage', async () => {
        render(<App />)

        const mensaje = '¡Cuenta verificada en otra pestaña!'

        act(() => {
            window.dispatchEvent(
            new StorageEvent('storage', {
                key: 'cuentaVerificada',
                newValue: JSON.stringify({ mensaje, ts: Date.now() }),
            })
            )
        })

        expect(await screen.findByText('Login mock')).toBeInTheDocument()
        expect(screen.getByText(mensaje)).toBeInTheDocument()
        })

        test('actualiza la pantalla al iniciar sesión como administrador en otra pestaña', async () => {
        render(<App />)

        localStorage.setItem('token', 'jwt-administrador')
        localStorage.setItem('usuarioRol', 'administrador')
        localStorage.setItem('usuarioId', '1')

        act(() => {
            window.dispatchEvent(
            new StorageEvent('storage', {
                key: 'token',
                newValue: 'jwt-administrador',
            })
            )
        })

        expect(await screen.findByText('Dashboard mock')).toBeInTheDocument()
        })

        test('vuelve a Bienvenida al cerrar sesión en otra pestaña', async () => {
        localStorage.setItem('token', 'jwt-anterior')
        localStorage.setItem('usuarioRol', 'estudiante')
        localStorage.setItem('usuarioId', '10')

        render(<App />)

        localStorage.removeItem('token')

        act(() => {
            window.dispatchEvent(
            new StorageEvent('storage', {
                key: 'token',
                newValue: null,
            })
            )
        })

        expect(await screen.findByText('Bienvenida mock')).toBeInTheDocument()
        })
        test('actualiza la pantalla al recibir un cambio de usuarioId en otra pestaña', async () => {
    render(<App />)

    localStorage.setItem('token', 'jwt-administrador')
    localStorage.setItem('usuarioRol', 'administrador')
    localStorage.setItem('usuarioId', '25')

    act(() => {
        window.dispatchEvent(
            new StorageEvent('storage', {
                key: 'usuarioId',
                newValue: '25',
            })
        )
    })

    expect(await screen.findByText('Dashboard mock')).toBeInTheDocument()
    })
    
    })

        describe('RecuperarPassword.jsx', () => {
        test('solicita la recuperación con el correo normalizado y muestra confirmación', async () => {
            mockApiFetch.mockResolvedValue({
            mensaje: 'Si el correo está asociado a una cuenta, recibirás instrucciones.',
            })

            render(<RecuperarPassword onNavegar={vi.fn()} />)

            fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: ' SOFIA@PROFY.COM ' },
            })

            fireEvent.click(
            screen.getByRole('button', { name: 'Recuperar contraseña' })
            )

            await waitFor(() => {
            expect(mockApiFetch).toHaveBeenCalledWith(
                '/api/auth/forgot-password',
                {
                method: 'POST',
                body: JSON.stringify({ email: 'sofia@profy.com' }),
                }
            )
            })

            expect(
            await screen.findByText(/Si el correo está asociado/)
            ).toBeInTheDocument()
        })

        test('muestra el botón para continuar con el código después de solicitar la recuperación', async () => {
            mockApiFetch.mockResolvedValue({
            mensaje: 'Revisá tu correo electrónico.',
            })

            const navegarMock = vi.fn()

            render(<RecuperarPassword onNavegar={navegarMock} />)

            fireEvent.change(screen.getByLabelText('Email'), {
            target: { value: 'sofia@profy.com' },
            })

            fireEvent.click(
            screen.getByRole('button', { name: 'Recuperar contraseña' })
            )

            expect(
            await screen.findByRole('button', {
                name: 'Ya tengo mi código, continuar',
            })
            ).toBeInTheDocument()
        })
        })

        describe('RestablecerPassword.jsx', () => {
        test('impide restablecer la contraseña cuando no coinciden', async () => {
            const navegarMock = vi.fn()

            render(
            <RestablecerPassword
                onNavegar={navegarMock}
                tokenRecuperacion="token-valido-123"
            />
            )

            fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
            target: { value: 'NuevaClave123' },
            })

            fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
            target: { value: 'OtraClave123' },
            })

            fireEvent.click(
            screen.getByRole('button', { name: 'Cambiar contraseña' })
            )

            expect(
            await screen.findByText('Las contraseñas no coinciden')
            ).toBeInTheDocument()

            expect(mockApiFetch).not.toHaveBeenCalled()
        })

        test('restablece la contraseña cuando los datos son válidos', async () => {
            mockApiFetch.mockResolvedValue({
            mensaje: 'Contraseña actualizada correctamente',
            })

            const navegarMock = vi.fn()

            render(
            <RestablecerPassword
                onNavegar={navegarMock}
                tokenRecuperacion="token-valido-123"
            />
            )

            fireEvent.change(screen.getByLabelText('Nueva contraseña'), {
            target: { value: 'NuevaClave123' },
            })

            fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
            target: { value: 'NuevaClave123' },
            })

            fireEvent.click(
            screen.getByRole('button', { name: 'Cambiar contraseña' })
            )

            await waitFor(() => {
            expect(mockApiFetch).toHaveBeenCalledWith(
                '/api/auth/reset-password',
                {
                method: 'POST',
                body: JSON.stringify({
                    token: 'token-valido-123',
                    nuevaPassword: 'NuevaClave123',
                }),
                }
            )
            })

            expect(
            await screen.findByText('Contraseña actualizada correctamente')
            ).toBeInTheDocument()
        })
    })

})
