import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

import RegistroEstudiante from '../../pages/RegistroEstudiante'
import MiPerfil from '../../pages/Miperfil'
import Estudiantes from '../../pages/Estudiantes'

// Mock de reCAPTCHA
vi.mock('react-google-recaptcha', async () => {
    const React = await import('react')
    const MockReCAPTCHA = React.forwardRef(function MockReCAPTCHA({ onChange }, ref) {
        React.useImperativeHandle(ref, () => ({
            reset: vi.fn(),
        }))
        return (
            <button
                type="button"
                data-testid="mock-recaptcha"
                onClick={() => onChange && onChange('token-captcha-mock')}
            >
                Completar reCAPTCHA
            </button>
        )
    })
    return { default: MockReCAPTCHA }
})

// Mocks de servicios
const mockObtenerMaterias = vi.fn()
const mockObtenerEstudiantes = vi.fn()
const mockObtenerEstudiantePorId = vi.fn()
const mockCrearEstudiante = vi.fn()
const mockActualizarEstudiante = vi.fn()
const mockEliminarEstudiante = vi.fn()

// Mocks de exportación
const mockAutoTable = vi.fn()
const mockWriteFile = vi.fn()

// Datos de prueba
const materiasMock = [
    { id_materia: 1, nombre: 'Análisis Matemático I' },
    { id_materia: 2, nombre: 'Programación I' },
]

const estudiantesMock = [
    {
        id_estudiante: 7,
        nombre: 'Sofía',
        apellido: 'Martínez',
        email: 'sofia@profy.com',
    },
]

// Mock de servicios de materias
vi.mock('../../services/materias', () => ({
    obtenerMaterias: (...args) => mockObtenerMaterias(...args),
}))

// Mock de servicios de estudiantes
vi.mock('../../services/estudiantes', () => ({
    obtenerEstudiantes: (...args) => mockObtenerEstudiantes(...args),
    obtenerEstudiantePorId: (...args) =>
        mockObtenerEstudiantePorId(...args),
    crearEstudiante: (...args) => mockCrearEstudiante(...args),
    actualizarEstudiante: (...args) =>
        mockActualizarEstudiante(...args),
    eliminarEstudiante: (...args) => mockEliminarEstudiante(...args),
}))

// Mock de jsPDF
vi.mock('jspdf', () => ({
    default: vi.fn().mockImplementation(function () {
        return {
            setFontSize: vi.fn(),
            setTextColor: vi.fn(),
            text: vi.fn(),
            save: vi.fn(),
        }
    }),
}))

// Mock de jsPDF AutoTable
vi.mock('jspdf-autotable', () => ({
    default: (...args) => mockAutoTable(...args),
}))

// Mock de XLSX
vi.mock('xlsx', () => ({
    utils: {
        json_to_sheet: vi.fn(() => ({})),
        book_new: vi.fn(() => ({})),
        book_append_sheet: vi.fn(),
    },
    writeFile: (...args) => mockWriteFile(...args),
}))

