// Persistencia en localStorage: la sesión (usuario, rol, token JWT y token de renovación) y el carrito.
// Los usuarios, pedidos, productos y categorías viven en el backend (ver js/api.js).
// Emite eventos (hh:cart-change, hh:session-change) para que la cabecera se actualice.

export function readStorage(key, fallback) {
  try {
    const value = localStorage.getItem(key)
    return value === null ? fallback : JSON.parse(value)
  } catch {
    return fallback
  }
}

export function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function getSession() {
  return readStorage('sesion_activa', null)
}

export function setSession(user) {
  writeStorage('sesion_activa', user)
  window.dispatchEvent(new Event('hh:session-change'))
}

export function clearSession() {
  localStorage.removeItem('sesion_activa')
  window.dispatchEvent(new Event('hh:session-change'))
}

export function getCart() {
  const cart = readStorage('hh_carrito', [])
  if (!Array.isArray(cart)) return []
  return cart.filter((item) => item && typeof item === 'object' && item.id != null).map((item) => {
    const price = Number(item.precio)
    const quantity = Number(item.qty)
    return {
      ...item,
      precio: Number.isFinite(price) && price >= 0 ? price : 0,
      qty: Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1,
    }
  })
}

export function saveCart(cart) {
  const total = cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0)
  writeStorage('hh_carrito', cart)
  localStorage.setItem('hh_carrito_cantidad', String(total))
  window.dispatchEvent(new Event('hh:cart-change'))
  return total
}

export function addCartItem(product, quantity = 1) {
  const cart = getCart()
  const id = String(product.id)
  const amount = Math.max(1, Math.floor(Number(quantity) || 1))
  const item = cart.find((entry) => String(entry.id) === id)
  if (item) {
    item.qty = (Number(item.qty) || 0) + amount
  } else {
    const price = Number(product.discountedPrice ?? product.precio ?? product.price) || 0
    const cartItem = {
      id,
      nombre: product.nombre || product.name,
      precio: price,
      imagen: product.imagen || product.imagePath || 'img/manzanas-fuji.png',
      qty: amount,
    }
    const originalPrice = Number(product.precio ?? product.price) || 0
    if (price < originalPrice) cartItem.precio_original = originalPrice
    cart.push(cartItem)
  }
  return saveCart(cart)
}

// Convierte la etiqueta de categoría ("Frutas Frescas") en el identificador que usan los filtros ("frutas").
export function normalizeCategory(value) {
  const category = String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  if (category.includes('frut')) return 'frutas'
  if (category.includes('verd')) return 'verduras'
  if (category.includes('organ')) return 'organicos'
  if (category.includes('lact')) return 'lacteos'
  return category.split(/\s+/)[0] || 'otros'
}

export function getItemCount() {
  return getCart().reduce((sum, item) => {
    const quantity = Number(item.qty)
    return sum + (Number.isFinite(quantity) ? Math.max(0, quantity) : 0)
  }, 0)
}
export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + item.precio * item.qty, 0)
}
