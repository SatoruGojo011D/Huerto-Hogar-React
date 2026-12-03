// Cliente de la API del backend (Spring Boot + JWT). En desarrollo Vite reenvía /api a http://localhost:8080.
//
// Sesión: al iniciar sesión el backend entrega un token de acceso (24 horas) y un token de renovación (7 días).
// Ambos se guardan en localStorage (sesion_activa), así la sesión se mantiene al recargar la página.
// Cada petición protegida envía "Authorization: Bearer <token>". Si el token está por vencer, o el servidor
// responde 401, se pide uno nuevo a /api/auth/refresh y se repite la petición una vez.
// Si la renovación falla, la sesión se cierra y se vuelve a /cuenta.
import { clearSession, getSession, normalizeCategory, setSession } from './storage.js'
import { getDiscountedPrice, normalizeDiscount, resolveProductImage } from './products.js'

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

// Segundos de margen: si al token le queda menos que esto, se renueva antes de enviar la petición.
const REFRESH_MARGIN_SECONDS = 30

// Lee la fecha de vencimiento (exp) del token sin verificar la firma; la verificación real la hace el servidor.
export function tokenExpiresAt(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

function isExpiringSoon(token) {
  const expiresAt = tokenExpiresAt(token)
  return expiresAt !== null && expiresAt - Date.now() < REFRESH_MARGIN_SECONDS * 1000
}

async function send(path, method, body, token) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`
  try {
    return await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError('No se pudo conectar con el servidor. Revisa que el backend esté encendido.', 0)
  }
}

async function readResponse(response) {
  const data = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) throw new ApiError(data?.error || `Error del servidor (${response.status}).`, response.status, data?.campos)
  return data
}

// Convierte el usuario del backend al formato de sesión que usa la tienda (rol 'admin' o 'cliente').
export function toSessionUser(usuario) {
  return {
    id: usuario.id,
    username: usuario.username,
    nombre: usuario.nombre || usuario.username,
    correo: usuario.correo || '',
    telefono: usuario.telefono || '',
    direccion: usuario.direccion || '',
    rol: usuario.rol === 'ADMIN' ? 'admin' : 'cliente',
  }
}

function saveAuth(data) {
  const session = { ...toSessionUser(data.usuario), token: data.token, refreshToken: data.refreshToken }
  setSession(session)
  return session
}

// Una sola renovación a la vez, aunque varias peticiones la necesiten al mismo tiempo.
let refreshing = null
export function refreshSession() {
  const refreshToken = getSession()?.refreshToken
  if (!refreshToken) return Promise.resolve(null)
  if (!refreshing) {
    refreshing = send('/auth/refresh', 'POST', { refreshToken })
      .then(readResponse)
      .then(saveAuth)
      .catch((err) => {
        // 401: el token de renovación venció o no es válido; la sesión ya no sirve.
        if (err.status === 401) clearSession()
        return null
      })
      .finally(() => { refreshing = null })
  }
  return refreshing
}

async function currentToken() {
  const session = getSession()
  if (!session?.token) return null
  if (!isExpiringSoon(session.token)) return session.token
  return (await refreshSession())?.token ?? null
}

function expireSession(status) {
  clearSession()
  window.location.assign('/cuenta?sesion=expirada')
  return new ApiError('Tu sesión expiró. Inicia sesión otra vez.', status)
}

// auth:
//   false      → petición pública, sin token.
//   true       → requiere sesión; si no se puede renovar, cierra la sesión y lleva a /cuenta.
//   'optional' → envía el token si hay sesión (por ejemplo, para asociar una compra a la cuenta).
//   'silent'   → como true, pero sin redirigir (se usa al comprobar la sesión al cargar la página).
async function request(path, { method = 'GET', body, auth = false } = {}) {
  if (!auth) return readResponse(await send(path, method, body, null))

  let token = await currentToken()
  if (!token && auth === true) throw expireSession(401)

  let response = await send(path, method, body, token)
  if (response.status === 401 && token) {
    token = (await refreshSession())?.token
    if (token) response = await send(path, method, body, token)
    if (response.status === 401 && auth === true) throw expireSession(401)
  }
  return readResponse(response)
}

// ---------- Autenticación ----------

export async function login(username, password) {
  return saveAuth(await request('/auth/login', { method: 'POST', body: { username, password } }))
}

export function register(datos) {
  return request('/auth/registro', { method: 'POST', body: datos })
}

export function logout() {
  clearSession()
}

// Confirma con el servidor que la sesión guardada sigue siendo válida y actualiza el rol y los datos del usuario.
// Devuelve la sesión actualizada o null si ya no hay sesión válida.
export async function verifySession() {
  if (!getSession()?.token) return null
  try {
    const usuario = await request('/auth/me', { auth: 'silent' })
    const current = getSession()
    if (!current) return null
    const next = { ...current, ...toSessionUser(usuario) }
    setSession(next)
    return next
  } catch (err) {
    if (err.status === 401) {
      clearSession()
      return null
    }
    throw err
  }
}

// ---------- Perfil propio ----------

export async function updateMiPerfil(datos) {
  const usuario = await request('/usuarios/me', { method: 'PUT', body: datos, auth: true })
  const next = { ...getSession(), ...toSessionUser(usuario) }
  setSession(next)
  return next
}

export async function getMisPedidos() {
  return (await request('/pedidos/mis-pedidos', { auth: true })).map(toOrder)
}

// ---------- Productos ----------

export function getProductos() {
  return request('/productos')
}

export function createProducto(producto) {
  return request('/productos', { method: 'POST', body: producto, auth: true })
}

export function updateProducto(id, producto) {
  return request(`/productos/${encodeURIComponent(id)}`, { method: 'PUT', body: producto, auth: true })
}

export function deleteProducto(id) {
  return request(`/productos/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
}

