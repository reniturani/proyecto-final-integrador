import { useEffect, useState } from 'react'
import { obtenerMaterias } from '../services/materias'
import { actualizarEstudiante } from '../services/estudiantes'

function MiPerfil({ perfilInicial, actualizarPerfil }) {
  const [editando, setEditando] = useState(false)
  const [mensaje, setMensaje] = useState('')

  const formatearNombre = (texto) => {
    return texto
        .trim()
        .toLocaleLowerCase('es-AR')
        .replace(
            /(^|[\s'-])\p{L}/gu,
            coincidencia => coincidencia.toLocaleUpperCase('es-AR')
        )
}

  const [perfil, setPerfil] = useState(() => ({
    nombre: perfilInicial?.nombre || '',
    apellido: perfilInicial?.apellido || '',
    email: perfilInicial?.email || '',
    materias: perfilInicial?.materias || '',
    modalidad: perfilInicial?.modalidad || '',
      rol: perfilInicial?.rol || 'estudiante',
      formacion: perfilInicial?.formacion || {},
    presentacion: perfilInicial?.presentacion || ''
  }))
  const [materiasDisponibles, setMateriasDisponibles] = useState([])
  useEffect(() => {
    async function cargarMaterias() {
        try {
            const respuesta = await obtenerMaterias({
                pagina: 1,
                limite: 100
            })
            setMateriasDisponibles(respuesta.datos || [])
        } catch (error) {
            console.error('Error al cargar materias:', error)
        }
    }

    cargarMaterias()
}, [])


  const [formulario, setFormulario] = useState(perfil)

  const manejarCambio = (e) => {
    const { name, value } = e.target

    setFormulario((previo) => ({
      ...previo,
      [name]: value
    }))
  }

  const guardarCambios = async (e) => {
    e.preventDefault()

    // Validar nombre y apellido
const nombre = formulario.nombre.trim()
const apellido = formulario.apellido.trim()

const validarNombre = (texto) => {
    const valor = texto.trim()
    const compacto = valor.replace(/[\s'-]/g, '').toLowerCase()

    const datosInvalidos = [
        'aa', 'abc', 'asdf', 'qwerty',
        'test', 'nombre', 'apellido', 'usuario', 'admin'
    ]

    return (
        valor.length >= 2 &&
        valor.length <= 40 &&
        /^[\p{L}]+(?:[ '-][\p{L}]+)*$/u.test(valor) &&
        !datosInvalidos.includes(compacto) &&
        !/(.)\1{2,}/i.test(compacto)
    )
}

if (!validarNombre(nombre) || !validarNombre(apellido)) {
    setMensaje('El nombre y apellido no son válidos.')
    return
}

// Validar email
const email = formulario.email.trim().toLowerCase()

if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    setMensaje('Ingresá un correo electrónico válido.')
    return
}

// Proteger el correo de la cuenta de demostración
if (
    perfilInicial?.id_estudiante === 13 &&
    email !== 'estudiante.prueba@profy.com'
) {
    setMensaje('El correo de la cuenta de demostración no se puede modificar.')
    return
}

  // Validar presentación del estudiante
const presentacion = formulario.presentacion.trim()
const textoPresentacion = presentacion.toLowerCase()

const expresionesProfesor = [
    'soy profesor',
    'soy profesora',
    'soy docente',
    'soy tutor',
    'soy tutora',
    'doy clases',
    'dicto clases',
    'enseño',
    'mi metodología de enseñanza',
    'mi experiencia docente',
    'experiencia como profesor',
    'experiencia como profesora',
    'mis alumnos',
    'mis estudiantes'
]

if (expresionesProfesor.some(expresion =>
    textoPresentacion.includes(expresion)
)) {
    setMensaje('La presentación debe describir tu perfil como estudiante, tus intereses y tus objetivos de aprendizaje.')
    return
}

if (presentacion.length < 30) {
    setMensaje('La presentación debe tener al menos 30 caracteres.')
    return
}

if (presentacion.length > 500) {
    setMensaje('La presentación no puede superar los 500 caracteres.')
    return
}

if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(presentacion)) {
    setMensaje('La presentación debe contener texto válido.')
    return
}

if (/(.)\1{5,}/i.test(presentacion.replace(/\s/g, ''))) {
    setMensaje('La presentación contiene demasiados caracteres repetidos.')
    return
}
// Evitar presentaciones con texto sin sentido
const palabrasPresentacion =
    presentacion.match(/[a-záéíóúüñ]+/gi) || []

const conectoresCortos = ['a', 'y', 'o', 'e', 'u']

const abreviaturasPermitidas = ['sql', 'html', 'css', 'pc', 'etc']

const palabrasInvalidas = palabrasPresentacion.filter(palabra => {
    const palabraNormalizada = palabra.toLowerCase()

    // Permitir conectores cortos
    if (conectoresCortos.includes(palabraNormalizada)) {
        return false
    }

    const sinVocal = !/[aeiouáéíóúü]/i.test(palabra)

    const consonantesExcesivas =
        /[bcdfghjklmnñpqrstvwxyz]{5,}/i.test(palabra)

    return (
        palabra.length === 1 ||
        (sinVocal && !abreviaturasPermitidas.includes(palabraNormalizada)) ||
        consonantesExcesivas
    )
})

if (palabrasPresentacion.length < 5 || palabrasInvalidas.length > 0) {
    setMensaje('La presentación debe contener al menos 5 palabras y estar redactada con texto comprensible.')
    return
}

  // Validar materias seleccionadas

const materiasSeleccionadas = Array.isArray(formulario.materias)
    ? formulario.materias
    : []

    if (materiasSeleccionadas.length === 0) {
    setMensaje('Tenés que seleccionar al menos una materia que te interese aprender.')
    return
}

const materiasNumericas = materiasSeleccionadas.map(Number)

const materiasDuplicadas =
    new Set(materiasNumericas).size !== materiasNumericas.length

const materiasInvalidas = materiasNumericas.some(id =>
    !Number.isInteger(id) ||
    id <= 0 ||
    !materiasDisponibles.some(
        materia => Number(materia.id_materia) === id
    )
)

if (materiasDuplicadas) {
    setMensaje('No podés seleccionar una misma materia más de una vez.')
    return
}

if (materiasInvalidas) {
    setMensaje('Hay materias seleccionadas que no son válidas.')
    return
}
    const nuevosDatos = {
    ...formulario,
    nombre: formatearNombre(nombre),
    apellido: formatearNombre(apellido),
    email
}

const estudianteId = perfilInicial?.id_estudiante

if (!estudianteId) {
    setMensaje('No se pudo identificar tu cuenta. Iniciá sesión nuevamente.')
    return
}

try {
    const respuesta = await actualizarEstudiante(estudianteId, {
    nombre: nuevosDatos.nombre,
    apellido: nuevosDatos.apellido,
    email: nuevosDatos.email,
    presentacion: nuevosDatos.presentacion.trim(),
    materias: nuevosDatos.materias.map(Number)
})

    const datosActualizados = {
        ...nuevosDatos,
        ...(respuesta.datos || {})
    }

    setPerfil(datosActualizados)
    setFormulario(datosActualizados)
    actualizarPerfil(datosActualizados)

    setEditando(false)
    setMensaje(respuesta.mensaje || '¡Perfil actualizado correctamente!')

} catch (error) {
    setMensaje(error.message || 'No se pudieron guardar los cambios.')
}

}

  const cancelarEdicion = () => {
    setFormulario({ ...perfil })
    setEditando(false)
    setMensaje('')
  }

  const iniciales = (
    `${perfil.nombre.charAt(0)}${perfil.apellido.charAt(0)}`
  ).toUpperCase()

  return (
    <div className="perfil-pagina">
      <div className="perfil-contenedor">
        <header className="perfil-encabezado">
          <div>
            <span className="perfil-etiqueta">MI CUENTA</span>

            <h1 className="perfil-titulo">Mi perfil</h1>

            <p className="perfil-subtitulo">
              Administrá tu información personal y tus intereses de aprendizaje.
            </p>
          </div>

          {!editando && (
            <button
              type="button"
              className="btn-primario perfil-editar-btn"
              onClick={() => {
                setFormulario({ ...perfil })
                setEditando(true)
                setMensaje('')
              }}
            >
              Editar perfil
            </button>
          )}
        </header>

        {mensaje && (
          <p className="perfil-mensaje" role="status">
            {mensaje}
          </p>
        )}

        <section className="perfil-tarjeta">
          <div className="perfil-resumen">
            <div className="perfil-avatar">
              {iniciales || '?'}
            </div>

            <div className="perfil-resumen-info">
              <h2>
                {perfil.nombre} {perfil.apellido}
              </h2>

              <p>{perfil.email}</p>

              <span className="perfil-rol">{perfil.rol === 'profesor' ? 'Profesor' : 'Estudiante'}</span>
            </div>
          </div>

          <div className="perfil-separador" />

          <form
            className="perfil-formulario"
            onSubmit={guardarCambios}
          >
            <h3>Información personal</h3>

            <div className="perfil-grid">
              <div className="registro-campo">
                <label htmlFor="perfil-nombre">Nombre</label>

                <input
                  id="perfil-nombre"
                  name="nombre"
                  value={formulario.nombre}
                  onChange={manejarCambio}
                  disabled={!editando}
                  required
                />
              </div>

              <div className="registro-campo">
                <label htmlFor="perfil-apellido">Apellido</label>

                <input
                  id="perfil-apellido"
                  name="apellido"
                  value={formulario.apellido}
                  onChange={manejarCambio}
                  disabled={!editando}
                  required
                />
              </div>

              <div className="registro-campo perfil-campo-completo">
                <label htmlFor="perfil-email">
                  Correo electrónico
                </label>

                <input
                  id="perfil-email"
                  name="email"
                  type="email"
                  value={formulario.email}
                  onChange={manejarCambio}
                  disabled={!editando}
                  required
                />
              </div>

              <div className="registro-campo perfil-campo-completo">
    <label htmlFor="perfil-materias">
        {perfil.rol === 'profesor'
            ? 'Materias que enseñás'
            : 'Materias que te interesa aprender'}
    </label>

    {editando ? (
        <div className="registro-materias">
            {materiasDisponibles.map((materia) => (
                <label key={materia.id_materia}>
                    <input
                        type="checkbox"
                        checked={
                            (Array.isArray(formulario.materias)
                                ? formulario.materias
                                : []
                            ).some(
                                (id) => Number(id) === Number(materia.id_materia)
                            )
                        }
                        onChange={(e) => {
                            const id = materia.id_materia

                            setFormulario((previo) => {
                                const materiasActuales = Array.isArray(previo.materias)
                                    ? previo.materias
                                    : []

                                return {
                                    ...previo,
                                    materias: e.target.checked
                                        ? [...materiasActuales, id]
                                        : materiasActuales.filter(
                                            (m) => Number(m) !== Number(id)
                                        )
                                }
                            })
                        }}
                    />
                    {materia.nombre}
                </label>
            ))}
        </div>
    ) : (
        <p>
            {(Array.isArray(perfil.materias)
                ? perfil.materias
                : []
            )
                .map((id) =>
                    materiasDisponibles.find(
                        (materia) =>
                            Number(materia.id_materia) === Number(id)
                    )?.nombre
                )
                .filter(Boolean)
                .join(', ')}
        </p>
    )}
</div> 
{perfil.rol === 'profesor' && (
    <div className="registro-campo perfil-campo-completo">
        <h3>Formación académica</h3>

        {['universitario', 'terciario', 'cursos'].map((tipo) => {
            const formacion = formulario.formacion?.[tipo]

            if (!formacion?.seleccionado) return null

            return (
                <div key={tipo} className="perfil-formacion-item">
                    <strong>
                        {tipo === 'universitario'
                            ? 'Formación universitaria'
                            : tipo === 'terciario'
                                ? 'Formación terciaria'
                                : 'Cursos realizados'}
                    </strong>

                    <p>{formacion.titulo}</p>

                    {formacion.carrera && (
                        <p>Carrera: {formacion.carrera}</p>
                    )}

                    {formacion.institucion && (
                        <p>Institución: {formacion.institucion}</p>
                    )}
                </div>
            )
        })}
    </div>
)}
              <div className="registro-campo perfil-campo-completo">
                <label htmlFor="perfil-presentacion">
    {perfil.rol === 'profesor'
        ? 'Presentación profesional'
        : 'Sobre mí'}
</label>

                <textarea
                  id="perfil-presentacion"
                  name="presentacion"
                  value={formulario.presentacion}
                  onChange={manejarCambio}
                  disabled={!editando}
                  rows={4}
                  placeholder="Contanos sobre tus intereses y objetivos."
                />
              </div>
            </div>

            {editando && (
              <div className="perfil-acciones">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={cancelarEdicion}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn-primario"
                >
                  Guardar cambios
                </button>
              </div>
            )}
          </form>
        </section>

        <p className="perfil-nota">
          Los cambios se mantienen temporalmente mientras la aplicación
          está abierta. Todavía no se guardan permanentemente.
        </p>
      </div>
    </div>
  )
}

export default MiPerfil