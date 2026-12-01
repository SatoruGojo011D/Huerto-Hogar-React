// Stock crítico: solo se listan productos con 10 o menos unidades, de menor a mayor. La API del backend se simula con vi.fn (mock).
import { describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AdminCriticalProductsPage } from '../pages/AdminCriticalProductsPage.jsx'

describe('AdminCriticalProductsPage', () => {
  test('lista solo los productos con stock crítico, ordenados de menor a mayor', async () => {
    const productos = [
      { id: 1, nombre: 'Manzanas Fuji', categoria: 'Frutas Frescas', precio: 1200, stock: 8 },
      { id: 2, nombre: 'Naranjas Valencia', categoria: 'Frutas Frescas', precio: 1000, stock: 3 },
      { id: 3, nombre: 'Plátanos Cavendish', categoria: 'Frutas Frescas', precio: 800, stock: 11 },
    ]
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(productos) })))

    render(<AdminCriticalProductsPage />)
    await screen.findByText('Naranjas Valencia')

    expect(fetch).toHaveBeenCalledWith('/api/productos', expect.objectContaining({ method: 'GET' }))
    const rows = screen.getAllByRole('row').slice(1)
    expect(rows.map((row) => row.cells[0].textContent)).toEqual(['Naranjas Valencia', 'Manzanas Fuji'])
    expect(rows.map((row) => row.cells[3].textContent)).toEqual(['3', '8'])
    expect(screen.queryByText('Plátanos Cavendish')).toBeNull()
  })
})