// ---------- Categorías ----------

export function getCategorias() {
  return request('/categorias')
}

export function createCategoria(nombre) {
  return request('/categorias', { method: 'POST', body: { nombre }, auth: true })
}

export function updateCategoria(id, nombre) {
  return request(`/categorias/${encodeURIComponent(id)}`, { method: 'PUT', body: { nombre }, auth: true })
}

export function deleteCategoria(id) {
  return request(`/categorias/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
}

// ---------- Pedidos ----------

// El servidor calcula precios, IVA y despacho, valida y descuenta el stock. Devuelve el pedido guardado.
export async function createPedido(datos) {
  return toOrder(await request('/pedidos', { method: 'POST', body: datos, auth: 'optional' }))
}

export function getSeguimiento(codigo) {
  return request(`/pedidos/seguimiento/${encodeURIComponent(codigo)}`)
}

export async function getPedidos() {
  return (await request('/pedidos', { auth: true })).map(toOrder)
}

export async function updateEstadoPedido(id, estado) {
  return toOrder(await request(`/pedidos/${encodeURIComponent(id)}/estado`, { method: 'PUT', body: { estado: Number(estado) }, auth: true }))
}

export function getResumenVentas() {
  return request('/reportes/resumen', { auth: true })
}

// ---------- Usuarios (administración) ----------

export function getUsuarios() {
  return request('/usuarios', { auth: true })
}

export function getUsuario(id) {
  return request(`/usuarios/${encodeURIComponent(id)}`, { auth: true })
}

export function createUsuario(datos) {
  return request('/usuarios', { method: 'POST', body: datos, auth: true })
}

export function updateUsuario(id, datos) {
  return request(`/usuarios/${encodeURIComponent(id)}`, { method: 'PUT', body: datos, auth: true })
}

export function deleteUsuario(id) {
  return request(`/usuarios/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true })
}

export async function getHistorialUsuario(id) {
  return (await request(`/usuarios/${encodeURIComponent(id)}/pedidos`, { auth: true })).map(toOrder)
}

// ---------- Conversión de formatos ----------

// Convierte un producto del backend al formato que usan las tarjetas y la ficha de la tienda.
export function toCatalogProduct(producto) {
  const price = Number(producto.precio) || 0
  const discountPercent = normalizeDiscount(producto.descuento)
  return {
    id: String(producto.id),
    name: producto.nombre,
    category: normalizeCategory(producto.categoria),
    categoryLabel: producto.categoria || 'Otros',
    price,
    discountPercent,
    discountedPrice: getDiscountedPrice(price, discountPercent),
    unit: producto.unidad || 'unidad',
    stock: producto.stock ?? 0,
    origin: producto.origen || 'HuertoHogar',
    imagePath: producto.imagenUrl,
    image: resolveProductImage(producto.imagenUrl),
    description: producto.descripcion || `${producto.nombre} disponible en HuertoHogar.`,
    practices: producto.practicas || 'Producto incorporado por nuestro equipo.',
    impact: producto.impacto || 'Consulta su origen y disponibilidad con nuestro equipo.',
  }
}

// Convierte un pedido del backend al formato de las boletas y tablas de la tienda.
export function toOrder(pedido) {
  return {
    id: pedido.id,
    code: pedido.codigo,
    createdAt: pedido.fecha,
    delivery: pedido.fechaEntrega || 'Fecha por confirmar',
    status: pedido.estado,
    statusName: pedido.estadoNombre,
    userId: pedido.usuarioId ?? null,
    customerName: pedido.clienteNombre,
    customerEmail: pedido.clienteCorreo,
    address: {
      calle: pedido.calle,
      departamento: pedido.departamento || '',
      region: pedido.region,
      comuna: pedido.comuna,
      indicaciones: pedido.indicaciones || '',
    },
    items: (pedido.items || []).map((item) => ({
      id: String(item.productoId),
      nombre: item.nombre,
      imagen: item.imagenUrl,
      precio: item.precioUnitario,
      precio_original: item.precioOriginal > item.precioUnitario ? item.precioOriginal : undefined,
      qty: item.cantidad,
    })),
    subtotal: pedido.subtotal,
    iva: pedido.iva,
    shipping: pedido.despacho,
    total: pedido.total,
  }
}
