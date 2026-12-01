// Restricción por rol en el frontend: un cliente que entra a /admin ve "Acceso restringido" y no el panel.
// El rol se confirma con el backend (GET /api/auth/me), que se simula con vi.fn.
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import App from '../App.jsx'
import { setSession } from '../js/storage.js'

const usuarioCliente = { id: 2, username: 'cliente@gmail.com', nombre: 'Juan Pérez', correo: 'cliente@gmail.com', rol: 'USER' }

function respuesta(status, body) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

afterEach(() => {
  window.history.pushState({}, '', '/')
})

describe('acceso restringido por rol', () => {
  test('un cliente que entra a /admin ve "Acceso restringido" y no el panel', async () => {
    window.history.pushState({}, '', '/admin')
    setSession({ ...usuarioCliente, rol: 'cliente', token: 'acceso-cliente', refreshToken: 'r' })
    vi.stubGlobal('fetch', vi.fn((url) => respuesta(200, url === '/api/auth/me' ? usuarioCliente : [])))

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Acceso restringido' })).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('cliente@gmail.com')
    expect(screen.getByRole('link', { name: 'Volver a la tienda' }).getAttribute('href')).toBe('/')
    expect(screen.queryByText('Resumen general')).toBeNull()
    expect(fetch).toHaveBeenCalledWith('/api/auth/me', expect.objectContaining({ headers: { Authorization: 'Bearer acceso-cliente' } }))
  })
})
