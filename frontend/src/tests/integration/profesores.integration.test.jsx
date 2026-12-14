import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

import RegistroProfesor from '../../pages/RegistroProfesor'
import PerfilProfesor from '../../pages/PerfilProfesor'
import Profesores from '../../pages/Profesores'

const mockObtenerMaterias = vi.fn()
const mockObtenerProfesores = vi.fn()
const mockCrearProfesor = vi.fn()
const mockActualizarProfesor = vi.fn()
const mockEliminarProfesor = vi.fn()
const mockApiFetch = vi.fn()
const mockAutoTable = vi.fn()
const mockWriteFile = vi.fn()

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

    vi.mock('../../services/materias', () => ({
    obtenerMaterias: (...args) => mockObtenerMaterias(...args),
    }))

    vi.mock('../../services/profesores', () => ({
    obtenerProfesores: (...args) => mockObtenerProfesores(...args),
    crearProfesor: (...args) => mockCrearProfesor(...args),
    actualizarProfesor: (...args) => mockActualizarProfesor(...args),
    eliminarProfesor: (...args) => mockEliminarProfesor(...args),
    }))

    vi.mock('../../services/api', () => ({
    apiFetch: (...args) => mockApiFetch(...args),
    }))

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

    vi.mock('jspdf-autotable', () => ({
    default: (...args) => mockAutoTable(...args),
    }))

    vi.mock('xlsx', () => ({
    utils: {
        json_to_sheet: vi.fn(() => ({})),
        book_new: vi.fn(() => ({})),
        book_append_sheet: vi.fn(),
    },
    writeFile: (...args) => mockWriteFile(...args),
    }))

    const materiasMock = [
    { id_materia: 1, nombre: 'Análisis Matemático I' },
    { id_materia: 2, nombre: 'Programación I' },
    ]

    describe('Entidad Profesores - Tests de Integración Frontend', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mockObtenerMaterias.mockResolvedValue({ datos: materiasMock })
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    describe('RegistroProfesor.jsx', () => {
        test('impide el envío si no se completa el reCAPTCHA', async () => {
        render(<RegistroProfesor onNavegar={vi.fn()} />)

        await screen.findByText('Análisis Matemático I')

        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Laura' } })
        fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Gómez' } })
        fireEvent.change(screen.getByLabelText('Correo electrónico'), {
            target: { value: 'laura@profy.com' },
        })
        fireEvent.change(screen.getByLabelText('Modalidad de enseñanza'), {
            target: { value: 'Virtual' },
        })
        fireEvent.change(screen.getByLabelText('Precio por hora'), { target: { value: '5000' } })
        fireEvent.change(screen.getByLabelText('Presentación profesional'), {
            target: {
            value: 'Profesora universitaria con amplia experiencia en clases virtuales.',
            },
        })
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave1234' } })
        fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
            target: { value: 'clave1234' },
        })

        fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Por favor, completa el captcha.'
        )
        expect(mockCrearProfesor).not.toHaveBeenCalled()
        })

        test('impide el envío si no hay materias seleccionadas y muestra alerta', async () => {
        render(<RegistroProfesor onNavegar={vi.fn()} />)

        await screen.findByText('Análisis Matemático I')

        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Laura' } })
        fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'Gómez' } })
        fireEvent.change(screen.getByLabelText('Correo electrónico'), {
            target: { value: 'laura@profy.com' },
        })
        fireEvent.change(screen.getByLabelText('Modalidad de enseñanza'), {
            target: { value: 'Virtual' },
        })
        fireEvent.change(screen.getByLabelText('Precio por hora'), { target: { value: '5000' } })
        fireEvent.change(screen.getByLabelText('Presentación profesional'), {
            target: {
            value: 'Profesora universitaria con amplia experiencia en clases virtuales.',
            },
        })
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave1234' } })
        fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
            target: { value: 'clave1234' },
        })

        fireEvent.click(screen.getByTestId('mock-recaptcha'))
        fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Tenes que seleccionar al menos una materia para registrarte como profesor.'
        )
        expect(mockCrearProfesor).not.toHaveBeenCalled()
        })

        test('envía los datos válidos, limpia el formulario y muestra confirmación', async () => {
        mockCrearProfesor.mockResolvedValue({ mensaje: 'OK' })
        render(<RegistroProfesor onNavegar={vi.fn()} />)

        const checkboxMateria = await screen.findByLabelText('Programación I')
        fireEvent.click(checkboxMateria)

        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'laura' } })
        fireEvent.change(screen.getByLabelText('Apellido'), { target: { value: 'gómez' } })
        fireEvent.change(screen.getByLabelText('Correo electrónico'), {
            target: { value: 'laura@profy.com' },
        })
        fireEvent.change(screen.getByLabelText('Modalidad de enseñanza'), {
            target: { value: 'Virtual' },
        })

        const inputPrecio = screen.getByLabelText('Precio por hora')
        expect(inputPrecio).toHaveAttribute('step', '1')
        fireEvent.change(inputPrecio, { target: { value: '5500' } })

        fireEvent.change(screen.getByLabelText('Presentación profesional'), {
            target: {
            value: 'Profesora universitaria con amplia experiencia en algoritmos y estructuras.',
            },
        })
        fireEvent.change(screen.getByLabelText('Contraseña'), { target: { value: 'clave1234' } })
        fireEvent.change(screen.getByLabelText('Confirmar contraseña'), {
            target: { value: 'clave1234' },
        })

        fireEvent.click(screen.getByTestId('mock-recaptcha'))
        fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }))

        await waitFor(() => {
            expect(mockCrearProfesor).toHaveBeenCalledWith(
            expect.objectContaining({
                nombre: 'Laura',
                apellido: 'Gómez',
                email: 'laura@profy.com',
                precio_hora: 5500,
                materias: [2],
                recaptchaToken: 'token-captcha-mock',
            })
            )
        })

        expect(await screen.findByRole('status')).toHaveTextContent(
            '¡Tu cuenta de profesor fue creada correctamente!'
        )
        expect(screen.getByLabelText('Nombre')).toHaveValue('')
        })
    })

    describe('PerfilProfesor.jsx', () => {
        const perfilBase = {
        id_profesor: 10,
        nombre: 'Carlos',
        apellido: 'Ruiz',
        email: 'profesor.prueba@profy.com',
        materias: [1],
        modalidad: 'Virtual',
        presentacion: 'Docente de matemática aplicada con diez años de trayectoria.',
        formacion: {
            universitario: { seleccionado: false, titulo: '', institucion: '' },
            terciario: { seleccionado: false, titulo: '', institucion: '' },
            cursos: { seleccionado: false, titulo: '', institucion: '' },
        },
        tieneExperiencia: false,
        detalleExperiencia: '',
        }

        test('bloquea email de cuenta demo, descarta cambios al cancelar y persiste al guardar', async () => {
        mockActualizarProfesor.mockResolvedValue({
            mensaje: '¡Tu perfil docente se actualizó correctamente!',
        })
        const actualizarPerfilMock = vi.fn()

        render(
            <PerfilProfesor perfilInicial={perfilBase} actualizarPerfil={actualizarPerfilMock} />
        )

        await screen.findByText('Análisis Matemático I')

        fireEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))

        const inputEmail = screen.getByLabelText('Correo electrónico')
        expect(inputEmail).toBeDisabled()

        const inputNombre = screen.getByLabelText('Nombre')
        fireEvent.change(inputNombre, { target: { value: 'Roberto' } })

        fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
        expect(mockActualizarProfesor).not.toHaveBeenCalled()
        expect(screen.getByLabelText('Nombre')).toHaveValue('Carlos')

        fireEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
        fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Roberto' } })
        fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }))

        await waitFor(() => {
            expect(mockActualizarProfesor).toHaveBeenCalledWith(
            10,
            expect.objectContaining({
                nombre: 'Roberto',
                apellido: 'Ruiz',
                materias: [1],
            })
            )
        })
        expect(actualizarPerfilMock).toHaveBeenCalled()
        })
    })

    describe('Profesores.jsx (Panel Administrador)', () => {
        const profesoresMock = [
        {
            id_profesor: 7,
            nombre: 'Sofía',
            apellido: 'Martínez',
            email: 'sofia@profy.com',
            descripcion: 'Docente de programación.',
            modalidad: 'Virtual',
            precio_hora: '7600.00',
            ubicacion: 'Bahía Blanca',
        },
        ]

        test('aplica debounce de 300 ms en el buscador para evitar múltiples peticiones por tecla', async () => {
        vi.useFakeTimers()
        mockObtenerProfesores.mockResolvedValue({
            datos: profesoresMock,
            totalRegistros: 1,
        })

        render(<Profesores />)

        await act(async () => {
            vi.advanceTimersByTime(300)
        })
        expect(mockObtenerProfesores).toHaveBeenCalledTimes(1)

        const inputBuscar = screen.getByPlaceholderText('Ej: Juan Pérez...')
        fireEvent.change(inputBuscar, { target: { value: 'S' } })
        fireEvent.change(inputBuscar, { target: { value: 'So' } })
        fireEvent.change(inputBuscar, { target: { value: 'Sofía' } })

        expect(mockObtenerProfesores).toHaveBeenCalledTimes(1)

        await act(async () => {
            vi.advanceTimersByTime(300)
        })

        expect(mockObtenerProfesores).toHaveBeenCalledTimes(2)
        expect(mockObtenerProfesores).toHaveBeenLastCalledWith(
            expect.objectContaining({ buscar: 'Sofía' })
        )
        })

        test('precarga materias tildadas, redondea precio_hora sin decimales y exporta PDF/Excel con filtros', async () => {
        mockObtenerProfesores.mockResolvedValue({
            datos: profesoresMock,
            totalRegistros: 1,
        })
        mockApiFetch.mockResolvedValue({
            materias: [{ id_materia: 2, nombre: 'Programación I' }],
        })

        render(<Profesores />)

        await screen.findByText('Sofía Martínez')

        fireEvent.click(screen.getByRole('button', { name: 'Editar' }))

        await waitFor(() => {
            expect(mockApiFetch).toHaveBeenCalledWith(
            '/api/profesores/7/materias?pagina=1&limite=100'
            )
        })

        const checkboxProg = await screen.findByLabelText('Programación I')
        const checkboxMat = screen.getByLabelText('Análisis Matemático I')
        expect(checkboxProg).toBeChecked()
        expect(checkboxMat).not.toBeChecked()

        const inputTarifa = screen.getByDisplayValue('7600')
        expect(inputTarifa).toHaveAttribute('step', '1')

        fireEvent.click(screen.getByRole('button', { name: 'Descartar Cambios' }))

        fireEvent.click(screen.getByRole('button', { name: 'Descargar PDF' }))
        await waitFor(() => expect(mockAutoTable).toHaveBeenCalledTimes(1))

        fireEvent.click(screen.getByRole('button', { name: 'Descargar Excel' }))
        await waitFor(() => expect(mockWriteFile).toHaveBeenCalledTimes(1))

        const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true)
        mockEliminarProfesor.mockResolvedValue({ mensaje: 'Eliminado' })
        fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }))

        await waitFor(() => {
            expect(confirmSpy).toHaveBeenCalled()
            expect(mockEliminarProfesor).toHaveBeenCalledWith(7)
        })
        confirmSpy.mockRestore()
        })
    })
})