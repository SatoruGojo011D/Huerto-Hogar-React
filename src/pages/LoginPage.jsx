// Página /cuenta: inicio de sesión con React Hook Form y validación con Yup (loginSchema).
// El login se hace contra el backend (POST /api/auth/login): guarda el token JWT, el token de renovación y el rol.
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import { login } from '../js/api.js'
import { loginSchema } from '../js/validation.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

function initialMessage() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('registro') === 'exitoso') return { text: 'Cuenta creada. Ya puedes iniciar sesión.', success: true }
  if (params.get('sesion') === 'expirada') return { text: 'Tu sesión expiró. Inicia sesión otra vez.', success: false }
  return { text: '', success: false }
}

export function LoginPage({ onNavigate = (url) => window.location.assign(url) }) {
  const [message, setMessage] = useState(initialMessage)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(loginSchema) })

  // Solo se ejecuta cuando Yup validó los campos.
  async function onSubmit({ email, password }) {
    try {
      const session = await login(email.trim(), password)
      // Cada rol entra a su vista: el administrador al panel y el cliente a la tienda.
      onNavigate(session.rol === 'admin' ? '/admin' : '/')
    } catch (err) {
      setMessage({ text: err.message, success: false })
    }
  }

  return (
    <main className="container account-main">
      <div className="summary-box">
        <span className="section-kicker">Bienvenido de vuelta</span>
        <h2 className="serif">Iniciar sesión</h2>
        <p className="cart-subtitle">Ingresa a tu cuenta para administrar tus pedidos.</p>
        <form className="account-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <CampoFormulario id="login-email" label="Correo electrónico o usuario" type="text" autoComplete="username" error={errors.email?.message} {...register('email')} />
          <CampoFormulario id="login-password" label="Contraseña" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
          <MensajeEstado variant={message.success ? 'success' : 'error'}>{message.text}</MensajeEstado>
          <button className="btn-checkout" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Ingresando…' : 'Ingresar'}</button>
          <p className="account-switch">¿No tienes cuenta? <a href="/registro">Regístrate aquí</a></p>
        </form>
      </div>
    </main>
  )
}
