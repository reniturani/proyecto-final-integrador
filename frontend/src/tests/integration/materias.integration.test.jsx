import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'

const {
    mockObtenerMaterias,
    mockCrearMateria,
    mockActualizarMateria,
    mockEliminarMateria,
    mockObtenerProfesores,
    mockBuscarProfesores,
    mockAutoTable,
    mockPdfSave,
    mockJsonToSheet,
    mockBookNew,
    mockBookAppendSheet,
    mockWriteFile,
    } = vi.hoisted(() => ({
    mockObtenerMaterias: vi.fn(),
    mockCrearMateria: vi.fn(),
    mockActualizarMateria: vi.fn(),
    mockEliminarMateria: vi.fn(),
    mockObtenerProfesores: vi.fn(),
    mockBuscarProfesores: vi.fn(),
    mockAutoTable: vi.fn(),
    mockPdfSave: vi.fn(),
    mockJsonToSheet: vi.fn(() => ({})),
    mockBookNew: vi.fn(() => ({})),
    mockBookAppendSheet: vi.fn(),
    mockWriteFile: vi.fn(),
    }))

    vi.mock('../../services/materias', () => ({
    obtenerMaterias: mockObtenerMaterias,
    obtenerMateriaPorId: vi.fn(),
    crearMateria: mockCrearMateria,
    actualizarMateria: mockActualizarMateria,
    eliminarMateria: mockEliminarMateria,
    }))

    vi.mock('../../services/profesores', () => ({
    obtenerProfesores: mockObtenerProfesores,
    buscarProfesores: mockBuscarProfesores,
    crearProfesor: vi.fn(),
    actualizarProfesor: vi.fn(),
    eliminarProfesor: vi.fn(),
    }))

    vi.mock('jspdf', () => ({
    default: vi.fn().mockImplementation(function () {
        return {
        setFontSize: vi.fn(),
        setTextColor: vi.fn(),
        text: vi.fn(),
        save: mockPdfSave,
        }
    }),
    }))

    vi.mock('jspdf-autotable', () => ({
    default: mockAutoTable,
    }))

    vi.mock('xlsx', () => ({
    utils: {
        json_to_sheet: mockJsonToSheet,
        book_new: mockBookNew,
        book_append_sheet: mockBookAppendSheet,
    },
    writeFile: mockWriteFile,
    }))

    import Materias from '../../pages/Materias'
    import RegistroProfesor from '../../pages/RegistroProfesor'
    import PerfilProfesor from '../../pages/PerfilProfesor'
    import Profesores from '../../pages/Profesores'
    import Aprender from '../../pages/Aprender'

    describe('Entidad Materias - Tests de Integración Frontend', () => {
    const materiasCatalogo = [
        {
        id_materia: 1,
        nombre: 'Análisis Matemático I',
        descripcion: 'Límites, derivadas e integrales en una variable.',
        },
        {
        id_materia: 2,
        nombre: 'Programación I',
        descripcion: 'Estructuras de control, funciones y lógica algorítmica.',
        },
        {
        id_materia: 3,
        nombre: 'Inteligencia Artificial',
        descripcion: 'Aprendizaje automático y redes neuronales.',
        },
    ]

    beforeEach(() => {
        vi.clearAllMocks()
        mockObtenerMaterias.mockResolvedValue({
        datos: materiasCatalogo,
        totalRegistros: materiasCatalogo.length,
        })
        mockObtenerProfesores.mockResolvedValue({
        datos: [],
        totalRegistros: 0,
        })
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    describe('Materias.jsx (Panel Administrador)', () => {
        test('renderiza el listado paginado y navega con Página Anterior y Página Siguiente', async () => {
        mockObtenerMaterias.mockImplementation(async ({ pagina = 1 }) => {
            if (pagina === 1) {
            return {
                datos: [materiasCatalogo[0], materiasCatalogo[1]],
                totalRegistros: 15,
            }
            }
            return {
            datos: [materiasCatalogo[2]],
            totalRegistros: 15,
            }
        })

        render(<Materias />)

        await waitFor(() => {
            expect(screen.getByText('Análisis Matemático I')).toBeInTheDocument()
        })

        expect(screen.getByText('(Total: 15 encontrados)')).toBeInTheDocument()
        expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()

        const btnAnterior = screen.getByRole('button', { name: 'Página Anterior' })
        const btnSiguiente = screen.getByRole('button', { name: 'Página Siguiente' })

        expect(btnAnterior).toBeDisabled()
        expect(btnSiguiente).toBeEnabled()

        fireEvent.click(btnSiguiente)

        await waitFor(() => {
            expect(screen.getByText('Inteligencia Artificial')).toBeInTheDocument()
        })
        expect(screen.getByText('Página 2 de 2')).toBeInTheDocument()
        expect(btnAnterior).toBeEnabled()
        expect(btnSiguiente).toBeDisabled()

        fireEvent.click(btnAnterior)

        await waitFor(() => {
            expect(screen.getByText('Análisis Matemático I')).toBeInTheDocument()
        })
        expect(screen.getByText('Página 1 de 2')).toBeInTheDocument()
        })

        test('ejecuta búsqueda con debounce de 300 ms enviando una única consulta tras detener la escritura', async () => {
        vi.useFakeTimers()

        render(<Materias />)

        await act(async () => {
            await vi.advanceTimersByTimeAsync(300)
        })
        expect(mockObtenerMaterias).toHaveBeenCalledTimes(1)

        const inputBuscar = screen.getByPlaceholderText('Ej: Matemática, Historia...')

        fireEvent.change(inputBuscar, { target: { value: 'Int' } })
        await act(async () => {
            await vi.advanceTimersByTimeAsync(100)
        })

        fireEvent.change(inputBuscar, { target: { value: 'Intel' } })
        await act(async () => {
            await vi.advanceTimersByTimeAsync(150)
        })

        fireEvent.change(inputBuscar, { target: { value: 'Inteligencia' } })

        // Antes de cumplirse los 300 ms desde la última tecla no debe disparar la búsqueda
        expect(mockObtenerMaterias).toHaveBeenCalledTimes(1)

        await act(async () => {
            await vi.advanceTimersByTimeAsync(300)
        })

        expect(mockObtenerMaterias).toHaveBeenCalledTimes(2)
        expect(mockObtenerMaterias).toHaveBeenLastCalledWith(
            expect.objectContaining({
            pagina: 1,
            buscar: 'Inteligencia',
            })
        )
        })

        test('abre modal de creación y edición, guarda cambios y refresca la tabla', async () => {
        const listaActual = [...materiasCatalogo]
        mockObtenerMaterias.mockImplementation(async () => ({
            datos: [...listaActual],
            totalRegistros: listaActual.length,
        }))

        mockCrearMateria.mockImplementation(async (nueva) => {
            const creada = { id_materia: 4, ...nueva }
            listaActual.push(creada)
            return creada
        })

        mockActualizarMateria.mockImplementation(async (id, editada) => {
            const idx = listaActual.findIndex((m) => m.id_materia === id)
            if (idx !== -1) listaActual[idx] = { ...listaActual[idx], ...editada }
            return listaActual[idx]
        })

        render(<Materias />)

        await waitFor(() => {
            expect(screen.getByText('Análisis Matemático I')).toBeInTheDocument()
        })

        // 1. Alta de nueva materia
        fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Registro' }))
        expect(screen.getByRole('heading', { name: 'Alta de Nueva Materia' })).toBeInTheDocument()

        fireEvent.change(screen.getByPlaceholderText('Ej: Análisis Matemático I'), {
            target: { value: 'Bases de Datos' },
        })
        fireEvent.change(
            screen.getByPlaceholderText('Agregá detalles o el enfoque de la materia...'),
            { target: { value: 'Modelado relacional, SQL y normalización.' } }
        )
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar Alta' }))

        await waitFor(() => {
            expect(mockCrearMateria).toHaveBeenCalledWith({
            nombre: 'Bases de Datos',
            descripcion: 'Modelado relacional, SQL y normalización.',
            })
            expect(screen.getByText('Bases de Datos')).toBeInTheDocument()
        })

        // 2. Edición de la materia recién creada
        const filaBases = screen.getByText('Bases de Datos').closest('tr')
        fireEvent.click(within(filaBases).getByRole('button', { name: 'Editar' }))

        expect(
            screen.getByRole('heading', { name: 'Visualización y Edición de Materia' })
        ).toBeInTheDocument()

        fireEvent.change(screen.getByPlaceholderText('Ej: Análisis Matemático I'), {
            target: { value: 'Bases de Datos Relacionales' },
        })
        fireEvent.click(screen.getByRole('button', { name: 'Actualizar Registro' }))

        await waitFor(() => {
            expect(mockActualizarMateria).toHaveBeenCalledWith(4, {
            nombre: 'Bases de Datos Relacionales',
            descripcion: 'Modelado relacional, SQL y normalización.',
            })
            expect(screen.getByText('Bases de Datos Relacionales')).toBeInTheDocument()
        })
        })

        test('dispara Descargar PDF y Descargar Excel incluyendo los registros filtrados', async () => {
        const filtradas = [
            {
            id_materia: 3,
            nombre: 'Inteligencia Artificial',
            descripcion: 'Aprendizaje automático y redes neuronales.',
            },
        ]

        mockObtenerMaterias.mockImplementation(async ({ buscar }) => ({
            datos: buscar === 'Inteligencia' ? filtradas : materiasCatalogo,
            totalRegistros: buscar === 'Inteligencia' ? 1 : materiasCatalogo.length,
        }))

        render(<Materias />)

        await waitFor(() => {
            expect(screen.getByText('Análisis Matemático I')).toBeInTheDocument()
        })

        fireEvent.change(screen.getByPlaceholderText('Ej: Matemática, Historia...'), {
            target: { value: 'Inteligencia' },
        })

        await waitFor(() => {
            expect(screen.queryByText('Análisis Matemático I')).not.toBeInTheDocument()
            expect(screen.getByText('Inteligencia Artificial')).toBeInTheDocument()
        })

        // Exportar PDF
        fireEvent.click(screen.getByRole('button', { name: 'Descargar PDF' }))

        await waitFor(() => {
            expect(mockAutoTable).toHaveBeenCalledTimes(1)
        })
        const opcionesAutoTable = mockAutoTable.mock.calls[0][1]
        expect(opcionesAutoTable.head).toEqual([['ID', 'Nombre de la Materia', 'Descripción']])
        expect(opcionesAutoTable.body).toEqual([
            [3, 'Inteligencia Artificial', 'Aprendizaje automático y redes neuronales.'],
        ])
        expect(mockPdfSave).toHaveBeenCalledWith(expect.stringMatching(/^Profy_Materias_.*\.pdf$/))

        // Exportar Excel
        fireEvent.click(screen.getByRole('button', { name: 'Descargar Excel' }))

        await waitFor(() => {
            expect(mockJsonToSheet).toHaveBeenCalledWith([
            {
                ID: 3,
                'Nombre de la Materia': 'Inteligencia Artificial',
                Descripción: 'Aprendizaje automático y redes neuronales.',
            },
            ])
        })
        expect(mockWriteFile).toHaveBeenCalledWith(
            expect.anything(),
            expect.stringMatching(/^Profy_Materias_.*\.xlsx$/)
        )
        })
    })

    describe('Componentes consumidores de Materias', () => {
        test('carga las materias disponibles en RegistroProfesor, PerfilProfesor, Profesores y Aprender', async () => {
        // 1. RegistroProfesor.jsx
        const { unmount: unmountRegistro } = render(<RegistroProfesor onNavegar={vi.fn()} />)
        await waitFor(() => {
            expect(screen.getByLabelText('Inteligencia Artificial')).toBeInTheDocument()
        })
        expect(screen.getByLabelText('Análisis Matemático I')).toBeInTheDocument()
        unmountRegistro()

        // 2. PerfilProfesor.jsx
        const perfilMock = {
            id_profesor: 10,
            nombre: 'Laura',
            apellido: 'Gómez',
            email: 'laura@profy.com',
            modalidad: 'Virtual',
            presentacion: 'Profesora universitaria con experiencia en algoritmos y matemática.',
            materias: [1],
            tieneExperiencia: false,
            detalleExperiencia: '',
        }
        const { unmount: unmountPerfil } = render(
            <PerfilProfesor perfilInicial={perfilMock} actualizarPerfil={vi.fn()} />
        )
        await waitFor(() => {
            expect(screen.getByText('Análisis Matemático I')).toBeInTheDocument()
        })
        fireEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
        expect(screen.getByLabelText('Inteligencia Artificial')).toBeInTheDocument()
        expect(screen.getByLabelText('Análisis Matemático I')).toBeChecked()
        unmountPerfil()

        // 3. Profesores.jsx (Modal alta/edición)
        const { unmount: unmountProfesores } = render(<Profesores />)
        await waitFor(() => {
            expect(mockObtenerMaterias).toHaveBeenCalled()
        })
        fireEvent.click(screen.getByRole('button', { name: '+ Nuevo Registro' }))
        await waitFor(() => {
            expect(screen.getByLabelText('Inteligencia Artificial')).toBeInTheDocument()
        })
        unmountProfesores()

        // 4. Aprender.jsx (Selector del catálogo)
        render(<Aprender perfilActual={null} />)
        const selectMateria = await screen.findByLabelText('Materia')
        await waitFor(() => {
            expect(
            within(selectMateria).getByRole('option', { name: 'Inteligencia Artificial' })
            ).toBeInTheDocument()
        })
        expect(
            within(selectMateria).getByRole('option', { name: 'Análisis Matemático I' })
        ).toBeInTheDocument()
        })
    })
})