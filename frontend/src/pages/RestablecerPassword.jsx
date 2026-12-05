
import { useState } from 'react'
import { apiFetch } from '../services/api'

function RestablecerPassword({ onNavegar, tokenRecuperacion }) {
  const [token, setToken] = useState(tokenRecuperacion || '')
  const [nuevaPassword, setNuevaPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setMensaje('')

    if (nuevaPassword !== confirmarPassword) {
      setError('Las contraseñas no coinciden')
      return
    }

    if (nuevaPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres')
      return
    }

    setCargando(true)

    try {
      const datos = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          nuevaPassword
        })
      })

      setMensaje(datos.mensaje || 'Contraseña actualizada correctamente')

      setToken('')
      setNuevaPassword('')
      setConfirmarPassword('')

      setTimeout(() => {
        onNavegar('Login')
      }, 2500)

    } catch (err) {
      setError(err.message || 'Error al cambiar la contraseña')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="page-container pantalla-centrada">
      <h1 className="page-title">
        Nueva <span className="highlight">contraseña</span>
      </h1>

      <form
        className="formulario"
        onSubmit={handleSubmit}
        autoComplete="off"
      >
        <p>
          Ingresá el token que recibiste y elegí tu nueva contraseña.
        </p>

        {error && (
          <div style={{
            color: 'var(--color-terracotta)',
            background: '#ffe9e9',
            padding: '10px',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}

        {mensaje && (
          <div style={{
            color: 'green',
            background: '#e9f7e9',
            padding: '10px',
            borderRadius: '6px',
            fontSize: '14px'
          }}>
            {mensaje}
          </div>
        )}

        <div className="input-group">
          <label htmlFor="token-recuperacion">
            Token de recuperación
          </label>
          <input
            id="token-recuperacion"
            type="text"
            placeholder="Pegá tu token"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="nueva-password">
            Nueva contraseña
          </label>
          <input
            id="nueva-password"
            type="password"
            placeholder="Mínimo 8 caracteres"
            value={nuevaPassword}
            onChange={(e) => setNuevaPassword(e.target.value)}
            minLength={8}
            autoComplete="new-password"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="confirmar-password">
            Confirmar contraseña
          </label>
          <input
            id="confirmar-password"
            type="password"
            placeholder="Repetí tu contraseña"
            value={confirmarPassword}
            onChange={(e) => setConfirmarPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primario"
          disabled={cargando || Boolean(mensaje)}
        >
          {cargando ? 'Actualizando...' : 'Cambiar contraseña'}
        </button>

        {mensaje && (
          <button
            type="button"
            className="registro-enlace"
            onClick={() => onNavegar('Login')}
            style={{ marginTop: '16px' }}
          >
            Volver al inicio de sesión
          </button>
        )}
      </form>
    </div>
  )
}

export default RestablecerPassword
