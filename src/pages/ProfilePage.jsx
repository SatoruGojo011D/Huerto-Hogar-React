// Páginas /perfil y /admin/perfil: datos y edición del perfil (PUT /api/usuarios/me); `adminMode` adapta su uso dentro del panel.
// Los clientes además ven el historial de sus compras (GET /api/pedidos/mis-pedidos).
import { useEffect, useState } from 'react'
import { getMisPedidos, logout as closeSession, updateMiPerfil } from '../js/api.js'
import { getSession } from '../js/storage.js'
import { emailPattern } from '../js/validation.js'
import { formatPrice } from '../js/format.js'
import { statusName } from '../js/adminData.js'
import { useApi } from '../hooks/useApi.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'

function MisPedidos() {
  const { data: orders, loading, error } = useApi(getMisPedidos)
  return (
    <section className="summary-box mt-4" aria-labelledby="mis-pedidos-title">
      <h3 id="mis-pedidos-title" className="serif">Mis pedidos</h3>
      {loading || error ? <EstadoCarga loading={loading} error={error} /> : (
        <div className="admin-table-wrap"><table className="admin-products-table">
          <thead><tr><th>Pedido</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Estado</th></tr></thead>
          <tbody>{orders.length ? orders.map((order) => <tr key={order.code}><td className="product-name"><a href={`/seguimiento?codigo=${encodeURIComponent(order.code)}`}>{order.code}</a></td><td>{new Date(order.createdAt).toLocaleDateString('es-CL')}</td><td>{order.items.map((item) => `${item.nombre} × ${item.qty}`).join(', ')}</td><td>{formatPrice(order.total)}</td><td>{statusName(order.status)}</td></tr>) : <tr><td colSpan="5" className="table-empty">Todavía no tienes compras registradas.</td></tr>}</tbody>
        </table></div>
      )}
    </section>
  )
}

export function ProfilePage({ adminMode = false }) {
  const [session, setSessionState] = useState(getSession)
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!session) window.location.replace('/cuenta')
  }, [session])

  if (!session) {
    return null
  }
  const Container = adminMode ? 'section' : 'main'

  function fail(text) {
    setSuccess(false)
    setMessage(text)
  }

  async function submit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const nombre = String(form.get('name')).trim()
    const correo = String(form.get('email')).trim().toLowerCase()
    const telefono = String(form.get('phone')).trim()
    const direccion = String(form.get('address')).trim()
    const passwordActual = String(form.get('currentPassword'))
    const passwordNueva = String(form.get('newPassword'))
    if (nombre.length < 3 || !emailPattern.test(correo)) return fail('Ingresa un nombre y un correo @gmail.com o @hotmail.com válido.')
    if (passwordNueva && !passwordActual) return fail('Ingresa tu contraseña actual para cambiarla.')
    if (passwordNueva && (passwordNueva.length < 8 || !/[A-Za-z]/.test(passwordNueva) || !/[0-9]/.test(passwordNueva))) {
      return fail('La nueva contraseña debe tener 8 caracteres e incluir letras y números.')
    }
    setSaving(true)
    try {
      const updated = await updateMiPerfil({ nombre, correo, telefono, direccion, passwordActual: passwordActual || null, passwordNueva: passwordNueva || null })
      setSessionState(updated)
      setSuccess(true)
      setMessage('Tus datos se guardaron correctamente.')
      formElement.elements.currentPassword.value = ''
      formElement.elements.newPassword.value = ''
    } catch (err) {
      fail(err.message)
    } finally {
      setSaving(false)
    }
  }

  function logout() {
    closeSession()
    window.location.href = '/'
  }

  return (
    <Container className="container account-main profile-main">
      <h2 className="cart-title serif">Mi perfil</h2>
      <p className="cart-subtitle">Actualiza tu información personal y credenciales de acceso.</p>
      <form className="summary-box account-form profile-form" onSubmit={submit}>
        <p className={`profile-alert ${success ? 'success' : 'error'}`} aria-live="polite">{message}</p>
        <CampoFormulario id="profile-name" label="Nombre completo" name="name" defaultValue={session.nombre} required />
        <CampoFormulario id="profile-email" label="Correo electrónico" name="email" type="email" defaultValue={session.correo} required />
        <CampoFormulario id="profile-phone" label="Teléfono" name="phone" type="tel" defaultValue={session.telefono || ''} />
        <CampoFormulario id="profile-address" label="Dirección" name="address" defaultValue={session.direccion || ''} />
        <hr />
        <h3 className="serif">Cambiar contraseña</h3>
        <CampoFormulario id="profile-current-password" label="Contraseña actual" name="currentPassword" type="password" autoComplete="current-password" />
        <CampoFormulario id="profile-new-password" label="Nueva contraseña" name="newPassword" type="password" autoComplete="new-password" help="Mínimo 8 caracteres, con letras y números." />
        <div className="profile-actions">
          <button className="btn-checkout" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cambios'}</button>
          <button className="btn-checkout btn-logout" type="button" onClick={logout}>Cerrar sesión</button>
        </div>
      </form>
      {!adminMode && session.rol === 'cliente' && <MisPedidos />}
    </Container>
  )
}
