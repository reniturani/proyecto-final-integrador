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


function App() {
  const [paginaActual, setPaginaActual] = useState('Bienvenida')
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [perfilActual, setPerfilActual] = useState(null)
  const [tokenRecuperacion, setTokenRecuperacion] = useState('')
  const [perfilCargando, setPerfilCargando] = useState(false)

useEffect(() => {
  const token = localStorage.getItem('token')
  const rol = localStorage.getItem('usuarioRol')
  const id = localStorage.getItem('usuarioId')

  if (!token || !rol || !id) return

  const cargarPerfil = async () => {
    setPerfilCargando(true)

    try {
      if (rol === 'estudiante') {
        const perfil = await apiFetch(`/api/estudiantes/${id}`)

        setPerfilActual({
          ...perfil,
          rol: 'estudiante',
          materias: Array.isArray(perfil.materias)
            ? perfil.materias
            : [],
          presentacion: perfil.presentacion || ''
        })
      }

      if (rol === 'profesor') {
        const [perfil, respuestaMaterias] = await Promise.all([
          apiFetch(`/api/profesores/${id}`),
          apiFetch(`/api/profesores/${id}/materias?pagina=1&limite=100`)
        ])

        setPerfilActual({
          ...perfil,
          rol: 'profesor',
          presentacion: perfil.descripcion || '',
          materias: (respuestaMaterias.materias || [])
            .map(materia => materia.id_materia)
        })
      }
    } catch (error) {
      console.error('Error al recuperar el perfil:', error)
    } finally {
      setPerfilCargando(false)
    }
  }

  cargarPerfil()
}, [])

  const manejarNavegacion = (pagina, datos) => {
    if (pagina === 'Mi perfil' && datos) {
      setPerfilActual(datos)
    }

    setPaginaActual(pagina)
  }

  const actualizarPerfil = (nuevosDatos) => {
    setPerfilActual(nuevosDatos)
  }

  return (
    <div className={menuAbierto ? 'app menu-abierto' : 'app'}>
      <Navbar
        onNavegar={manejarNavegacion}
        menuAbierto={menuAbierto}
        setMenuAbierto={setMenuAbierto}
      />

      <div className="contenido-principal">
        {paginaActual === 'Bienvenida' && <Bienvenida onNavegar={setPaginaActual} />}
        {paginaActual === 'Login' && <Login onNavegar={manejarNavegacion} />}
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
        {paginaActual === 'Dashboard' && <Dashboard onNavegar={manejarNavegacion} />}
        {paginaActual === 'Profesores' && <Profesores />}
        {paginaActual === 'Materias' && <Materias />}
        {paginaActual === 'Estudiantes' && <Estudiantes />}
        <Footer onNavegar={setPaginaActual} />
      </div>
    </div>
  )
}

export default App