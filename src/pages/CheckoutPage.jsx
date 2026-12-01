// Página /checkout: datos del cliente y dirección, validación y pago simulado.
// La casilla "Simular compra rechazada" fuerza un rechazo con el motivo elegido; sin marcar, el pago se aprueba
// y el pedido se registra en el backend (POST /api/pedidos), que calcula los montos y descuenta el stock.
import { useState } from 'react'
import { getCart, getSession, readStorage } from '../js/storage.js'
import { formatPrice } from '../js/format.js'
import { createPedido } from '../js/api.js'
import { buildOrder, calculateTotals, completeOrder, processPayment, regions, rejectionReasons, savePendingOrder, toPedidoRequest, validateCheckout } from '../js/checkout.js'
import CampoFormulario from '../components/CampoFormulario.jsx'
import TablaProductosPedido from '../components/TablaProductosPedido.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

const regionNames = Object.keys(regions)

function initialForm(session) {
  const [nombre = '', ...rest] = (session?.nombre || '').split(' ')
  return { nombre, apellidos: rest.join(' '), correo: session?.correo || '', calle: session?.direccion || '', departamento: '', region: regionNames[0], comuna: regions[regionNames[0]][0], indicaciones: '' }
}

export function CheckoutPage({ onNavigate = (url) => window.location.assign(url), approve }) {
  const session = getSession()
  const [cart] = useState(getCart)
  const [form, setForm] = useState(() => initialForm(session))
  const [errors, setErrors] = useState({})
  const [simulateReject, setSimulateReject] = useState(false)
  const [rejectReason, setRejectReason] = useState(rejectionReasons[0])
  const [sending, setSending] = useState(false)
  const [serverError, setServerError] = useState('')
  const { subtotal, iva, shipping, total } = calculateTotals(cart)

  if (!cart.length) {
    return <main className="container py-5"><div className="empty-cart"><h3>No hay productos para pagar</h3><p>Agrega productos al carrito antes de continuar.</p><a href="/catalogo" className="btn-checkout empty-cart-btn">Ver catálogo</a></div></main>
  }

  function change(event) {
    const { name, value } = event.target
    setForm((current) => name === 'region' ? { ...current, region: value, comuna: regions[value][0] } : { ...current, [name]: value })
  }

  async function submit(event) {
    event.preventDefault()
    const found = validateCheckout(form)
    setErrors(found)
    setServerError('')
    if (Object.keys(found).length) return
    const { nombre, apellidos, correo, ...address } = form
    const customer = { nombre, apellidos, correo }
    const delivery = readStorage('hh_fecha_entrega', '')
    const order = buildOrder({ cart, customer, address, delivery, session })
    const result = processPayment(order, { approve: approve ?? !simulateReject, reason: rejectReason })
    if (!result.ok) {
      savePendingOrder({ ...order, rejectionReason: result.reason })
      onNavigate(`/compra/error?codigo=${encodeURIComponent(order.code)}`)
      return
    }
    setSending(true)
    try {
      // Pago aprobado: el backend registra el pedido y devuelve el código y los montos definitivos.
      const saved = await createPedido(toPedidoRequest({ cart, customer, address, delivery }))
      completeOrder(saved)
      onNavigate(`/compra/exitosa?codigo=${encodeURIComponent(saved.code)}`)
    } catch (err) {
      setServerError(err.message)
      setSending(false)
    }
  }

  const field = (id, label, name, extra = {}) => (
    <CampoFormulario id={id} label={label} name={name} value={form[name]} onChange={change} aria-invalid={errors[name] ? 'true' : undefined} help={errors[name]} {...extra} />
  )

  return (
    <main className="container py-5 checkout-page">
      <form className="summary-box" onSubmit={submit} noValidate aria-label="Formulario de pago">
        <div className="d-flex flex-column flex-md-row justify-content-between gap-2 mb-3">
          <div><h2 className="serif mb-1">Carrito de compra</h2><p className="cart-subtitle mb-0">Completa la siguiente información</p></div>
          <strong className="badge text-bg-primary align-self-start fs-6">Total a pagar: {formatPrice(total)}</strong>
        </div>
        <TablaProductosPedido items={cart} />
        <dl className="checkout-totals text-end">
          <div><dt>Neto</dt><dd>{formatPrice(subtotal)}</dd></div>
          <div><dt>IVA (19 %)</dt><dd>{formatPrice(iva)}</dd></div>
          <div><dt>Despacho</dt><dd>{formatPrice(shipping)}</dd></div>
        </dl>
        <h3 className="serif">Información del cliente</h3>
        <div className="row g-3">
          <div className="col-12 col-md-6">{field('checkout-nombre', 'Nombre', 'nombre', { required: true })}</div>
          <div className="col-12 col-md-6">{field('checkout-apellidos', 'Apellidos', 'apellidos', { required: true })}</div>
          <div className="col-12">{field('checkout-correo', 'Correo', 'correo', { type: 'email', required: true })}</div>
        </div>
        <h3 className="serif mt-3">Dirección de entrega de los productos</h3>
        <div className="row g-3">
          <div className="col-12 col-md-6">{field('checkout-calle', 'Calle', 'calle', { required: true })}</div>
          <div className="col-12 col-md-6">{field('checkout-depto', 'Departamento (opcional)', 'departamento', { placeholder: 'Ej: 603' })}</div>
          <div className="col-12 col-md-6">
            <CampoFormulario id="checkout-region" label="Región" help={errors.region}><select id="checkout-region" name="region" className="form-select" value={form.region} onChange={change}>{regionNames.map((region) => <option key={region}>{region}</option>)}</select></CampoFormulario>
          </div>
          <div className="col-12 col-md-6">
            <CampoFormulario id="checkout-comuna" label="Comuna" help={errors.comuna}><select id="checkout-comuna" name="comuna" className="form-select" value={form.comuna} onChange={change}>{regions[form.region].map((comuna) => <option key={comuna}>{comuna}</option>)}</select></CampoFormulario>
          </div>
          <div className="col-12">
            <CampoFormulario id="checkout-indicaciones" label="Indicaciones para la entrega (opcional)"><textarea id="checkout-indicaciones" name="indicaciones" className="form-control" rows="3" value={form.indicaciones} onChange={change} /></CampoFormulario>
          </div>
        </div>
        <div className="form-check mt-3">
          <input id="checkout-simular-rechazo" type="checkbox" className="form-check-input" checked={simulateReject} onChange={(event) => setSimulateReject(event.target.checked)} />
          <label htmlFor="checkout-simular-rechazo" className="form-check-label">Simular compra rechazada</label>
        </div>
        {simulateReject && (
          <div className="mt-2">
            <label htmlFor="checkout-motivo-rechazo" className="form-label">Motivo del rechazo</label>
            <select id="checkout-motivo-rechazo" className="form-select" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)}>{rejectionReasons.map((reason) => <option key={reason}>{reason}</option>)}</select>
          </div>
        )}
        <MensajeEstado>{Object.keys(errors).length ? 'Revisa los campos marcados antes de pagar.' : serverError}</MensajeEstado>
        <div className="text-end mt-3"><button className="btn-checkout" type="submit" disabled={sending}>{sending ? 'Procesando pago…' : `Pagar ahora ${formatPrice(total)}`}</button></div>
      </form>
    </main>
  )
}
