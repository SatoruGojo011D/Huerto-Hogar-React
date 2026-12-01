// Página /admin/reportes: ventas, órdenes por estado y productos más vendidos. Los calcula el backend (GET /api/reportes/resumen).
import { getResumenVentas } from '../js/api.js'
import { formatPrice } from '../js/format.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function AdminReportsPage() {
  const { data: report, loading, error } = useApi(getResumenVentas)
  if (loading || error) return <section className="summary-box"><EstadoCarga loading={loading} error={error} /></section>

  const stats = [
    ['Ventas totales', formatPrice(report.ventasTotales)],
    ['Órdenes', report.cantidadPedidos],
    ['Ticket promedio', formatPrice(report.ticketPromedio)],
    ['Productos vendidos', report.productosVendidos],
  ]
  const statusCounts = Object.entries(report.pedidosPorEstado)

  return (
    <div className="admin-page-stack">
      <div className="stats-grid">
        {stats.map(([label, value]) => <article className="stat-card" key={label}><h3>{label}</h3><p>{value}</p></article>)}
      </div>
      <section className="summary-box"><div className="products-toolbar"><div><h2 className="serif">Reportes de ventas</h2><p>Resumen calculado por el servidor a partir de las órdenes registradas.</p></div></div>
        <h3 className="serif">Órdenes por estado</h3>
        {report.cantidadPedidos ? <ul className="report-status-list">{statusCounts.map(([status, count]) => <li key={status}><span>{status}</span><strong>{count}</strong></li>)}</ul> : <p className="table-empty">Aún no hay órdenes para reportar.</p>}
        <h3 className="serif mt-4">Productos más vendidos</h3>
        <div className="admin-table-wrap"><table className="admin-products-table"><thead><tr><th>Producto</th><th>Unidades</th><th>Ventas</th></tr></thead><tbody>{report.masVendidos.length ? report.masVendidos.map((item) => <tr key={item.nombre}><td className="product-name">{item.nombre}</td><td>{item.unidades}</td><td>{formatPrice(item.ventas)}</td></tr>) : <tr><td colSpan="3" className="table-empty">Aún no hay productos vendidos.</td></tr>}</tbody></table></div>
      </section>
    </div>
  )
}
