# Documento de integración — HuertoHogar

Cómo se conectan el frontend (React + Vite) y el backend (Spring Boot + JWT + MySQL).

## 1. Arquitectura

```
Navegador (React, puerto 5173)
   │  fetch('/api/...')  +  Authorization: Bearer <token>
   ▼
Vite dev server ── proxy /api ──► Spring Boot (puerto 8080) ──► MySQL en Docker (puerto 3306)
```

- En desarrollo, `vite.config.js` reenvía `/api` a `http://localhost:8080`, así el frontend no necesita escribir la URL del servidor.
- El backend también permite CORS desde `http://localhost:5173` (`app.cors-origins`), por si se llama directo.
- Todas las llamadas del frontend están en `src/js/api.js`.

## 2. Qué guarda cada lado

| Dato | Dónde vive |
|---|---|
| Productos, categorías, usuarios, pedidos | Backend (MySQL) |
| Precios finales, IVA, despacho, descuento de stock | Backend (`PedidoService`) |
| Sesión: datos del usuario, rol, token y token de renovación | Navegador (`localStorage`, clave `sesion_activa`) |
| Carrito y fecha de entrega preferida | Navegador (`localStorage`) |
| Pedido rechazado por el pago simulado | Navegador (no llega al backend) |

## 3. Autenticación y sesión

1. **Login** (`LoginPage` → `login()` → `POST /api/auth/login`). El backend responde:
   ```json
   { "token": "...", "refreshToken": "...", "tipo": "Bearer", "expiraEnSegundos": 86400,
     "username": "admin", "rol": "ADMIN", "usuario": { "id": 1, "nombre": "...", "correo": "...", "rol": "ADMIN" } }
   ```
   El frontend guarda la sesión en `localStorage` y redirige según el rol: ADMIN al panel (`/admin`), USER a la tienda.
2. **Envío del token**: cada petición protegida agrega `Authorization: Bearer <token>`.
3. **Renovación**: antes de enviar, si al token le quedan menos de 30 segundos, se pide uno nuevo a `POST /api/auth/refresh`. Si el servidor igual responde 401, se renueva y se repite la petición una vez. Si la renovación falla (token de renovación vencido), se cierra la sesión y se lleva al usuario a `/cuenta?sesion=expirada`.
4. **Sesión al recargar**: como la sesión está en `localStorage`, sobrevive a la recarga. Al cargar cualquier página, `App.jsx` llama a `GET /api/auth/me` para confirmar que el token sigue vigente y actualizar nombre y rol.
5. **Cerrar sesión**: borra la sesión del navegador.

## 4. Protección por rol

Hay dos capas:

- **Servidor (la que decide)**: `SecurityConfig` exige rol ADMIN para administrar productos, categorías, pedidos, usuarios y reportes. Sin token → 401; con token de cliente → 403.
- **Frontend (qué se muestra)**:
  - `ProtectedAdmin` no confía en el rol guardado en `localStorage`: antes de mostrar el panel pregunta el rol al servidor (`/api/auth/me`). Un cliente que edite su `localStorage` para ponerse `admin` es redirigido a la tienda.
  - La cabecera muestra "Panel admin" solo al administrador; el perfil del cliente muestra "Mis pedidos".

## 5. Flujo de compra

1. El cliente arma el carrito (local) con productos del catálogo (`GET /api/productos`).
2. En `/checkout` se muestra una vista previa de totales con las mismas reglas del servidor.
3. Si el pago simulado se aprueba, se envía `POST /api/pedidos` solo con `productoId` y `cantidad` de cada línea, más los datos de entrega. Si hay sesión, se envía el token y el pedido queda asociado a la cuenta.
4. El backend, en una transacción: busca cada producto con bloqueo, valida stock, aplica el descuento, calcula neto, IVA (19 %) y despacho ($2.990, gratis desde $25.000), descuenta el stock y genera el código `HH-xxxxx`.
5. Si falta stock responde 409 con el mensaje, que el checkout muestra sin vaciar el carrito.
6. Con la respuesta, el frontend guarda la boleta, vacía el carrito y muestra `/compra/exitosa`.
7. El cliente puede rastrear el pedido en `/seguimiento` (`GET /api/pedidos/seguimiento/{codigo}`), y el administrador cambiar su estado en `/admin/ordenes`.

## 6. Correspondencia de pantallas y endpoints

| Pantalla | Endpoints |
|---|---|
| Inicio, Catálogo, Ofertas, Categorías, Detalle | `GET /api/productos` |
| Iniciar sesión | `POST /api/auth/login` |
| Registro | `POST /api/auth/registro` |
| Perfil | `PUT /api/usuarios/me`, `GET /api/pedidos/mis-pedidos` |
| Checkout | `POST /api/pedidos` |
| Seguimiento | `GET /api/pedidos/seguimiento/{codigo}` |
| Admin · Dashboard | `GET /api/reportes/resumen`, `GET /api/pedidos` |
| Admin · Órdenes | `GET /api/pedidos`, `PUT /api/pedidos/{id}/estado` |
| Admin · Productos / Stock crítico | `GET/POST/PUT/DELETE /api/productos` |
| Admin · Categorías | `GET/POST/PUT/DELETE /api/categorias` |
| Admin · Usuarios | `GET/POST/PUT/DELETE /api/usuarios`, `GET /api/usuarios/{id}/pedidos` |
| Admin · Reportes | `GET /api/reportes/resumen` |

## 7. Formato de errores

Todos los errores del backend tienen la forma `{"error": "mensaje"}`; las validaciones agregan `"campos": {"campo": "mensaje"}`. `api.js` lanza un `ApiError` con ese mensaje y su código HTTP, y cada pantalla lo muestra.

| Código | Significado |
|---|---|
| 400 | Datos inválidos |
| 401 | Sin token, token vencido o credenciales incorrectas |
| 403 | El rol no tiene permiso |
| 404 | No existe |
| 409 | Conflicto (correo repetido, stock insuficiente, categoría con productos) |

## 8. Cómo probar la integración

1. `docker compose up -d` y `mvn spring-boot:run` en el backend; `npm run dev` en el frontend.
2. Abrir http://localhost:5173, iniciar sesión con `admin` / `admin123` → se abre el panel.
3. En las herramientas del navegador (Red), verificar que las peticiones a `/api/...` llevan `Authorization: Bearer ...`.
4. Recargar la página: la sesión sigue activa.
5. Cerrar sesión, entrar como `cliente@gmail.com` / `cliente123` y comprar: el stock baja en el panel admin.
6. Como cliente, abrir `/admin`: redirige a la tienda. En Swagger, `POST /api/productos` con el token del cliente responde 403.
7. Pruebas automáticas: `mvn test` (backend) y `npm run test:run` (frontend).
