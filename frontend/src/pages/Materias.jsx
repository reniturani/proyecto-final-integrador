import { useState, useEffect, useCallback } from 'react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import * as XLSX from 'xlsx'

import {
    validarNombreMateria,
    validarMateriaDuplicada,
    mapearFilasMateriasPDF,
    mapearFilasMateriasExcel
} from '../utils/validacionesMaterias'


import {
    obtenerMaterias as obtenerMateriasServicio,
    crearMateria,
    actualizarMateria,
    eliminarMateria as eliminarMateriaServicio
} from '../services/materias'

const obtenerTodasLasMaterias = async ({
    buscar = '',
    orden = 'id_materia',
    direccion = 'ASC'
} = {}) => {
    const limiteConsulta = 100

    const primeraRespuesta = await obtenerMateriasServicio({
        pagina: 1,
        limite: limiteConsulta,
        buscar,
        orden,
        direccion
    })

    const materias = [...(primeraRespuesta.datos || [])]

    const totalRegistros = Number(
        primeraRespuesta.totalRegistros ?? materias.length
    )

    const totalPaginas = Math.ceil(totalRegistros / limiteConsulta)

    for (let pagina = 2; pagina <= totalPaginas; pagina++) {
        const respuesta = await obtenerMateriasServicio({
            pagina,
            limite: limiteConsulta,
            buscar,
            orden,
            direccion
        })

        materias.push(...(respuesta.datos || []))
    }

    return materias
}

