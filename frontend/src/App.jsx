import { useState, useEffect } from 'react'
import { apiFetch } from './services/api'
import Navbar from './components/Navbar'
import Bienvenida from './pages/Bienvenida.jsx' 
import Login from './pages/Login'
import Aprender from './pages/Aprender'
import MiPerfil from './pages/Miperfil'
import PerfilProfesor from './pages/PerfilProfesor.jsx'
import Profesores from './pages/Profesores'
import Materias from './pages/Materias'
import Estudiantes from './pages/Estudiantes'
import RegistroEstudiante from './pages/RegistroEstudiante.jsx' 
import RegistroProfesor from './pages/RegistroProfesor.jsx'
import QuienesSomos from './pages/QuienesSomos'
import Footer from './components/Footer'
import RecuperarPassword from './pages/RecuperarPassword'
import RestablecerPassword from './pages/RestablecerPassword'
import Dashboard from './pages/Dashboard.jsx'
import './App.css'
import './styles/registros.css';
import './styles/perfiles.css';

const obtenerResetTokenInicial = () => {
  const params = new URLSearchParams(window.location.search)
  return params.get('resetToken') || ''
}

function App() {
const [paginaActual, setPaginaActual] = useState(() =>
  obtenerResetTokenInicial() ? 'Restablecer contraseña' : 'Bienvenida'
)
const [menuAbierto, setMenuAbierto] = useState(false)
const [perfilActual, setPerfilActual] = useState(null)
const [tokenRecuperacion, setTokenRecuperacion] = useState(obtenerResetTokenInicial)
const [mensajeVerificacion, setMensajeVerificacion] = useState('')

useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  const verifyToken = params.get('verifyToken')

  if (params.get('resetToken')) return

  if (verifyToken) {
    params.delete('verifyToken')
    const nuevaUrl = `/${window.location.pathname
      .replace(/^\/+/, '')
      .replace(/\/+$/, '')}${
        params.toString() ? `?${params.toString()}` : ''
      }${window.location.hash}`

    window.history.replaceState({}, '', nuevaUrl)

    apiFetch('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token: verifyToken })
    })
      .then((datos) => {
        const msg = datos.mensaje || '¡Cuenta verificada con éxito!'
        setMensajeVerificacion(msg)
        setPaginaActual('Login')
        localStorage.setItem('cuentaVerificada', JSON.stringify({ mensaje: msg, ts: Date.now() }))
      })
      .catch((err) => {
        setMensajeVerificacion(err.message || 'No se pudo verificar la cuenta.')
        setPaginaActual('Login')
      })
  }
}, [])

