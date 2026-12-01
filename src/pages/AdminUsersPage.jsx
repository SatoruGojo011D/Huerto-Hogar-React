// Página /admin/usuarios: listado y administración de cuentas de usuario (GET/DELETE /api/usuarios).
import { useState } from 'react'
import { deleteUsuario, getUsuarios } from '../js/api.js'
import { getSession } from '../js/storage.js'
import { roleName } from '../js/adminData.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

export function AdminUsersPage() {
  const { data, setData, loading, error } = useApi(getUsuarios)
  const [message, setMessage] = useState('')
  const session = getSession()
  const users = data || []

  async function remove(user) {
    if (!window.confirm(`¿Eliminar la cuenta de ${user.nombre}?`)) return
    try {
      await deleteUsuario(user.id)
      setData((prev) => prev.filter((entry) => entry.id !== user.id))
      setMessage('')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <section className="summary-box">
      <div className="products-toolbar"><div><h2 className="serif">Administración de usuarios</h2><p>Gestiona las cuentas registradas en la plataforma.</p></div><a href="/admin/usuarios/nuevo" className="btn btn-primary">＋ Crear usuario</a></div>
      <EstadoCarga loading={loading} error={error} />
      <MensajeEstado>{message}</MensajeEstado>
      <div className="admin-table-wrap"><table className="admin-products-table">
        <thead><tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Acciones</th></tr></thead>
        <tbody>{users.map((user) => {
          const isCurrentUser = String(session?.id) === String(user.id)
          return (
            <tr key={user.id}>
              <td>{user.id}</td><td className="product-name">{user.nombre}</td><td>{user.correo || user.username}</td><td><span className="user-role">{roleName(user.rol)}</span></td>
              <td><div className="product-actions">
                <a className="btn btn-secondary" href={`/admin/usuarios/editar?id=${encodeURIComponent(user.id)}`}>Editar</a>
                <a className="btn btn-secondary" href={`/admin/usuarios/historial?id=${encodeURIComponent(user.id)}`}>Historial</a>
                <button className="btn-action btn-delete" type="button" onClick={() => remove(user)} aria-label={`Eliminar ${user.nombre}`} disabled={isCurrentUser} title={isCurrentUser ? 'No puedes eliminar la sesión activa' : 'Eliminar usuario'}>×</button>
              </div></td>
            </tr>
          )
        })}</tbody>
      </table></div>
    </section>
  )
}
