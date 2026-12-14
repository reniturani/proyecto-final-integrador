
import { useState } from 'react'
import { apiFetch } from '../services/api'

function RecuperarPassword({ onNavegar }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [cargando, setCargando] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()

    setError('')
    setMensaje('')
    setCargando(true)

    try {
      const datos = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase()
        })
      })

      setMensaje(
        datos.mensaje ||
        'Si el correo está asociado a una cuenta, recibirás instrucciones para restablecer tu contraseña.'
      )

    } catch (err) {
      setError(err.message || 'Error al solicitar recuperación')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="page-container pantalla-centrada">
      <h1 className="page-title">
        Recuperar <span className="highlight">contraseña</span>
      </h1>

      <form className="formulario" onSubmit={handleSubmit}>
        <p>
          Ingresá tu correo electrónico para iniciar el proceso de
          recuperación de tu contraseña.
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
          <label htmlFor="email-recuperacion">Email</label>
          <input
            id="email-recuperacion"
            type="email"
            placeholder="tu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn-primario"
          disabled={cargando}
        >
          {cargando ? 'Procesando...' : 'Recuperar contraseña'}
        </button>

          {mensaje && (
          <button
            type="button"
            className="registro-enlace"
            onClick={() => onNavegar('Restablecer contraseña')}
            style={{ marginTop: '16px' }}
          >
            Ya tengo mi código, continuar
          </button>
        )}

        <div style={{ textAlign: 'center', marginTop: '16px' }}>
          <button
            type="button"
            className="registro-enlace"
            onClick={() => onNavegar('Login')}
          >
            Volver al inicio de sesión
          </button>
        </div>
      </form>
    </div>
  )
}

export default RecuperarPassword
