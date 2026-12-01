// Sesión con JWT: el login guarda el token y el rol, cada petición protegida envía el token,
// un 401 dispara la renovación (refresh) y el rol se confirma con el backend, no con localStorage. La API se simula con vi.fn.
import { describe, expect, test, vi } from 'vitest'
import { getUsuarios, login, verifySession } from '../js/api.js'
import { getSession, setSession } from '../js/storage.js'

const usuarioAdmin = { id: 1, username: 'admin', nombre: 'Administrador', correo: 'admin@gmail.com', rol: 'ADMIN' }
const usuarioCliente = { id: 2, username: 'cliente@gmail.com', nombre: 'Juan Pérez', correo: 'cliente@gmail.com', rol: 'USER' }

function respuesta(status, body) {
  return Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(body) })
}

describe('sesión JWT', () => {
  test('el login guarda el token, el token de renovación y el rol de la tienda', async () => {
    vi.stubGlobal('fetch', vi.fn(() => respuesta(200, { token: 'acceso-1', refreshToken: 'renovar-1', rol: 'ADMIN', usuario: usuarioAdmin })))
    const session = await login('admin', 'admin123')
    expect(session).toMatchObject({ rol: 'admin', token: 'acceso-1', refreshToken: 'renovar-1', nombre: 'Administrador' })
    expect(getSession().token).toBe('acceso-1')
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ username: 'admin', password: 'admin123' })
  })

  test('envía el token y, si el servidor responde 401, renueva el token y repite la petición', async () => {
    setSession({ ...usuarioAdmin, rol: 'admin', token: 'vencido', refreshToken: 'renovar-1' })
    vi.stubGlobal('fetch', vi.fn((url, options) => {
      if (url === '/api/auth/refresh') return respuesta(200, { token: 'acceso-2', refreshToken: 'renovar-2', rol: 'ADMIN', usuario: usuarioAdmin })
      return options.headers.Authorization === 'Bearer acceso-2' ? respuesta(200, [usuarioAdmin]) : respuesta(401, { error: 'Token vencido' })
    }))

    expect(await getUsuarios()).toEqual([usuarioAdmin])
    expect(fetch.mock.calls.map(([url, options]) => [url, options.headers.Authorization])).toEqual([
      ['/api/usuarios', 'Bearer vencido'],
      ['/api/auth/refresh', undefined],
      ['/api/usuarios', 'Bearer acceso-2'],
    ])
    expect(getSession()).toMatchObject({ token: 'acceso-2', refreshToken: 'renovar-2' })
  })

  test('el rol lo decide el backend: un rol "admin" falsificado en localStorage se corrige', async () => {
    setSession({ ...usuarioCliente, rol: 'admin', token: 'acceso-cliente', refreshToken: 'r' })
    vi.stubGlobal('fetch', vi.fn(() => respuesta(200, usuarioCliente)))
    const session = await verifySession()
    expect(fetch).toHaveBeenCalledWith('/api/auth/me', expect.objectContaining({ headers: { Authorization: 'Bearer acceso-cliente' } }))
    expect(session.rol).toBe('cliente')
    expect(getSession().rol).toBe('cliente')
  })

  test('si el token y la renovación ya no son válidos, la sesión se cierra', async () => {
    setSession({ ...usuarioCliente, rol: 'cliente', token: 'vencido', refreshToken: 'vencido' })
    vi.stubGlobal('fetch', vi.fn(() => respuesta(401, { error: 'Tu sesión expiró.' })))
    expect(await verifySession()).toBeNull()
    expect(getSession()).toBeNull()
  })
})
