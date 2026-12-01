// Página /admin/usuarios/historial: compras asociadas a un usuario (GET /api/usuarios/{id}/pedidos).
import { getHistorialUsuario, getUsuario } from '../js/api.js'
import { formatPrice } from '../js/format.js'
import { roleName, statusName } from '../js/adminData.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function AdminUserHistoryPage() {
  const id = new URLSearchParams(window.location.search).get('id')
  const { data, loading, error } = useApi(() => Promise.all([getUsuario(id), getHistorialUsuario(id)]), id)
  if (loading || error) {
    return <section className="card"><div className="card-body"><EstadoCarga loading={loading} error={error} />{error && <a className="btn btn-secondary" href="/admin/usuarios">Volver a usuarios</a>}</div></section>
  }
  const [user, orders] = data
  return (
    <div className="admin-page-stack">
      <section className="summary-box">
        <div className="products-toolbar"><div><h2 className="serif">{user.nombre}</h2><p>{user.correo || user.username} · {roleName(user.rol)}</p></div><div className="form-actions"><a className="btn btn-primary" href={`/admin/usuarios/editar?id=${encodeURIComponent(user.id)}`}>Editar usuario</a><a className="btn btn-secondary" href="/admin/usuarios">Volver a usuarios</a></div></div>
        <h3 className="serif">Historial de compras</h3>
        <div className="admin-table-wrap"><table className="admin-products-table">
          <thead><tr><th>Pedido</th><th>Fecha</th><th>Productos</th><th>Total</th><th>Estado</th></tr></thead>
          <tbody>{orders.length ? orders.map((order) => <tr key={order.id}><td className="product-name">{order.code}</td><td>{new Date(order.createdAt).toLocaleDateString('es-CL')}</td><td>{order.items.map((item) => `${item.nombre} × ${item.qty}`).join(', ')}</td><td>{formatPrice(order.total)}</td><td>{statusName(order.status)}</td></tr>) : <tr><td colSpan="5" className="table-empty">Este usuario todavía no tiene compras asociadas a su cuenta.</td></tr>}</tbody>
        </table></div>
      </section>
    </div>
  )
}
