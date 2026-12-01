// Flujo de pago aprobado: envía el pedido al backend (POST /api/pedidos, simulado con vi.fn), guarda la boleta
// que devuelve el servidor, vacía el carrito y va a la compra exitosa. Si el servidor rechaza (sin stock), muestra el error.
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CheckoutPage } from '../pages/CheckoutPage.jsx'
import { saveCart } from '../js/storage.js'
import { getLastOrder } from '../js/checkout.js'

const cart = [{ id: '1', nombre: 'Manzanas Fuji', precio: 1080, qty: 2, imagen: 'img/manzanas-fuji.png' }]

const pedidoServidor = {
  id: 7, codigo: 'HH-48213', fecha: '2026-11-26T10:00:00', fechaEntrega: null, estado: 1, estadoNombre: 'Confirmado', usuarioId: null,
  clienteNombre: 'Ana Soto', clienteCorreo: 'ana@gmail.com', calle: 'Los Olmos 123', departamento: null,
  region: 'Región Metropolitana de Santiago', comuna: 'Santiago', indicaciones: null,
  subtotal: 2160, iva: 410, despacho: 2990, total: 5560,
  items: [{ productoId: 1, nombre: 'Manzanas Fuji', imagenUrl: 'img/manzanas-fuji.png', precioOriginal: 1200, precioUnitario: 1080, cantidad: 2, subtotal: 2160 }],
}

function respuesta(status, body) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

async function pagar() {
  const onNavigate = vi.fn()
  const user = userEvent.setup()
  render(<CheckoutPage onNavigate={onNavigate} approve />)
  await user.type(screen.getByLabelText('Nombre'), 'Ana')
  await user.type(screen.getByLabelText('Apellidos'), 'Soto')
  await user.type(screen.getByLabelText('Correo'), 'ana@gmail.com')
  await user.type(screen.getByLabelText('Calle'), 'Los Olmos 123')
  await user.click(screen.getByRole('button', { name: /Pagar ahora/ }))
  return onNavigate
}

describe('CheckoutPage', () => {
  beforeEach(() => saveCart(cart))

  test('con pago aprobado registra el pedido en el backend, vacía el carrito y va a la compra exitosa', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(201, pedidoServidor)))
    const onNavigate = await pagar()

    await vi.waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/compra/exitosa?codigo=HH-48213'))
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('/api/pedidos')
    expect(options.method).toBe('POST')
    // Solo se envían id y cantidad: el precio y los totales los calcula el servidor.
    expect(JSON.parse(options.body).items).toEqual([{ productoId: 1, cantidad: 2 }])

    const order = getLastOrder()
    expect(order.code).toBe('HH-48213')
    expect(order.address.calle).toBe('Los Olmos 123')
    expect(order.total).toBe(order.subtotal + order.iva + order.shipping)
    expect(localStorage.getItem('hh_carrito')).toBe('[]')
  })

  test('si el backend responde sin stock, muestra el error y conserva el carrito', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(409, { error: 'Stock insuficiente para Manzanas Fuji: quedan 1.' })))
    const onNavigate = await pagar()

    expect(await screen.findByText('Stock insuficiente para Manzanas Fuji: quedan 1.')).toBeTruthy()
    expect(onNavigate).not.toHaveBeenCalled()
    expect(JSON.parse(localStorage.getItem('hh_carrito'))).toHaveLength(1)
  })
})
