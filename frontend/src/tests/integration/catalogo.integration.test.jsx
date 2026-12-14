
    import { render, screen, fireEvent, waitFor } from '@testing-library/react'
    import { describe, test, expect, vi, beforeEach } from 'vitest'
    import Aprender from '../../pages/Aprender'

    const { mockObtenerMaterias, mockBuscarProfesores } = vi.hoisted(() => ({
    mockObtenerMaterias: vi.fn(),
    mockBuscarProfesores: vi.fn(),
    }))

    vi.mock('../../services/materias', () => ({
    obtenerMaterias: mockObtenerMaterias,
    }))

    vi.mock('../../services/profesores', () => ({
    buscarProfesores: mockBuscarProfesores,
    }))

    describe('Aprender.jsx - Catálogo público de profesores', () => {
    beforeEach(() => {
        vi.clearAllMocks()
        mockObtenerMaterias.mockResolvedValue({
        datos: [
            { id_materia: 1, nombre: 'Matemática' },
            { id_materia: 2, nombre: 'Inglés' },
        ],
        })
    })

    test('muestra las materias disponibles y los filtros del catálogo', async () => {
        render(<Aprender />)

        expect(await screen.findByRole('option', { name: 'Matemática' }))
        .toBeInTheDocument()

        expect(screen.getByRole('option', { name: 'Inglés' }))
        .toBeInTheDocument()

        expect(screen.getByLabelText('Materia')).toBeInTheDocument()
        expect(screen.getByLabelText('Modalidad')).toBeInTheDocument()
    })

    test('busca profesores aplicando simultáneamente materia y modalidad', async () => {
        mockBuscarProfesores.mockResolvedValue({
        profesores: [
            {
            id_profesor: 1,
            nombre: 'Laura',
            apellido: 'Gómez',
            descripcion: 'Profesora de matemática',
            email: 'laura@example.com',
            modalidad: 'Virtual',
            Materias: [{ nombre: 'Matemática' }],
            },
        ],
        })

        render(<Aprender />)

        await screen.findByRole('option', { name: 'Matemática' })

        fireEvent.change(screen.getByLabelText('Materia'), {
        target: { value: 'Matemática' },
        })

        fireEvent.change(screen.getByLabelText('Modalidad'), {
        target: { value: 'Virtual' },
        })

        fireEvent.click(
        screen.getByRole('button', { name: 'Buscar profesores' })
        )

        await waitFor(() => {
        expect(mockBuscarProfesores).toHaveBeenCalledWith({
            materia: 'Matemática',
            modalidad: 'Virtual',
        })
        })

        expect(await screen.findByText('Laura Gómez')).toBeInTheDocument()
        expect(screen.getByText('Profesora de matemática')).toBeInTheDocument()
        expect(
            screen.getByText((contenido, elemento) =>
                elemento.tagName === 'P' &&
                contenido.includes('Virtual')
            )
        ).toBeInTheDocument()
    })

    test('muestra un mensaje cuando no encuentra profesores', async () => {
        mockBuscarProfesores.mockResolvedValue({
        profesores: [],
        })

        render(<Aprender />)

        fireEvent.click(
        await screen.findByRole('button', { name: 'Buscar profesores' })
        )

        expect(
        await screen.findByText('No encontramos profesores para tu búsqueda.')
        ).toBeInTheDocument()
    })

    test('muestra un mensaje si falla la búsqueda de profesores', async () => {
        mockBuscarProfesores.mockRejectedValue(new Error('Error de conexión'))

        render(<Aprender />)

        fireEvent.click(
        await screen.findByRole('button', { name: 'Buscar profesores' })
        )

        expect(
        await screen.findByText(
            'No se pudo realizar la búsqueda. Intentá nuevamente.'
        )
        ).toBeInTheDocument()
    })
})