function Materias() {
    // estados para los datos y la tabla
    const [cargando, setCargando] = useState(true)

    // estados para paginacion, busqueda y filtros
    const [busqueda, setBusqueda] = useState('')
    const [paginaActual, setPaginaActual] = useState(1)
    const [limite, setLimite] = useState(10)
    const [ordenarPor, setOrdenarPor] = useState('id_materia')
    const [direccionOrden, setDireccionOrden] = useState('ASC')

    // estados para el formulario (crear/editar)
    const [mostrarFormulario, setMostrarFormulario] = useState(false)
    const [materiaEditando, setMateriaEditando] = useState(null)
    const [errorFormulario, setErrorFormulario] = useState('')

    const [formData, setFormData] = useState({
        nombre: '',
        descripcion: ''
    })

    // estados adicionales para manejar los datos localmente
    const [materias, setMaterias] = useState([])
    const [totalRegistros, setTotalRegistros] = useState(0)

    const obtenerMaterias = useCallback(async () => {
        setCargando(true)

        try {
            const respuesta = await obtenerMateriasServicio({
                pagina: paginaActual,
                limite,
                buscar: busqueda,
                orden: ordenarPor,
                direccion: direccionOrden
            })

            setMaterias(respuesta.datos || [])
            setTotalRegistros(respuesta.totalRegistros || 0)
        } catch (error) {
            console.error('Error al cargar materias:', error)
            setMaterias([])
            setTotalRegistros(0)
        } finally {
            setCargando(false)
        }
    }, [paginaActual, limite, busqueda, ordenarPor, direccionOrden])

    useEffect(() => {
        const timer = setTimeout(() => {
            obtenerMaterias()
        }, 300)
        return () => clearTimeout(timer)
    }, [obtenerMaterias])

    // generar PDF profesional
    const exportarPDF = async () => {
        try {
            const listaCompleta = await obtenerTodasLasMaterias({
                buscar: busqueda,
                orden: ordenarPor,
                direccion: direccionOrden
            })

            const doc = new jsPDF()
            
            doc.setFontSize(18)
            doc.setTextColor(36, 69, 0)
            doc.text('Profy - Reporte de Materias', 14, 22)
            
            doc.setFontSize(10)
            doc.setTextColor(100)
            const fecha = new Date().toLocaleDateString('es-AR')
            doc.text(`Generado el: ${fecha}`, 14, 30)

            if (!listaCompleta || listaCompleta.length === 0) {
                doc.text('No hay materias registradas para exportar.', 14, 45)
                doc.save('Profy_Listado_Materias.pdf')
                return
            }

            const columnas = ["ID", "Nombre de la Materia", "Descripción"]
            const filas = mapearFilasMateriasPDF(listaCompleta)

            autoTable(doc, {
                startY: 38,
                head: [columnas],
                body: filas,
                theme: 'grid',
                headStyles: { fillColor: [36, 69, 0] },
                alternateRowStyles: { fillColor: [245, 245, 245] },
                styles: { fontSize: 10, cellPadding: 4 }
            })
            
            doc.save(`Profy_Materias_${fecha.replace(/\//g, '-')}.pdf`)
        } catch (error) {
            console.error('Error al generar PDF:', error)
            alert('Hubo un problema al generar el archivo PDF.')
        }
    }

// generar excel profesional
const exportarExcel = async () => {
        try {
            const listaCompleta = await obtenerTodasLasMaterias({
                buscar: busqueda,
                orden: ordenarPor,
                direccion: direccionOrden
        })


            if (!listaCompleta || listaCompleta.length === 0) {
                alert('No hay materias registradas para exportar.')
                return
            }

            const datosExcel = mapearFilasMateriasExcel(listaCompleta)

            const hoja = XLSX.utils.json_to_sheet(datosExcel)
            hoja['!cols'] = [
                { wch: 6 },  // ID
                { wch: 28 }, // Nombre de la materia
                { wch: 55 }  // Descripcion
            ]

            const libro = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(libro, hoja, 'Materias')

            const fecha = new Date().toLocaleDateString('es-AR')
            XLSX.writeFile(libro, `Profy_Materias_${fecha.replace(/\//g, '-')}.xlsx`)
        } catch (error) {
            console.error('Error al generar Excel:', error)
            alert('Hubo un problema al generar el archivo Excel.')
        }
    }

    // manejo del formulario (abrir y cargar datos)
    const abrirFormularioCrear = () => {
        setMateriaEditando(null)
        setFormData({ nombre: '', descripcion: '' })
        setErrorFormulario('')
        setMostrarFormulario(true)
    }

    const abrirFormularioEditar = (materia) => {
        setMateriaEditando(materia)
        setFormData({
            nombre: materia.nombre || '',
            descripcion: materia.descripcion || ''
        })
        setErrorFormulario('')
        setMostrarFormulario(true)
    }

    // enviar datos al backend (POST / PUT)
    
const guardarMateria = async (e) => {
    e.preventDefault()
    setErrorFormulario('')

    const nombre = formData.nombre.trim()

    // Validar nombre obligatorio.
    if (!nombre) {
        setErrorFormulario('El nombre de la materia es obligatorio.')
        return
    }

    // Validar longitud mínima.
    if (nombre.length < 3) {
        setErrorFormulario('El nombre debe tener al menos 3 caracteres.')
        return
    }

    // Validar caracteres permitidos.
    if (!validarNombreMateria(nombre)) {
        setErrorFormulario('El nombre contiene caracteres inválidos.')
        return
    }

    try {    

        // Consultar todas las materias para detectar duplicados.
        const materiasExistentes = await obtenerTodasLasMaterias({
            buscar: nombre,
            orden: 'nombre',
            direccion: 'ASC'
        })

        if (
            validarMateriaDuplicada(
                nombre,
                materiasExistentes,
                materiaEditando?.id_materia ?? null
            )
        ) {
            setErrorFormulario('Ya existe una materia con ese nombre.')
            return
        }

        const datosMateria = {
            ...formData,
            nombre
        }

        if (materiaEditando) {
            await actualizarMateria(
                materiaEditando.id_materia,
                datosMateria
            )
        } else {
            await crearMateria(datosMateria)
        }

        setMostrarFormulario(false)
        await obtenerMaterias()

    } catch (err) {
        setErrorFormulario(err.message)
    }
}
    // eliminar (DELETE)
    const eliminarMateria = async (id) => {
        if (!window.confirm('¿Estás segura de que querés eliminar esta materia de forma permanente?')) return

        try {
            await eliminarMateriaServicio(id)
            await obtenerMaterias()
        } catch (err) {
            alert(err.message)
        }
    }


    return (
        <div className="page-container">
            <h2 className="page-title">Gestión de <span className="highlight">Materias</span></h2>
            <p style={{ marginBottom: '24px', color: 'var(--color-text)' }}>Administración y control total de las materias disponibles en la plataforma.</p>

            {/* herramientas y filtros */}
            <div style={{ background: 'var(--color-background)', padding: '20px', borderRadius: 'var(--radius-card)', border: '1px solid var(--color-border)', marginBottom: '24px' }}>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', marginBottom: '16px' }}>
                    {/* Búsqueda por texto */}
                    <div style={{ flex: '1', minWidth: '200px' }}>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>Buscar materia</label>
                        <input 
                            type="text" 
                            placeholder="Ej: Matemática, Historia..." 
                            value={busqueda}
                            onChange={(e) => { setBusqueda(e.target.value); setPaginaActual(1); }}
                            style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--color-border)' }}
                        />
                    </div>

                    {/* ordenamiento */}
                    <div style={{ flex: '1', minWidth: '150px' }}>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>Ordenar por</label>
                        <select 
                            value={ordenarPor} 
                            onChange={(e) => setOrdenarPor(e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--color-border)' }}
                        >
                            <option value="id_materia">ID de Materia</option>
                            <option value="nombre">Nombre</option>
                        </select>
                    </div>

                    <div style={{ flex: '1', minWidth: '150px' }}>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' }}>Dirección</label>
                        <select 
                            value={direccionOrden} 
                            onChange={(e) => setDireccionOrden(e.target.value)}
                            style={{ width: '100%', padding: '8px 12px', borderRadius: '4px', border: '1px solid var(--color-border)' }}
                        >
                            <option value="ASC">Ascendente</option>
                            <option value="DESC">Descendente</option>
                        </select>
                    </div>
                </div>

                {/* paginacion y botones */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid var(--color-border)', paddingTop: '16px', flexWrap: 'wrap', gap: '16px' }}>
                    
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Mostrar:</label>
                        <select 
                            value={limite} 
                            onChange={(e) => { setLimite(Number(e.target.value)); setPaginaActual(1); }}
                            style={{ padding: '6px 12px', borderRadius: '4px', border: '1px solid var(--color-border)' }}
                        >
                            <option value={5}>5 registros</option>
                            <option value={10}>10 registros</option>
                            <option value={20}>20 registros</option>
                        </select>
                        <span style={{ fontSize: '14px', color: 'var(--color-secondary)' }}>
                            (Total: {totalRegistros} encontrados)
                        </span>
                    </div>

                    <div style={{ display: 'flex', gap: '10px' }}>
                        <button onClick={exportarPDF} style={{ padding: '10px 16px', borderRadius: 'var(--radius-button)', border: '1px solid var(--color-border)', background: 'white', cursor: 'pointer', fontWeight: 'bold' }}>
                            Descargar PDF
                        </button>
                        <button onClick={exportarExcel} style={{ padding: '10px 16px', borderRadius: 'var(--radius-button)', border: '1px solid var(--color-border)', background: 'white', cursor: 'pointer', fontWeight: 'bold' }}>
                            Descargar Excel
                        </button>
                        <button onClick={abrirFormularioCrear} className="btn-primario">
                            + Nuevo Registro
                        </button>
                    </div>
                </div>
            </div>

            {/* tabla de registros */}
            <div style={{ overflowX: 'auto', background: 'var(--color-background)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-card)', padding: '16px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' }}>
                    <thead>
                        <tr style={{ borderBottom: '2px solid var(--color-border)' }}>
                            <th style={{ padding: '12px', color: 'var(--color-secondary)' }}>ID</th>
                            <th style={{ padding: '12px', color: 'var(--color-secondary)' }}>Materia</th>
                            <th style={{ padding: '12px', color: 'var(--color-secondary)' }}>Descripción</th>
                            <th style={{ padding: '12px', color: 'var(--color-secondary)' }}>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cargando ? (
                            <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>Sincronizando con la base de datos...</td></tr>
                        ) : materias.length > 0 ? (
                            materias.map((mat) => (
                                <tr key={mat.id_materia} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                    <td style={{ padding: '12px' }}>#{mat.id_materia}</td>
                                    <td style={{ padding: '12px', fontWeight: 'bold' }}>{mat.nombre}</td>
                                    <td style={{ padding: '12px', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {mat.descripcion || <span style={{color: '#999'}}>Sin descripción</span>}
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        <button onClick={() => abrirFormularioEditar(mat)} style={{ marginRight: '12px', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 'bold', textDecoration: 'underline' }}>Editar</button>
                                        <button onClick={() => eliminarMateria(mat.id_materia)} style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'var(--color-terracotta)', fontWeight: 'bold', textDecoration: 'underline' }}>Eliminar</button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan="4" style={{ textAlign: 'center', padding: '32px' }}>No hay registros que coincidan con la búsqueda.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* controles de pagina */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '24px', gap: '16px' }}>
                <button 
                    disabled={paginaActual === 1}
                    onClick={() => setPaginaActual(paginaActual - 1)}
                    style={{ padding: '8px 16px', borderRadius: 'var(--radius-button)', border: '1px solid var(--color-border)', cursor: paginaActual === 1 ? 'not-allowed' : 'pointer', background: 'white' }}
                >
                    Página Anterior
                </button>
                <span style={{ fontWeight: 'bold' }}>
                    Página {paginaActual} de {Math.max(1, Math.ceil(totalRegistros / limite))}
                </span>
                <button 
                    disabled={paginaActual >= Math.ceil(totalRegistros / limite)}
                    onClick={() => setPaginaActual(paginaActual + 1)}
                    style={{ padding: '8px 16px', borderRadius: 'var(--radius-button)', border: '1px solid var(--color-border)', cursor: paginaActual >= Math.ceil(totalRegistros / limite) ? 'not-allowed' : 'pointer', background: 'white' }}
                >
                    Página Siguiente
                </button>
            </div>

            {/* ventana de edicion modal */}
            {mostrarFormulario && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, overflowY: 'auto', padding: '20px' }}>
                    <div style={{ background: 'white', padding: '32px', borderRadius: 'var(--radius-card)', width: '100%', maxWidth: '500px', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
                        
                        <h3 style={{ marginTop: 0, borderBottom: '2px solid var(--color-border)', paddingBottom: '12px', marginBottom: '20px' }}>
                            {materiaEditando ? 'Visualización y Edición de Materia' : 'Alta de Nueva Materia'}
                        </h3>
                        
                        {errorFormulario && (
                            <div style={{ color: 'var(--color-terracotta)', background: '#ffe9e9', padding: '12px', borderRadius: '6px', fontSize: '14px', marginBottom: '20px', border: '1px solid var(--color-terracotta)' }}>
                                {errorFormulario}
                            </div>
                        )}

                        <form onSubmit={guardarMateria} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            
                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Nombre de la Materia</label>
                                <input 
                                    type="text" 
                                    value={formData.nombre} 
                                    onChange={(e) => setFormData({...formData, nombre: e.target.value})} 
                                    required 
                                    placeholder="Ej: Análisis Matemático I"
                                    style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box' }} 
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '4px' }}>Descripción</label>
                                <textarea 
                                    rows="4" 
                                    value={formData.descripcion} 
                                    onChange={(e) => setFormData({...formData, descripcion: e.target.value})} 
                                    placeholder="Agregá detalles o el enfoque de la materia..."
                                    style={{ width: '100%', padding: '10px', borderRadius: '4px', border: '1px solid #ccc', boxSizing: 'border-box', resize: 'vertical' }} 
                                />
                            </div>

                            {/* Botones del formulario */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                                <button type="button" onClick={() => setMostrarFormulario(false)} style={{ padding: '10px 20px', borderRadius: 'var(--radius-button)', border: '1px solid var(--color-border)', cursor: 'pointer', background: '#f5f5f5', fontWeight: 'bold' }}>
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-primario" style={{ padding: '10px 24px' }}>
                                    {materiaEditando ? 'Actualizar Registro' : 'Confirmar Alta'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    )
}

export default Materias