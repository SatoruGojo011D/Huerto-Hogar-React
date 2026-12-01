// Datos de apoyo del panel de administración: imágenes disponibles para los productos.
// Productos, categorías, pedidos y usuarios vienen del backend (ver js/api.js).

export const imageOptions = [
  ['img/manzanas-fuji.png', 'Manzanas'], ['img/naranjas.jpg', 'Naranjas'], ['img/platanos.jpg', 'Plátanos'],
  ['img/zanahorias.png', 'Zanahorias'], ['img/espinaca.png', 'Espinaca'], ['img/pimentones.jpg', 'Pimentones'],
  ['img/miel-organica.png', 'Miel'], ['img/quinoa.jpg', 'Quinua'], ['img/leche.jpg', 'Leche'],
]

export const orderStatuses = ['Confirmado', 'En preparación', 'En camino', 'Entregado']

export function statusName(status) {
  return orderStatuses[(Number(status) || 1) - 1] || orderStatuses[0]
}

export function roleName(rol) {
  return rol === 'ADMIN' || rol === 'admin' ? 'Administrador' : 'Cliente'
}