describe('Entidad Estudiantes - Tests de Integración Frontend', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        mockObtenerMaterias.mockResolvedValue({
            datos: materiasMock,
        })
    })

    afterEach(() => {
        vi.useRealTimers()
        vi.restoreAllMocks()
    })

    // ==========================================
    // REGISTRO DE ESTUDIANTE
    // ==========================================

    describe('RegistroEstudiante.jsx', () => {
        test('impide el registro cuando las contraseñas no coinciden', async () => {
            render(<RegistroEstudiante onNavegar={vi.fn()} />)

            await screen.findByText('Programación I')

            fireEvent.change(screen.getByLabelText('Nombre'), {
                target: { value: 'Laura' },
            })

            fireEvent.change(screen.getByLabelText('Apellido'), {
                target: { value: 'Gómez' },
            })

            fireEvent.change(
                screen.getByLabelText('Correo electrónico'),
                {
                    target: { value: 'laura@profy.com' },
                }
            )

            fireEvent.change(screen.getByLabelText('Contraseña'), {
                target: { value: 'clave1234' },
            })

            fireEvent.change(
                screen.getByLabelText('Confirmar contraseña'),
                {
                    target: { value: 'clave5678' },
                }
            )

            fireEvent.click(screen.getByTestId('mock-recaptcha'))

            fireEvent.click(
                screen.getByRole('button', { name: 'Crear cuenta' })
            )

            expect(await screen.findByRole('alert')).toBeInTheDocument()
            expect(mockCrearEstudiante).not.toHaveBeenCalled()
        })

        test('registra correctamente y muestra confirmación', async () => {
            mockCrearEstudiante.mockResolvedValue({
                mensaje: 'Registro exitoso',
            })

            render(<RegistroEstudiante onNavegar={vi.fn()} />)

            await screen.findByText('Programación I')

            fireEvent.change(screen.getByLabelText('Nombre'), {
                target: { value: 'laura' },
            })

            fireEvent.change(screen.getByLabelText('Apellido'), {
                target: { value: 'gómez' },
            })

            fireEvent.change(
                screen.getByLabelText('Correo electrónico'),
                {
                    target: { value: 'LAURA@PROFY.COM' },
                }
            )

            fireEvent.change(screen.getByLabelText('Sobre mí'), {
                target: {
                    value: 'Soy estudiante y me interesa aprender programación y matemática.',
                },
            })

            fireEvent.change(screen.getByLabelText('Contraseña'), {
                target: { value: 'clave1234' },
            })

            fireEvent.change(
                screen.getByLabelText('Confirmar contraseña'),
                {
                    target: { value: 'clave1234' },
                }
            )

            fireEvent.click(screen.getByTestId('mock-recaptcha'))

            fireEvent.click(
                screen.getByRole('button', { name: 'Crear cuenta' })
            )

            await waitFor(() => {
                expect(mockCrearEstudiante).toHaveBeenCalledWith({
                    nombre: 'Laura',
                    apellido: 'Gómez',
                    email: 'laura@profy.com',
                    password: 'clave1234',
                    materias: [],
                    presentacion:
                        'Soy estudiante y me interesa aprender programación y matemática.',
                    recaptchaToken: 'token-captcha-mock',
                })
            })

            expect(await screen.findByRole('status')).toHaveTextContent(
                'Registro exitoso. Ya podés iniciar sesión.'
            )

            expect(screen.getByLabelText('Nombre')).toHaveValue('')
        })
    })

    // ==========================================
    // PERFIL DEL ESTUDIANTE
    // ==========================================

    describe('MiPerfil.jsx', () => {
        const perfilBase = {
            id_estudiante: 15,
            nombre: 'Laura',
            apellido: 'Gómez',
            email: 'laura@profy.com',
            materias: [1],
            modalidad: '',
            rol: 'estudiante',
            formacion: {},
            presentacion:
                'Soy estudiante y me interesa aprender programación y matemática.',
        }

        test('carga el perfil, permite cancelar cambios y guardar modificaciones', async () => {
            mockActualizarEstudiante.mockResolvedValue({
                mensaje: 'Perfil actualizado correctamente',
                datos: {},
            })

            const actualizarPerfilMock = vi.fn()

            render(
                <MiPerfil
                    perfilInicial={perfilBase}
                    actualizarPerfil={actualizarPerfilMock}
                />
            )

            await screen.findByText('Análisis Matemático I')

            // Comprueba que inicialmente está en modo lectura.
            expect(screen.getByLabelText('Nombre')).toBeDisabled()
            expect(screen.getByLabelText('Nombre')).toHaveValue('Laura')

            // Comprueba que se habilita la edición.
            fireEvent.click(
                screen.getByRole('button', { name: 'Editar perfil' })
            )

            expect(screen.getByLabelText('Nombre')).toBeEnabled()

            // Modifica el nombre y cancela.
            fireEvent.change(screen.getByLabelText('Nombre'), {
                target: { value: 'María' },
            })

            fireEvent.click(
                screen.getByRole('button', { name: 'Cancelar' })
            )

            expect(screen.getByLabelText('Nombre')).toHaveValue('Laura')
            expect(mockActualizarEstudiante).not.toHaveBeenCalled()

            // Vuelve a editar y guarda.
            fireEvent.click(
                screen.getByRole('button', { name: 'Editar perfil' })
            )

            fireEvent.change(screen.getByLabelText('Nombre'), {
                target: { value: 'María' },
            })

            fireEvent.click(
                screen.getByRole('button', { name: 'Guardar cambios' })
            )

            await waitFor(() => {
                expect(mockActualizarEstudiante).toHaveBeenCalledWith(
                    15,
                    expect.objectContaining({
                        nombre: 'María',
                        apellido: 'Gómez',
                        email: 'laura@profy.com',
                        presentacion: perfilBase.presentacion,
                        materias: [1],
                    })
                )
            })

            expect(actualizarPerfilMock).toHaveBeenCalled()
        })
    })

    // ==========================================
    // PANEL ADMINISTRADOR DE ESTUDIANTES
    // ==========================================

    describe('Estudiantes.jsx - Panel Administrador', () => {
        test('aplica debounce de 300 ms en el buscador', async () => {
            vi.useFakeTimers()

            mockObtenerEstudiantes.mockResolvedValue({
                datos: estudiantesMock,
                totalRegistros: 1,
            })

            render(<Estudiantes />)

            await act(async () => {
                vi.advanceTimersByTime(300)
            })

            expect(mockObtenerEstudiantes).toHaveBeenCalledTimes(1)

            const inputBuscar = screen.getByPlaceholderText(
                'Nombre, apellido o email...'
            )

            fireEvent.change(inputBuscar, {
                target: { value: 'S' },
            })

            fireEvent.change(inputBuscar, {
                target: { value: 'So' },
            })

            fireEvent.change(inputBuscar, {
                target: { value: 'Sofía' },
            })

            expect(mockObtenerEstudiantes).toHaveBeenCalledTimes(1)

            await act(async () => {
                vi.advanceTimersByTime(300)
            })

            expect(mockObtenerEstudiantes).toHaveBeenCalledTimes(2)

            expect(mockObtenerEstudiantes).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    buscar: 'Sofía',
                })
            )
        })

        test('permite dar de alta y editar un estudiante', async () => {
            mockObtenerEstudiantes.mockResolvedValue({
                datos: estudiantesMock,
                totalRegistros: 1,
            })

            mockCrearEstudiante.mockResolvedValue({})

            mockObtenerEstudiantePorId.mockResolvedValue({
                estudiante: estudiantesMock[0],
            })

            mockActualizarEstudiante.mockResolvedValue({})

            render(<Estudiantes />)

            await screen.findByText('Sofía Martínez')

            // Alta de estudiante.
            fireEvent.click(
                screen.getByRole('button', {
                    name: '+ Nuevo estudiante',
                })
            )

            const modalAlta = screen.getByRole('heading', {
                name: 'Alta de nuevo estudiante',
            }).parentElement

            const inputsAlta = modalAlta.querySelectorAll('input')

            fireEvent.change(inputsAlta[0], {
                target: { value: 'Laura' },
            })

            fireEvent.change(inputsAlta[1], {
                target: { value: 'Gómez' },
            })

            fireEvent.change(inputsAlta[2], {
                target: { value: 'laura@profy.com' },
            })

            fireEvent.change(inputsAlta[3], {
                target: { value: 'clave1234' },
            })

            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Crear estudiante',
                })
            )

            await waitFor(() => {
                expect(mockCrearEstudiante).toHaveBeenCalledWith(
                    expect.objectContaining({
                        nombre: 'Laura',
                        apellido: 'Gómez',
                        email: 'laura@profy.com',
                    })
                )
            })

            // Edición de estudiante.
            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Ver / Editar',
                })
            )

            await screen.findByDisplayValue('Sofía')

            fireEvent.change(screen.getByDisplayValue('Sofía'), {
                target: { value: 'María' },
            })

            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Guardar cambios',
                })
            )

            await waitFor(() => {
                expect(mockActualizarEstudiante).toHaveBeenCalledWith(
                    7,
                    expect.objectContaining({
                        nombre: 'María',
                    })
                )
            })
        })

        test('elimina un estudiante cuando se confirma la operación', async () => {
            mockObtenerEstudiantes.mockResolvedValue({
                datos: estudiantesMock,
                totalRegistros: 1,
            })

            mockEliminarEstudiante.mockResolvedValue({})

            const confirmSpy = vi
                .spyOn(window, 'confirm')
                .mockReturnValue(true)

            render(<Estudiantes />)

            await screen.findByText('Sofía Martínez')

            fireEvent.click(
                screen.getByRole('button', { name: 'Eliminar' })
            )

            await waitFor(() => {
                expect(confirmSpy).toHaveBeenCalled()
                expect(mockEliminarEstudiante).toHaveBeenCalledWith(7)
            })
        })

        test('exporta el listado de estudiantes en PDF y Excel', async () => {
            mockObtenerEstudiantes.mockResolvedValue({
                datos: estudiantesMock,
                totalRegistros: 1,
            })

            render(<Estudiantes />)

            await screen.findByText('Sofía Martínez')

            // Exportación PDF.
            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Descargar PDF',
                })
            )

            await waitFor(() => {
                expect(mockAutoTable).toHaveBeenCalledTimes(1)
            })

            // Exportación Excel.
            fireEvent.click(
                screen.getByRole('button', {
                    name: 'Descargar Excel',
                })
            )

            await waitFor(() => {
                expect(mockWriteFile).toHaveBeenCalledTimes(1)
            })
        })
    })
})