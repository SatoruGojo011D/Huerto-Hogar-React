# Manual de usuario — HuertoHogar

> Los recuadros **[Pantallazo: ...]** indican dónde pegar la captura de cada paso. Toma las capturas con el backend y el frontend encendidos (ver README).

## 1. Puesta en marcha

1. Abrir Docker Desktop.
2. En la carpeta `Huerto-Hogar-Backend`: `docker compose up -d` y luego `mvn spring-boot:run`.
3. En la carpeta `Huerto-Hogar-Frontend`: `npm install` (solo la primera vez) y `npm run dev`.
4. Abrir http://localhost:5173.

**[Pantallazo: terminal con el backend iniciado ("Started DemoApplication")]**

## 2. Cliente

### 2.1 Navegar el catálogo
Desde el menú: **Catálogo** (buscar y filtrar), **Categorías**, **Ofertas** (productos con descuento). Al hacer clic en un producto se abre su ficha con precio, stock, origen y prácticas de cultivo.

**[Pantallazo: catálogo con filtros]**
**[Pantallazo: detalle de producto]**

### 2.2 Crear una cuenta
**Mi cuenta → Regístrate aquí.** Completar nombre, correo (@gmail.com o @hotmail.com), teléfono y dirección (opcionales), contraseña (8 caracteres con letras y números) y aceptar los términos. Si el correo ya existe, se muestra un aviso.

**[Pantallazo: formulario de registro con validaciones]**

### 2.3 Iniciar sesión
**Mi cuenta**, ingresar correo y contraseña. Cuenta de prueba: `cliente@gmail.com` / `cliente123`. Al entrar aparece "Hola, <nombre>" en la cabecera. La sesión se mantiene aunque se recargue la página.

**[Pantallazo: login]**
**[Pantallazo: cabecera con la sesión iniciada]**

### 2.4 Comprar
1. Agregar productos con **Añadir al Carrito**.
2. Abrir el carrito (🛒), ajustar cantidades y presionar **Ir a pagar**.
3. Completar datos del cliente y dirección (región y comuna) y presionar **Pagar ahora**.
4. Se muestra la boleta con el código del pedido (HH-xxxxx), el neto, el IVA, el despacho y el total. Se puede imprimir o enviar por correo.

Para probar un rechazo, marcar **Simular compra rechazada** y elegir el motivo: el carrito se conserva para reintentar.
Si un producto ya no tiene stock suficiente, el checkout avisa cuántas unidades quedan.

**[Pantallazo: carrito]**
**[Pantallazo: checkout]**
**[Pantallazo: compra exitosa con boleta]**
**[Pantallazo: compra rechazada]**

### 2.5 Seguimiento
Menú **Seguimiento**: ingresar el código del pedido y presionar **Rastrear** para ver su etapa (Confirmado, En preparación, En camino, Entregado). También se puede guardar una fecha de entrega preferida.

**[Pantallazo: seguimiento de un pedido]**

### 2.6 Mi perfil
Clic en "Hola, <nombre>". Permite cambiar nombre, correo, teléfono, dirección y contraseña (pide la actual), y muestra **Mis pedidos** con su estado. **Cerrar sesión** está en la cabecera y en el perfil.

**[Pantallazo: perfil con mis pedidos]**

## 3. Administrador

Iniciar sesión con `admin` / `admin123`. Se abre el panel de administración. Solo las cuentas con rol ADMIN pueden entrar; un cliente que intente abrir `/admin` vuelve a la tienda.

### 3.1 Dashboard
Ventas registradas, productos en catálogo, usuarios, pedidos, productos con stock crítico y actividad reciente.

**[Pantallazo: dashboard]**

### 3.2 Órdenes / boletas
Lista de pedidos con fecha, cliente y total. El selector **Estado** cambia la etapa del pedido (el cliente la ve en Seguimiento). **Ver boleta** muestra el detalle y permite imprimirla.

**[Pantallazo: órdenes]**
**[Pantallazo: boleta en el panel]**

### 3.3 Productos
**Productos** lista el catálogo. **＋ Agregar producto** abre el formulario (nombre, categoría, precio, descuento 0–90 %, stock e imagen). **Editar** modifica un producto y **×** lo elimina.

**[Pantallazo: listado de productos]**
**[Pantallazo: formulario de producto]**

### 3.4 Stock crítico
Productos con 10 unidades o menos, de menor a mayor, con acceso directo a **Actualizar stock**.

**[Pantallazo: stock crítico]**

### 3.5 Categorías
Agregar, renombrar (también cambia la categoría de sus productos) y eliminar categorías. Una categoría con productos no se puede eliminar.

**[Pantallazo: categorías]**

### 3.6 Usuarios
Lista de cuentas con su rol. **＋ Crear usuario** permite elegir rol Cliente o Administrador. **Editar** cambia datos, rol o contraseña; **Historial** muestra las compras del usuario. No se puede eliminar ni cambiar el rol de la propia cuenta.

**[Pantallazo: usuarios]**
**[Pantallazo: historial de compras de un usuario]**

### 3.7 Reportes
Ventas totales, ticket promedio, órdenes por estado y productos más vendidos.

**[Pantallazo: reportes]**

### 3.8 Perfil y cierre de sesión
**Perfil** edita los datos del administrador. **Cerrar sesión** está al final del menú lateral; **Tienda** vuelve al sitio público.

## 4. Documentación de la API (Swagger)

Abrir http://localhost:8080/swagger-ui.html.
1. Ejecutar `POST /api/auth/login` con `{"username":"admin","password":"admin123"}`.
2. Copiar el `token` de la respuesta.
3. Presionar **Authorize**, pegar el token y confirmar.
4. Probar cualquier endpoint protegido.

**[Pantallazo: Swagger UI con la lista de endpoints]**
**[Pantallazo: respuesta del login en Swagger]**

## 5. Problemas frecuentes

| Mensaje | Solución |
|---|---|
| "No se pudo conectar con el servidor" | Encender el backend (`mvn spring-boot:run`) y Docker. |
| "Tu sesión expiró" | Iniciar sesión otra vez (la renovación dura 7 días). |
| "Tu carrito tiene productos que ya no están disponibles" | Vaciar el carrito y agregar los productos de nuevo desde el catálogo. |
| El backend no arranca: "Communications link failure" | MySQL no está encendido: `docker compose up -d`. |
