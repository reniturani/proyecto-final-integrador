import { render, screen } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest'
import Dashboard from '../../pages/Dashboard'

const mockFetch = vi.fn()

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
        vi.stubGlobal('fetch', mockFetch)
        localStorage.setItem('token', 'token-admin-test')

        mockFetch.mockResolvedValue({
            ok: true,
            json: async () => ({
                totalProfesores: 2,
                totalMaterias: 3,
                totalEstudiantes: 8,
                precioPromedio: 1500,
                modalidades: {
                    Virtual: 1,
                    Presencial: 0,
                    Mixta: 1,
                },
                profesoresPorMateria: {
                    Matemática: 2,
                    Inglés: 1,
                    Historia: 0,
                },
            }),
        })
    })

    afterEach(() => {
        localStorage.clear()
        vi.unstubAllGlobals()
    })

    test('muestra las estadísticas generales del sistema', async () => {
        render(<Dashboard onNavegar={vi.fn()} />)

        expect(await screen.findByText('Profesores activos'))
            .toBeInTheDocument()

        expect(screen.getByText('2')).toBeInTheDocument()
        expect(screen.getByText('3')).toBeInTheDocument()
        expect(screen.getByText('8')).toBeInTheDocument()
        expect(screen.getByText('$1500')).toBeInTheDocument()

        expect(mockFetch).toHaveBeenCalledWith(
            expect.stringMatching(/\/api\/estadisticas$/),
            expect.objectContaining({
                headers: expect.objectContaining({
                    Authorization: 'Bearer token-admin-test',
                }),
            })
        )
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
        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                totalProfesores: 0,
                totalMaterias: 0,
                totalEstudiantes: 0,
                precioPromedio: 0,
                modalidades: {
                    Virtual: 0,
                    Presencial: 0,
                    Mixta: 0,
                },
                profesoresPorMateria: {},
            }),
        })

        render(<Dashboard onNavegar={vi.fn()} />)

        expect(
            await screen.findByText('No hay datos de materias para mostrar.')
        ).toBeInTheDocument()

        expect(screen.getByTestId('grafico-torta')).toBeInTheDocument()
    })

    test('muestra un error si falla la carga de estadísticas', async () => {
        mockFetch.mockRejectedValueOnce(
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