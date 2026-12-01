import { useState, useEffect } from 'react'
import { obtenerMaterias } from '../services/materias'
import { crearEstudiante } from '../services/estudiantes'

function RegistroEstudiante({ onNavegar }) {
  const [formulario, setFormulario] = useState({
    nombre: '',
    apellido: '',
    email: '',
    password: '',
    confirmarPassword: '',
    materias:[],
    presentacion: '',
  })
  const formatearNombre = (texto) => {
  return texto
    .trim()
    .toLowerCase()
    .replace(/\b\p{L}/gu, (letra) => letra.toUpperCase())
}
  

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

  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')

  const manejarCambio = (e) => {
    const { name, value } = e.target

    setFormulario((previo) => ({
      ...previo,
      [name]: value
    }))
  }

  const manejarEnvio = async (e) => {
    e.preventDefault()
    setError('')
    setMensaje('')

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
        setError('El nombre y apellido no son válidos.')
        return
    }

    if (formulario.materias.length === 0) {
        setError('Tenés que seleccionar al menos una materia.')
        return
    }

    const presentacion = formulario.presentacion.trim()

    const textoPresentacion = presentacion.toLowerCase()

    const expresionesProfesor = [
        'soy profesor', 'soy profesora', 'soy docente',
        'soy tutor', 'soy tutora', 'doy clases',
        'dicto clases', 'enseño', 'mi metodología de enseñanza',
        'mi experiencia docente', 'experiencia como profesor',
        'experiencia como profesora', 'mis alumnos', 'mis estudiantes'
    ]

    if (expresionesProfesor.some(expresion =>
        textoPresentacion.includes(expresion)
    )) {
        setError('La presentación debe describir tu perfil como estudiante.')
        return
    }

    if (presentacion.length < 30 || presentacion.length > 500) {
        setError('La presentación debe tener entre 30 y 500 caracteres.')
        return
    }

    if (!/[a-zA-ZáéíóúÁÉÍÓÚñÑ]/.test(presentacion)) {
        setError('La presentación debe contener texto válido.')
        return
    }

    if (/(.)\1{5,}/i.test(presentacion.replace(/\s/g, ''))) {
        setError('La presentación contiene demasiados caracteres repetidos.')
        return
    }

    const palabrasPresentacion =
        presentacion.match(/[a-záéíóúüñ]+/gi) || []

    const conectoresCortos = ['a', 'y', 'o', 'e', 'u']
    const abreviaturasPermitidas = ['sql', 'html', 'css', 'pc', 'etc']

    const palabrasInvalidas = palabrasPresentacion.filter(palabra => {
        const palabraNormalizada = palabra.toLowerCase()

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
        setError('La presentación debe contener al menos 5 palabras y estar redactada correctamente.')
        return
    }

    if (formulario.password.length < 8) {
        setError('La contraseña debe tener al menos 8 caracteres.')
        return
    }

    if (formulario.password !== formulario.confirmarPassword) {
        setError('Las contraseñas no coinciden.')
        return
    }

    setCargando(true)

    try {
        const respuesta = await crearEstudiante({
            nombre: formatearNombre(nombre),
            apellido: formatearNombre(apellido),
            email: formulario.email.trim().toLowerCase(),
            password: formulario.password
        })

        setMensaje(
            respuesta.mensaje + '. Ya podés iniciar sesión.'
        )

        setFormulario({
            nombre: '',
            apellido: '',
            email: '',
            password: '',
            confirmarPassword: '',
            materias: [],
            presentacion: ''
        })

    } catch (error) {
        setError(error.message || 'No se pudo registrar el estudiante.')
    } finally {
        setCargando(false)
    }
}

    // Compartimos los datos del estudiante con App.jsx.
    // No enviamos la contraseña al perfil.
    
    localStorage.setItem('usuarioRol', 'estudiante')
    
    onNavegar('Mi perfil', {
    nombre: formatearNombre(formulario.nombre),
    apellido: formatearNombre(formulario.apellido),
    email: formulario.email.trim().toLowerCase(),
    materias: formulario.materias,
    presentacion: formulario.presentacion.trim(),
    rol: 'estudiante'
})
  }

  return (
    <div className="registro-pagina">
      <div className="registro-tarjeta registro-tarjeta-profesor">
        <h1 className="registro-titulo">
          Crear cuenta de estudiante
        </h1>

        <p className="registro-descripcion">
          Registrate para comenzar tu camino de aprendizaje.
        </p>

        <form
          className="registro-formulario"
          onSubmit={manejarEnvio}
        >
          <div className="registro-campo">
            <label htmlFor="nombre">Nombre</label>
            <input
              id="nombre"
              name="nombre"
              value={formulario.nombre}
              onChange={manejarCambio}
              placeholder="Tu nombre"
              autoComplete="given-name"
              required
            />
          </div>

          <div className="registro-campo">
            <label htmlFor="apellido">Apellido</label>
            <input
              id="apellido"
              name="apellido"
              value={formulario.apellido}
              onChange={manejarCambio}
              placeholder="Tu apellido"
              autoComplete="family-name"
              required
            />
          </div>

          <div className="registro-campo">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              name="email"
              type="email"
              value={formulario.email}
              onChange={manejarCambio}
              placeholder="ejemplo@correo.com"
              autoComplete="email"
              required
            />
          </div>

        <div className="registro-campo registro-campo-completo">
  <label>Materias que te interesa aprender</label>

  <div className="registro-materias">
    {materiasDisponibles.map((materia) => (
      <label key={materia.id_materia}>
        <input
          type="checkbox"
          checked={formulario.materias.includes(materia.id_materia)}
          onChange={(e) => {
            const id = materia.id_materia

            setFormulario((previo) => ({
              ...previo,
              materias: e.target.checked
                ? [...previo.materias, id]
                : previo.materias.filter((m) => m !== id)
            }))
          }}
        />

        {materia.nombre}
      </label>
    ))}
  </div>
</div>

<div className="registro-campo registro-campo-completo">
  <label htmlFor="presentacion">
    Sobre mí
  </label>

  <textarea
    id="presentacion"
    name="presentacion"
    value={formulario.presentacion}
    onChange={manejarCambio}
    placeholder="Contanos sobre tus intereses y objetivos de aprendizaje."
    rows={4}
  />
</div>

          <div className="registro-campo">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              name="password"
              type="password"
              value={formulario.password}
              onChange={manejarCambio}
              placeholder="Mínimo 8 caracteres"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <div className="registro-campo">
            <label htmlFor="confirmarPassword">
              Confirmar contraseña
            </label>
            <input
              id="confirmarPassword"
              name="confirmarPassword"
              type="password"
              value={formulario.confirmarPassword}
              onChange={manejarCambio}
              placeholder="Repetí tu contraseña"
              autoComplete="new-password"
              required
            />
          </div>

          {error && (
            <p className="registro-error" role="alert">
              {error}
            </p>
          )}

          {mensaje && (
            <p className="registro-exito" role="status">
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            className="btn-primario registro-boton"
            disabled={cargando}
          >
            {cargando ? 'Registrando...' : 'Crear cuenta'}
          </button>

          <p className="registro-pie">
            ¿Ya tenés una cuenta?{' '}
            <button
              type="button"
              className="registro-enlace"
              onClick={() => onNavegar('Login')}
            >
              Iniciar sesión
            </button>
          </p>
        </form>
      </div>
    </div>
  )


export default RegistroEstudiante