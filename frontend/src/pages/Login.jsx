import { useState, useRef } from 'react'
import ReCAPTCHA from 'react-google-recaptcha'
import { apiFetch } from '../services/api'

function Login({ onNavegar, mensajeVerificacion }) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [mostrarPassword, setMostrarPassword] = useState(false)
    const [tipo, setTipo] = useState('administrador')
    const [error, setError] = useState('')
    const [cargando, setCargando] = useState(false)
    const [captchaToken, setCaptchaToken] = useState(null)
    const captchaRef = useRef(null)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!captchaToken) {
            setError('Por favor, completá la verificación reCAPTCHA.')
            return
        }

        setError('')
        setCargando(true)

        try {
            const datos = await apiFetch('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password,
                    tipo,
                    recaptchaToken: captchaToken
                })
            })

            localStorage.setItem('token', datos.token)
            localStorage.setItem('usuarioRol', tipo)

            // Obtener los datos del JWT.
            const segmento = datos.token.split('.')[1]
            const base64 = segmento
                .replace(/-/g, '+')
                .replace(/_/g, '/')

            const payload = JSON.parse(
                atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
            )

            localStorage.setItem('usuarioId', String(payload.id))

            if (tipo === 'administrador') {
                onNavegar('Estadísticas')
                return
            }

            if (tipo === 'estudiante') {
                const perfil = await apiFetch(
                    `/api/estudiantes/${payload.id}`
                )

            onNavegar('Mi perfil', {
            ...perfil,
            rol: 'estudiante',
            materias: Array.isArray(perfil.materias)
                ? perfil.materias
                : [],
            presentacion: perfil.presentacion || ''
            })
            }

            if (tipo === 'profesor') {
                const [perfil, respuestaMaterias] = await Promise.all([
                    apiFetch(`/api/profesores/${payload.id}`),
                    apiFetch(
                        `/api/profesores/${payload.id}/materias?pagina=1&limite=100`
                    )
                ])

            onNavegar('Mi perfil', {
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

        } catch (err) {
            localStorage.removeItem('token')
            localStorage.removeItem('usuarioRol')
            localStorage.removeItem('usuarioId')

            setError(err.message || 'No se pudo iniciar sesión.')

            setCaptchaToken(null)
            captchaRef.current?.reset()
        } finally {
            setCargando(false)
        }
    }

    return (
        <div className="page-container pantalla-centrada">
            <h1 className="page-title">
                Iniciar <span className="highlight">sesión</span>
            </h1>

            <form className="formulario" onSubmit={handleSubmit}>
                {mensajeVerificacion && (
                <div style={{
                    color: 'green',
                    background: '#e9f7e9',
                    padding: '10px',
                    borderRadius: '6px',
                    fontSize: '14px'
                }}>
                    {mensajeVerificacion}
                </div>
            )}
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

                <div className="input-group">
                    <label>Tipo de usuario</label>
                    <select
                        value={tipo}
                        onChange={(e) => setTipo(e.target.value)}
                        style={{
                            padding: '12px',
                            borderRadius: 'var(--radius-button)',
                            border: '1px solid var(--color-border)',
                            fontSize: '16px',
                            background: 'var(--color-background)',
                            color: 'var(--color-text)'
                        }}
                    >
                        <option value="administrador">Administrador</option>
                        <option value="profesor">Profesor</option>
                        <option value="estudiante">Estudiante</option>
                    </select>
                </div>

                <div className="input-group">
                    <label>Email</label>
                    <input
                        type="email"
                        placeholder="tu@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className="password-input-wrapper">
                    <input
                        className="password-input"
                        type={mostrarPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        style={{
                            display: 'block',
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '12px 42px 12px 12px',
                            border: '1px solid var(--color-border)',
                            borderRadius: 'var(--radius-button)',
                            fontSize: '16px',
                            fontFamily: 'inherit',
                            background: 'var(--color-background)',
                            color: 'var(--color-text)'
                        }}
                    />

                    <button
                        className="password-toggle"
                        type="button"
                        onClick={() => setMostrarPassword(!mostrarPassword)}
                        aria-label={
                            mostrarPassword
                                ? 'Ocultar contraseña'
                                : 'Mostrar contraseña'
                        }
                    >
                        {mostrarPassword ? (
                            <svg
                                width="19"
                                height="19"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="m3 3 18 18" />
                                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.3 0 10 7 10 7a14 14 0 0 1-4 4.7" />
                                <path d="M6.2 6.2C3.5 8 2 12 2 12s3.7 7 10 7c1 0 2-.2 2.8-.5" />
                            </svg>
                        ) : (
                            <svg
                                width="19"
                                height="19"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12Z" />
                                <circle cx="12" cy="12" r="3" />
                            </svg>
                        )}
                    </button>
                </div>

                <div style={{ textAlign: 'right', marginTop: '10px' }}>
                    <button
                        type="button"
                        className="registro-enlace"
                        onClick={() => onNavegar('Recuperar contraseña')}
                    >
                        ¿Olvidaste tu contraseña?
                    </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                    <ReCAPTCHA
                        ref={captchaRef}
                        sitekey={import.meta.env.VITE_RECAPTCHA_SITE_KEY}
                        onChange={(token) => setCaptchaToken(token)}
                        onExpired={() => setCaptchaToken(null)}
                    />
                </div>

                <button
                    type="submit"
                    className="btn-primario"
                    disabled={cargando}
                    style={{ marginTop: '16px' }}
                >
                    {cargando ? 'Ingresando...' : 'Ingresar'}
                </button>
            </form>
        </div>
    )
}

export default Login