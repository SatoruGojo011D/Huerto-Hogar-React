// Lógica del checkout: regiones y comunas, vista previa de totales (neto, IVA, despacho), validación del formulario,
// datos que se envían al backend, simulación de la pasarela de pago, pedido pendiente y cierre de la compra.
// Los montos definitivos y el descuento de stock los calcula el backend al crear el pedido (POST /api/pedidos).
import { readStorage, saveCart, writeStorage } from './storage.js'

export const regions = {
  'Región Metropolitana de Santiago': ['Santiago', 'Cerrillos', 'Providencia', 'Ñuñoa', 'Maipú', 'Las Condes'],
  'Región de Valparaíso': ['Valparaíso', 'Viña del Mar', 'Quilpué', 'Villa Alemana'],
  'Región del Biobío': ['Concepción', 'Talcahuano', 'Los Ángeles', 'Chiguayante'],
}

const FREE_SHIPPING_FROM = 25000
const SHIPPING_COST = 2990
export const IVA_RATE = 0.19
const PENDING_KEY = 'hh_pedido_pendiente'

// Vista previa antes de pagar (mismas reglas que el backend): subtotal es el valor neto;
// el IVA (19 %) se suma al neto y luego se agrega el despacho.
export function calculateTotals(cart) {
  const subtotal = cart.reduce((sum, item) => sum + Number(item.precio) * Number(item.qty), 0)
  const iva = Math.round(subtotal * IVA_RATE)
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_COST
  return { subtotal, iva, shipping, total: subtotal + iva + shipping }
}

export function validateCheckout(data) {
  const errors = {}
  if (!data.nombre?.trim()) errors.nombre = 'Ingresa tu nombre.'
  if (!data.apellidos?.trim()) errors.apellidos = 'Ingresa tus apellidos.'
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(data.correo?.trim() || '')) errors.correo = 'Ingresa un correo válido.'
  if (!data.calle?.trim()) errors.calle = 'Ingresa la calle y número.'
  if (!data.region) errors.region = 'Selecciona una región.'
  if (!data.comuna || !regions[data.region]?.includes(data.comuna)) errors.comuna = 'Selecciona una comuna de la región.'
  return errors
}

// Datos que se envían a POST /api/pedidos: solo id y cantidad de cada producto; el precio lo pone el servidor.
export function toPedidoRequest({ cart, customer, address, delivery }) {
  if (cart.some((item) => !/^\d+$/.test(String(item.id)))) {
    throw new Error('Tu carrito tiene productos que ya no están disponibles. Vacíalo y vuelve a agregarlos desde el catálogo.')
  }
  return {
    items: cart.map((item) => ({ productoId: Number(item.id), cantidad: Number(item.qty) })),
    nombre: customer.nombre.trim(),
    apellidos: customer.apellidos.trim(),
    correo: customer.correo.trim(),
    calle: address.calle.trim(),
    departamento: address.departamento?.trim() || '',
    region: address.region,
    comuna: address.comuna,
    indicaciones: address.indicaciones?.trim() || '',
    fechaEntrega: delivery || '',
  }
}

// Pedido local que se muestra cuando el pago simulado es rechazado (no llega al backend).
export function buildOrder({ cart, customer, address, delivery, session }) {
  const { subtotal, iva, shipping, total } = calculateTotals(cart)
  return {
    code: `HH-${Math.floor(10000 + Math.random() * 90000)}`,
    createdAt: new Date().toISOString(),
    delivery: delivery || 'Fecha por confirmar',
    items: cart,
    subtotal,
    iva,
    shipping,
    total,
    status: 1,
    userId: session?.id ?? null,
    customerName: `${customer.nombre} ${customer.apellidos}`.trim(),
    customerEmail: customer.correo,
    customer,
    address,
  }
}

export const rejectionReasons = ['Fondos insuficientes', 'Tarjeta vencida', 'Tarjeta bloqueada por el banco', 'Datos de la tarjeta inválidos', 'Límite de compra excedido']

// Simula la pasarela de pago: aprueba salvo que se fuerce el rechazo.
export function processPayment(order, { approve = true, reason = 'La pasarela rechazó el pago.' } = {}) {
  return approve ? { ok: true, order } : { ok: false, order, reason }
}

export function savePendingOrder(order) {
  writeStorage(PENDING_KEY, order)
}

export function getPendingOrder() {
  return readStorage(PENDING_KEY, null)
}

// Se llama con el pedido que devolvió el backend: lo guarda para mostrar la boleta y vacía el carrito.
export function completeOrder(order) {
  writeStorage('hh_ultimo_pedido', order)
  localStorage.removeItem(PENDING_KEY)
  saveCart([])
}

export function getLastOrder() {
  return readStorage('hh_ultimo_pedido', null)
}
