
    import { render, screen, waitFor } from '@testing-library/react'
    import { describe, test, expect, vi, beforeEach } from 'vitest'
    import Dashboard from '../../pages/Dashboard'

    const {
    mockObtenerMaterias,
    mockObtenerEstudiantes,
    mockObtenerProfesores,
    } = vi.hoisted(() => ({
    mockObtenerMaterias: vi.fn(),
    mockObtenerEstudiantes: vi.fn(),
    mockObtenerProfesores: vi.fn(),
    }))

    vi.mock('../../services/materias', () => ({
    obtenerMaterias: mockObtenerMaterias,
    }))

    vi.mock('../../services/estudiantes', () => ({
    obtenerEstudiantes: mockObtenerEstudiantes,
    }))

    vi.mock('../../services/profesores', () => ({
    obtenerProfesores: mockObtenerProfesores,
    }))

    vi.mock('react-chartjs-2', () => ({
    Bar: ({ data }) => (
        <div data-testid="grafico-barras">
        {JSON.stringify(data)}
        </div>
    ),
    Pie: ({ data }) => (
        <div data-testid="grafico-torta">
        {JSON.stringify(data)}
        </div>
    ),
    }))

    describe('Dashboard.jsx - Panel de administración', () => {
    beforeEach(() => {
        vi.clearAllMocks()

        mockObtenerProfesores.mockResolvedValue({
        totalRegistros: 2,
        datos: [
            {
            precio_hora: 1000,
            modalidad: 'Virtual',
            Materias: [{ nombre: 'Matemática' }],
            },
            {
            precio_hora: 2000,
            modalidad: 'Híbrida',
            Materias: [{ nombre: 'Matemática' }, { nombre: 'Inglés' }],
            },
        ],
        })

        mockObtenerMaterias.mockResolvedValue({
        totalRegistros: 3,
        datos: [
            { nombre: 'Matemática' },
            { nombre: 'Inglés' },
            { nombre: 'Historia' },
        ],
        })

        mockObtenerEstudiantes.mockResolvedValue({
        totalRegistros: 8,
        datos: [],
        })
    })

    test('muestra las estadísticas generales del sistema', async () => {
        render(<Dashboard onNavegar={vi.fn()} />)

        expect(await screen.findByText('Profesores activos'))
        .toBeInTheDocument()

        expect(screen.getByText('2')).toBeInTheDocument()
        expect(screen.getByText('3')).toBeInTheDocument()
        expect(screen.getByText('8')).toBeInTheDocument()
        expect(screen.getByText('$1500')).toBeInTheDocument()

        expect(mockObtenerProfesores).toHaveBeenCalledWith({
        pagina: 1,
        limite: 1000,
        })

        expect(mockObtenerMaterias).toHaveBeenCalledWith({
        pagina: 1,
        limite: 100,
        })

        expect(mockObtenerEstudiantes).toHaveBeenCalledWith({
        pagina: 1,
        limite: 1,
        })
    })

    test('muestra los gráficos con los datos de materias y modalidades', async () => {
        render(<Dashboard onNavegar={vi.fn()} />)

        expect(await screen.findByTestId('grafico-barras'))
        .toBeInTheDocument()

        expect(screen.getByTestId('grafico-torta'))
        .toBeInTheDocument()

        const graficoBarras = screen.getByTestId('grafico-barras')
        const graficoTorta = screen.getByTestId('grafico-torta')

        expect(graficoBarras).toHaveTextContent('Matemática')
        expect(graficoBarras).toHaveTextContent('Inglés')
        expect(graficoBarras).toHaveTextContent('Historia')

        expect(graficoTorta).toHaveTextContent('Virtual')
        expect(graficoTorta).toHaveTextContent('Mixta')
    })

    test('muestra un mensaje cuando no hay profesores por materia', async () => {
        mockObtenerProfesores.mockResolvedValue({
            totalRegistros: 0,
            datos: [],
        })

        mockObtenerMaterias.mockResolvedValue({
            totalRegistros: 0,
            datos: [],
        })

        render(<Dashboard onNavegar={vi.fn()} />)

        expect(
            await screen.findByText('No hay datos de materias para mostrar.')
        ).toBeInTheDocument()

        expect(screen.getByTestId('grafico-torta')).toBeInTheDocument()
        })

    test('muestra un error si falla la carga de estadísticas', async () => {
        mockObtenerProfesores.mockRejectedValue(
        new Error('Error de conexión')
        )

        render(<Dashboard onNavegar={vi.fn()} />)

        expect(
        await screen.findByRole('alert')
        ).toHaveTextContent(
        'No se pudieron cargar algunas estadísticas del sistema.'
        )
    })

    test('permite navegar a los paneles de administración', async () => {
        const navegarMock = vi.fn()

        render(<Dashboard onNavegar={navegarMock} />)

        await screen.findByText('Accesos Rápidos')

        screen.getByRole('button', { name: 'Gestionar Profesores' }).click()
        expect(navegarMock).toHaveBeenCalledWith('Profesores')

        screen.getByRole('button', { name: 'Gestionar Materias' }).click()
        expect(navegarMock).toHaveBeenCalledWith('Materias')

        screen.getByRole('button', { name: 'Gestionar Estudiantes' }).click()
        expect(navegarMock).toHaveBeenCalledWith('Estudiantes')
    })
})
