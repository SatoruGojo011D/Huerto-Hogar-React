// Formulario compartido para crear y editar usuarios desde el panel (POST/PUT/DELETE /api/usuarios); la prop `edit` distingue ambos casos.
import { useState } from 'react'
import { createUsuario, deleteUsuario, getUsuario, updateUsuario } from '../js/api.js'
import { getSession } from '../js/storage.js'
import { emailPattern } from '../js/validation.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

export function AdminUserFormPage({ edit = false }) {
  const id = new URLSearchParams(window.location.search).get('id')
  const { data: existing, loading, error } = useApi(() => (edit ? getUsuario(id) : Promise.resolve(null)), `${edit}-${id}`)
  if (edit && (loading || error)) {
    return <section className="card"><div className="card-body"><EstadoCarga loading={loading} error={error} />{error && <a className="btn btn-secondary" href="/admin/usuarios">Volver a usuarios</a>}</div></section>
  }
  return <FormularioUsuario existing={existing} />
}

function FormularioUsuario({ existing }) {
  const edit = Boolean(existing)
  const session = getSession()
  const isEditingSelf = edit && String(session?.id) === String(existing.id)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const datos = {
      nombre: String(form.get('name')).trim(),
      correo: String(form.get('email')).trim().toLowerCase(),
      password: String(form.get('password')),
      telefono: String(form.get('phone')).trim(),
      direccion: String(form.get('address')).trim(),
      rol: isEditingSelf ? existing.rol : String(form.get('role')),
    }
    if (datos.nombre.length < 3 || !emailPattern.test(datos.correo)) {
      setMessage('Ingresa nombre y correo @gmail.com o @hotmail.com válidos.')
      return
    }
    if ((!edit || datos.password) && (datos.password.length < 8 || !/[A-Za-z]/.test(datos.password) || !/[0-9]/.test(datos.password))) {
      setMessage('La contraseña debe tener al menos 8 caracteres e incluir letras y números.')
      return
    }
    setSaving(true)
    try {
      if (edit) await updateUsuario(existing.id, datos)
      else await createUsuario(datos)
      window.location.href = '/admin/usuarios'
    } catch (err) {
      setMessage(err.message)
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm('¿Eliminar este usuario?')) return
    try {
      await deleteUsuario(existing.id)
      window.location.href = '/admin/usuarios'
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <section className="summary-box user-form-box">
      <h2 className="serif">{edit ? 'Editar usuario' : 'Registrar usuario'}</h2>
      <p className="cart-subtitle">{edit ? 'Modifica los permisos o datos de la cuenta.' : 'Crea un nuevo perfil para la plataforma.'}</p>
      <form className="form" onSubmit={submit}>
        <div className="form-group"><label htmlFor="user-name">Nombre completo</label><input id="user-name" name="name" defaultValue={existing?.nombre || ''} required /></div>
        <div className="form-group"><label htmlFor="user-email">Correo electrónico</label><input id="user-email" name="email" type="email" defaultValue={existing?.correo || ''} required /></div>
        <div className="form-group"><label htmlFor="user-password">{edit ? 'Nueva contraseña (opcional)' : 'Contraseña'}</label><input id="user-password" name="password" type="password" autoComplete="new-password" required={!edit} /></div>
        <div className="form-group"><label htmlFor="user-phone">Teléfono</label><input id="user-phone" name="phone" type="tel" defaultValue={existing?.telefono || ''} /></div>
        <div className="form-group"><label htmlFor="user-address">Dirección</label><input id="user-address" name="address" defaultValue={existing?.direccion || ''} /></div>
        <div className="form-group"><label htmlFor="user-role">Rol</label><select id="user-role" name="role" defaultValue={existing?.rol || 'USER'} disabled={isEditingSelf}><option value="USER">Cliente</option><option value="ADMIN">Administrador</option></select>{isEditingSelf && <small className="texto-ayuda">No puedes cambiar tu propio rol.</small>}</div>
        <MensajeEstado>{message}</MensajeEstado>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : edit ? 'Actualizar datos' : 'Guardar usuario'}</button>
          {edit && <a className="btn btn-secondary" href={`/admin/usuarios/historial?id=${encodeURIComponent(existing.id)}`}>Ver historial de compras</a>}
          {edit && <button className="btn btn-danger" type="button" onClick={remove} disabled={isEditingSelf}>Eliminar usuario</button>}
          <a className="btn btn-secondary" href="/admin/usuarios">Cancelar</a>
        </div>
      </form>
    </section>
  )
}
