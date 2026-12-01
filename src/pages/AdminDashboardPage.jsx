// Página /admin: resumen con las cifras principales del panel y la actividad reciente (datos del backend).
import { getPedidos, getResumenVentas } from '../js/api.js'
import { formatPrice } from '../js/format.js'
import { statusName } from '../js/adminData.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function AdminDashboardPage() {
  const { data, loading, error } = useApi(() => Promise.all([getResumenVentas(), getPedidos()]))
  if (loading || error) return <section className="summary-box"><EstadoCarga loading={loading} error={error} /></section>

  const [report, orders] = data
  const stats = [
    ['Ventas registradas', formatPrice(report.ventasTotales)],
    ['Productos en catálogo', report.productosEnCatalogo],
    ['Usuarios registrados', report.usuariosRegistrados],
    ['Pedidos registrados', report.cantidadPedidos],
    ['Productos con stock crítico', report.productosStockCritico],
  ]
  return (
    <div className="admin-dashboard">
      <div className="stats-grid">{stats.map(([label, value]) => <article className="stat-card" key={label}><h3>{label}</h3><p>{value}</p></article>)}</div>
      <section className="card"><div className="card-header"><h2>Actividad reciente</h2></div><div className="card-body"><div className="admin-table-wrap"><table className="admin-products-table">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Entrega</th><th>Estado</th><th>Total</th></tr></thead>
        <tbody>{orders.length ? orders.slice(0, 8).map((order) => <tr key={order.id}><td>{order.code}</td><td>{order.customerName}</td><td>{order.delivery}</td><td>{statusName(order.status)}</td><td>{formatPrice(order.total)}</td></tr>) : <tr><td colSpan="5">Aún no hay pedidos registrados.</td></tr>}</tbody>
      </table></div></div></section>
    </div>
  )
}
