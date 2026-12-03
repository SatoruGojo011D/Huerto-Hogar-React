// Las categorías de la tienda vienen del backend: una categoría nueva (por ejemplo creada desde Swagger)
// aparece en /categorias aunque todavía no tenga productos. La API se simula con vi.fn.
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { CategoriesPage } from '../pages/CategoriesPage.jsx'
import { normalizeCategory } from '../js/storage.js'

const productos = [{ id: 1, nombre: 'Manzanas Fuji', categoria: 'Frutas Frescas', precio: 1200, descuento: 10, stock: 32, imagenUrl: 'img/manzanas-fuji.png' }]
const categorias = [
  { id: 1, nombre: 'Frutas Frescas', descripcion: null, cantidadProductos: 1 },
  { id: 5, nombre: 'Frutos Secos', descripcion: 'Nueces y almendras naturales.', cantidadProductos: 0 },
]

function respuesta(body) {
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body) })
}

afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('categorías desde el backend', () => {
  test('cada categoría tiene su propio identificador, aunque los nombres se parezcan', () => {
    expect(normalizeCategory('Frutas Frescas')).toBe('frutas-frescas')
    expect(normalizeCategory('Frutos Secos')).toBe('frutos-secos')
    expect(normalizeCategory('Productos Lácteos')).toBe('productos-lacteos')
  })

  test('una categoría nueva sin productos aparece en /categorias', async () => {
    window.history.pushState({}, '', '/categorias?categoria=frutos-secos')
    vi.stubGlobal('fetch', vi.fn((url) => respuesta(url === '/api/categorias' ? categorias : productos)))

    render(<CategoriesPage />)

    expect(await screen.findByRole('link', { name: /Frutos Secos/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Frutas Frescas/ })).toBeTruthy()
    expect(await screen.findByText('Aún no hay productos en esta categoría.')).toBeTruthy()
    expect(screen.getByText('Nueces y almendras naturales.')).toBeTruthy()
    expect(screen.queryByText('Manzanas Fuji')).toBeNull()
  })
})
