import { useState, useEffect } from 'react'
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js'
import { Bar, Pie } from 'react-chartjs-2'
import { obtenerMaterias } from '../services/materias'
import { obtenerEstudiantes } from '../services/estudiantes'
import { obtenerProfesores as obtenerProfesoresServicio } from '../services/profesores'

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Title,
    Tooltip,
    Legend
)

function Dashboard({ onNavegar }) {
    const [estadisticas, setEstadisticas] = useState({
        totalProfesores: 0,
        totalMaterias: 0,
        totalEstudiantes: 0,
        precioPromedio: 0,
        modalidades: {},
        profesoresPorMateria: {}
    })
    const [cargando, setCargando] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        async function cargarDatosDashboard() {
            setCargando(true)
            setError('')
            try {
                const [resProfesores, resMaterias, resEstudiantes] = await Promise.all([
                    obtenerProfesoresServicio({ pagina: 1, limite: 1000 }),
                    obtenerMaterias({ pagina: 1, limite: 100 }),
                    obtenerEstudiantes({ pagina: 1, limite: 1 })
                ])
                //const resProfesores = await respuestaProf.json() dejamos de usar fetch 
                const listaProfesores = resProfesores.datos || []
                const listaMaterias = resMaterias.datos || []
                const totalProf = resProfesores.totalRegistros ?? listaProfesores.length
                const totalMat = resMaterias.totalRegistros || listaMaterias.length
                const totalEst = resEstudiantes.totalRegistros || 0

                let sumaPrecios = 0
                const conteoModalidades = { Virtual: 0, Presencial: 0, Mixta: 0 }
                const conteoMaterias = {}

                listaMaterias.forEach((mat) => {
                    conteoMaterias[mat.nombre] = 0
                })

                listaProfesores.forEach((prof) => {
                    sumaPrecios += Number(prof.precio_hora || 0)

                    const modalidad = prof.modalidad === 'Híbrida' ? 'Mixta' : prof.modalidad
                    if (modalidad && conteoModalidades[modalidad] !== undefined) {
                        conteoModalidades[modalidad] += 1
                    }

                    const materiasProf = prof.Materia || prof.Materias || prof.materias || []
                    materiasProf.forEach((mat) => {
                        const nombreMateria = typeof mat === 'object' ? mat.nombre : null
                        if (nombreMateria) {
                            conteoMaterias[nombreMateria] = (conteoMaterias[nombreMateria] || 0) + 1
                        }
                    })
                })

                const promedio = listaProfesores.length > 0 
                    ? Math.round(sumaPrecios / listaProfesores.length) 
                    : 0

                setEstadisticas({
                    totalProfesores: totalProf,
                    totalMaterias: totalMat,
                    totalEstudiantes: totalEst,
                    precioPromedio: promedio,
                    modalidades: conteoModalidades,
                    profesoresPorMateria: conteoMaterias
                })
            } catch (err) {
                console.error(err)
                setError('No se pudieron cargar algunas estadísticas del sistema.')
            } finally {
                setCargando(false)
            }
        }

        cargarDatosDashboard()
    }, [])

    const etiquetasMaterias = Object.keys(estadisticas.profesoresPorMateria)
    const valoresMaterias = Object.values(estadisticas.profesoresPorMateria)

    const datosBarrasMaterias = {
        labels: etiquetasMaterias,
        datasets: [
            {
                label: 'Cantidad de profesores',
                data: valoresMaterias,
                backgroundColor: '#244500',
                borderRadius: 6
            }
        ]
    }

    const opcionesBarras = {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false }
        },
        scales: {
            x: {
                beginAtZero: true,
                ticks: { stepSize: 1, precision: 0 }
            }
        }
    }

    const etiquetasModalidades = Object.keys(estadisticas.modalidades)
    const valoresModalidades = Object.values(estadisticas.modalidades)

    const datosTortaModalidad = {
        labels: etiquetasModalidades,
        datasets: [
            {
                label: 'Profesores',
                data: valoresModalidades,
                backgroundColor: ['#244500', '#5c7c2f', '#a3b18a', '#c97b63', '#d4a373'],
                borderWidth: 2,
                borderColor: '#ffffff'
            }
        ]
    }

    const opcionesTorta = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom'
            }
        }
    }

    return (
        <div className="page-container">
            <h2 className="page-title">
                Panel de <span className="highlight">Control</span>
            </h2>

            <p style={{ marginBottom: '32px', color: 'var(--color-text)' }}>
                Resumen general de métricas, estadísticas y accesos rápidos de Profy.
            </p>

            {error && (
                <p role="alert" style={{ color: 'var(--color-terracotta)', marginBottom: '20px' }}>
                    {error}
                </p>
            )}

            {cargando ? (
                <p>Cargando estadísticas...</p>
            ) : (
                <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '32px' }}>
                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-secondary)', textTransform: 'uppercase' }}>Profesores activos</span>
                            <p style={{ fontSize: '36px', fontWeight: '900', color: 'var(--color-primary)', margin: '8px 0 0' }}>{estadisticas.totalProfesores}</p>
                        </div>

                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-secondary)', textTransform: 'uppercase' }}>Materias disponibles</span>
                            <p style={{ fontSize: '36px', fontWeight: '900', color: 'var(--color-primary)', margin: '8px 0 0' }}>{estadisticas.totalMaterias}</p>
                        </div>

                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-secondary)', textTransform: 'uppercase' }}>Estudiantes registrados</span>
                            <p style={{ fontSize: '36px', fontWeight: '900', color: 'var(--color-primary)', margin: '8px 0 0' }}>{estadisticas.totalEstudiantes}</p>
                        </div>

                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-secondary)', textTransform: 'uppercase' }}>Tarifa promedio / hora</span>
                            <p style={{ fontSize: '36px', fontWeight: '900', color: 'var(--color-primary)', margin: '8px 0 0' }}>${estadisticas.precioPromedio}</p>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <h3 style={{ margin: '0 0 20px', color: 'var(--color-primary)', fontSize: '18px' }}>Profesores por Materia</h3>
                            <div style={{ height: `${Math.max(280, etiquetasMaterias.length * 42)}px` }}>
                                {etiquetasMaterias.length > 0 ? (
                                    <Bar data={datosBarrasMaterias} options={opcionesBarras} />
                                ) : (
                                    <p style={{ color: 'var(--color-secondary)' }}>No hay datos de materias para mostrar.</p>
                                )}
                            </div>
                        </div>

                        <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                            <h3 style={{ margin: '0 0 20px', color: 'var(--color-primary)', fontSize: '18px' }}>Distribución por Modalidad</h3>
                            <div style={{ height: '280px' }}>
                                {etiquetasModalidades.length > 0 ? (
                                    <Pie data={datosTortaModalidad} options={opcionesTorta} />
                                ) : (
                                    <p style={{ color: 'var(--color-secondary)' }}>No hay datos de modalidades para mostrar.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div style={{ background: 'var(--color-background)', padding: '24px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)' }}>
                        <h3 style={{ margin: '0 0 8px', color: 'var(--color-primary)', fontSize: '18px' }}>Accesos Rápidos</h3>
                        <p style={{ margin: '0 0 20px', fontSize: '14px', color: 'var(--color-secondary)' }}>
                            Ingresá directamente a los paneles de administración.
                        </p>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
                            <button type="button" className="btn-secundario" onClick={() => onNavegar('Profesores')} style={{ width: '100%', textAlign: 'center' }}>
                                Gestionar Profesores
                            </button>
                            <button type="button" className="btn-secundario" onClick={() => onNavegar('Materias')} style={{ width: '100%', textAlign: 'center' }}>
                                Gestionar Materias
                            </button>
                            <button type="button" className="btn-secundario" onClick={() => onNavegar('Estudiantes')} style={{ width: '100%', textAlign: 'center' }}>
                                Gestionar Estudiantes
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}

export default Dashboard