// Página /registro: creación de cuenta de cliente con React Hook Form y validación con Yup (registerSchema).
// La cuenta se crea en el backend (POST /api/auth/registro) con rol de cliente.
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import { register as registerAccount } from '../js/api.js'
import { registerSchema } from '../js/validation.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

export function RegisterPage({ onNavigate = (url) => window.location.assign(url) }) {
  const [message, setMessage] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: yupResolver(registerSchema) })

  // Solo se ejecuta cuando Yup validó todos los campos. El backend vuelve a validar y revisa que el correo no exista.
  async function onSubmit({ name, email, phone, address, password }) {
    try {
      await registerAccount({ nombre: name.trim(), correo: email.trim().toLowerCase(), password, telefono: phone?.trim() || '', direccion: address?.trim() || '' })
      onNavigate('/cuenta?registro=exitoso')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <main className="container account-main">
      <div className="summary-box">
        <span className="section-kicker">Únete a la comunidad</span>
        <h2 className="serif">Crear una cuenta</h2>
        <p className="cart-subtitle">Recibe productos frescos en tu puerta.</p>
        <form className="account-form" onSubmit={handleSubmit(onSubmit)} noValidate>
          <CampoFormulario id="register-name" label="Nombre completo" autoComplete="name" error={errors.name?.message} {...register('name')} />
          <CampoFormulario id="register-email" label="Correo electrónico" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <CampoFormulario id="register-phone" label="Teléfono (opcional)" type="tel" autoComplete="tel" placeholder="Ej: 912345678" error={errors.phone?.message} {...register('phone')} />
          <CampoFormulario id="register-address" label="Dirección (opcional)" autoComplete="street-address" error={errors.address?.message} {...register('address')} />
          <CampoFormulario id="register-password" label="Contraseña" type="password" autoComplete="new-password" help="Mínimo 8 caracteres, con letras y números." error={errors.password?.message} {...register('password')} />
          <CampoFormulario id="register-confirm" label="Confirmar contraseña" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
          <label className="fila-checkbox"><input type="checkbox" {...register('terms')} />Acepto los términos y condiciones.</label>
          {errors.terms && <p className="form-error" role="alert">{errors.terms.message}</p>}
          <MensajeEstado>{message}</MensajeEstado>
          <button className="btn-checkout" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creando cuenta…' : 'Registrarme'}</button>
          <p className="account-switch">¿Ya tienes cuenta? <a href="/cuenta">Inicia sesión aquí</a></p>
        </form>
      </div>
    </main>
  )
}