const cargarPerfil = async () => {
    const token = localStorage.getItem('token')
    const rol = localStorage.getItem('usuarioRol')
    const id = localStorage.getItem('usuarioId')

    if (!token || !rol || !id) return

    try {
      if (rol === 'estudiante') {
      const perfil = await apiFetch(`/api/estudiantes/${id}`)

      return {
        ...perfil,
        rol: 'estudiante',
        materias: Array.isArray(perfil.materias)
          ? perfil.materias
          : [],
        presentacion: perfil.presentacion || ''
      }
    }

      if (rol === 'profesor') {
        const [perfil, respuestaMaterias] = await Promise.all([
          apiFetch(`/api/profesores/${id}`),
          apiFetch(`/api/profesores/${id}/materias?pagina=1&limite=100`)
        ])

        return({
          ...perfil,
          rol: 'profesor',
          presentacion: perfil.descripcion || '',
          materias: (respuestaMaterias.materias || [])
            .map(materia => materia.id_materia),

          formacion: perfil.formacion || {
            universitario: {
              seleccionado: false,
              titulo: '',
              institucion: ''
            },
            terciario: {
              seleccionado: false,
              titulo: '',
              institucion: ''
            },
            cursos: {
              seleccionado: false,
              titulo: '',
              institucion: ''
            }
          },
          tieneExperiencia: perfil.tiene_experiencia ?? null,
          detalleExperiencia: perfil.detalle_experiencia || ''
        })
      }
    } catch (error) {
      console.error('Error al recuperar el perfil:', error)
      return null
  }
  }

  useEffect(() => {
    cargarPerfil().then((perfil) => {
      if (perfil) setPerfilActual(perfil)
    })
  }, [])

  useEffect(() => {
    const sincronizarPestanas = (e) => {
      // 1. Si se verificó el mail en otra pestaña
      if (e.key === 'cuentaVerificada' && e.newValue) {
        try {
          const { mensaje } = JSON.parse(e.newValue)
          setMensajeVerificacion(mensaje)
          if (!localStorage.getItem('token')) {
            setPaginaActual('Login')
          }
        } catch {
          // ignorar si el JSON no es válido
        }
        return
      }

      // 2. Si se inició o cerró sesión en otra pestaña
      if (e.key === 'token' || e.key === 'usuarioId') {
        setTimeout(() => {
          const token = localStorage.getItem('token')
          const rol = localStorage.getItem('usuarioRol')

          if (!token) {
            setPerfilActual(null)
            setPaginaActual('Bienvenida')
            return
          }

          setMensajeVerificacion('')
          if (rol === 'administrador') {
            setPaginaActual('Estadísticas')
          } else {
            cargarPerfil().then((perfil) => {
              if (perfil) setPerfilActual(perfil)
            })
            setPaginaActual('Aprender')
          }
        }, 50)
      }
    }

    window.addEventListener('storage', sincronizarPestanas)
    return () => window.removeEventListener('storage', sincronizarPestanas)
  }, [])

  const manejarNavegacion = (pagina, datos) => {
  const rol = localStorage.getItem('usuarioRol')

  const paginasSoloAdministrador = [
    'Profesores',
    'Materias',
    'Estudiantes',
    'Estadísticas'
  ]

  // Solo el administrador puede entrar a estas secciones.
  if (
    paginasSoloAdministrador.includes(pagina) &&
    rol !== 'administrador'
  ) {
    setPaginaActual(rol ? 'Aprender' : 'Bienvenida')
    return
  }

  // El perfil es exclusivo de estudiantes y profesores.
  if (pagina === 'Mi perfil') {
    if (!rol) {
      setPaginaActual('Login')
      return
    }

    if (rol === 'administrador') {
      setPaginaActual('Estadísticas')
      return
    }

    if (datos) {
      setPerfilActual(datos)
    }
  }

  setPaginaActual(pagina)
}

  const actualizarPerfil = (nuevosDatos) => {
    setPerfilActual(nuevosDatos)
  }

  const esAdministrador =
  localStorage.getItem('usuarioRol') === 'administrador'

  return (
    <div className={menuAbierto ? 'app menu-abierto' : 'app'}>
      <Navbar
        onNavegar={manejarNavegacion}
        menuAbierto={menuAbierto}
        setMenuAbierto={setMenuAbierto}
      />

      <div className="contenido-principal">
        {paginaActual === 'Bienvenida' && <Bienvenida onNavegar={setPaginaActual} />}
        {paginaActual === 'Login' && <Login onNavegar={manejarNavegacion} mensajeVerificacion={mensajeVerificacion} />}
        {paginaActual === 'Quiénes somos' && <QuienesSomos />}
        
        {paginaActual === 'Registro Profesor' && (
          <RegistroProfesor onNavegar={manejarNavegacion} />
        )}

        {paginaActual === 'Registro Estudiante' && (
          <RegistroEstudiante onNavegar={manejarNavegacion} />
        )}

        {paginaActual === 'Recuperar contraseña' && (<RecuperarPassword onNavegar={setPaginaActual} setTokenRecuperacion={setTokenRecuperacion}/>)}       
        {paginaActual === 'Restablecer contraseña' && (<RestablecerPassword onNavegar={setPaginaActual} tokenRecuperacion={tokenRecuperacion}/>)}  
        {paginaActual === 'Aprender' && (<Aprender perfilActual={perfilActual}/>)} 
        {paginaActual === 'Mi perfil' && perfilActual?.rol === 'estudiante' && (<MiPerfil perfilInicial={perfilActual} actualizarPerfil={actualizarPerfil}/>)}
        {paginaActual === 'Mi perfil' && perfilActual?.rol === 'profesor' && (<PerfilProfesor perfilInicial={perfilActual} actualizarPerfil={actualizarPerfil}/>)}    
        
        {paginaActual === 'Estadísticas' && esAdministrador && (<Dashboard onNavegar={manejarNavegacion} />)}
        {paginaActual === 'Profesores' && esAdministrador && (<Profesores />)}
        {paginaActual === 'Materias' && esAdministrador && (<Materias />)}
        {paginaActual === 'Estudiantes' && esAdministrador && (<Estudiantes />)}
        <Footer onNavegar={setPaginaActual} />
      </div>
    </div>
  )
}

export default App