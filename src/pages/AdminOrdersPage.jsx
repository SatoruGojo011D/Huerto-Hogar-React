// Página /admin/ordenes: listado de órdenes (GET /api/pedidos), detalle de la boleta y cambio del estado de cada pedido.
import { useState } from 'react'
import { formatPrice } from '../js/format.js'
import { getPedidos, updateEstadoPedido } from '../js/api.js'
import { orderStatuses, statusName } from '../js/adminData.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

function customerLabel(order) {
  return order.customerName || order.customerEmail || 'Compra sin cuenta asociada'
}

export function AdminOrdersPage() {
  const { data, setData, loading, error } = useApi(getPedidos)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [message, setMessage] = useState('')
  const orders = data || []

  async function updateStatus(order, status) {
    try {
      const updated = await updateEstadoPedido(order.id, status)
      setData((prev) => prev.map((entry) => entry.id === updated.id ? updated : entry))
      if (selectedOrder?.id === updated.id) setSelectedOrder(updated)
      setMessage('')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <div className="admin-page-stack">
      <section className="summary-box">
        <div className="products-toolbar">
          <div><h2 className="serif">Órdenes y boletas</h2><p>Consulta pedidos, actualiza su estado y revisa el comprobante de compra.</p></div>
          <span className="badge rounded-pill text-bg-success">{orders.length} pedidos</span>
        </div>
        <EstadoCarga loading={loading} error={error} />
        <MensajeEstado>{message}</MensajeEstado>
        <div className="admin-table-wrap">
          <table className="admin-products-table">
            <thead><tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Estado</th><th>Total</th><th>Boleta</th></tr></thead>
            <tbody>
              {orders.length ? orders.map((order) => (
                <tr key={order.id}>
                  <td className="product-name">{order.code}</td>
                  <td>{new Date(order.createdAt).toLocaleDateString('es-CL')}</td>
                  <td>{customerLabel(order)}</td>
                  <td><select aria-label={`Estado de ${order.code}`} value={Number(order.status) || 1} onChange={(event) => updateStatus(order, event.target.value)}>{orderStatuses.map((status, statusIndex) => <option key={status} value={statusIndex + 1}>{status}</option>)}</select></td>
                  <td>{formatPrice(order.total)}</td>
                  <td><button className="btn btn-secondary" type="button" onClick={() => setSelectedOrder(order)}>Ver boleta</button></td>
                </tr>
              )) : !loading && <tr><td colSpan="6" className="table-empty">Todavía no hay órdenes registradas.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      {selectedOrder && (
        <section className="card receipt-admin" aria-labelledby="admin-receipt-title">
          <div className="card-header"><h2 id="admin-receipt-title">Boleta {selectedOrder.code}</h2></div>
          <div className="card-body">
            <dl className="receipt-admin-meta">
              <dt>Cliente</dt><dd>{customerLabel(selectedOrder)} {selectedOrder.customerEmail && `(${selectedOrder.customerEmail})`}</dd>
              <dt>Dirección</dt><dd>{[selectedOrder.address.calle, selectedOrder.address.departamento && `Depto ${selectedOrder.address.departamento}`, selectedOrder.address.comuna, selectedOrder.address.region].filter(Boolean).join(', ')}</dd>
              <dt>Fecha del pedido</dt><dd>{new Date(selectedOrder.createdAt).toLocaleString('es-CL')}</dd>
              <dt>Entrega</dt><dd>{selectedOrder.delivery}</dd>
              <dt>Estado</dt><dd>{statusName(selectedOrder.status)}</dd>
            </dl>
            <div className="admin-table-wrap">
              <table className="admin-products-table">
                <thead><tr><th>Producto</th><th>Cantidad</th><th>Precio unitario</th><th>Subtotal</th></tr></thead>
                <tbody>{selectedOrder.items.map((item) => <tr key={item.id}><td>{item.nombre}</td><td>{item.qty}</td><td>{formatPrice(item.precio)}</td><td>{formatPrice(item.precio * item.qty)}</td></tr>)}</tbody>
                <tfoot><tr><th colSpan="3">Neto</th><td>{formatPrice(selectedOrder.subtotal)}</td></tr><tr><th colSpan="3">IVA (19 %)</th><td>{formatPrice(selectedOrder.iva)}</td></tr><tr><th colSpan="3">Despacho</th><td>{formatPrice(selectedOrder.shipping)}</td></tr><tr><th colSpan="3">Total</th><td><strong>{formatPrice(selectedOrder.total)}</strong></td></tr></tfoot>
              </table>
            </div>
            <div className="form-actions mt-3"><button className="btn btn-primary" type="button" onClick={() => window.print()}>Imprimir boleta</button><button className="btn btn-secondary" type="button" onClick={() => setSelectedOrder(null)}>Cerrar</button></div>
          </div>
        </section>
      )}
    </div>
  )
}
