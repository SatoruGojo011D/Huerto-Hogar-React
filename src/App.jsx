// Componente raíz: mapas de rutas públicas y de administración, título de cada pestaña, protección del panel admin (ProtectedAdmin) y página 404.
// No usa react-router: compara window.location.pathname con los mapas de rutas.
import { useEffect, useState } from 'react'
import './styles/variables.css'
import './styles/reset.css'
import './styles/header.css'
import './styles/footer.css'
import './styles/buttons.css'
import './styles/home.css'
import './styles/catalogo.css'
import './styles/carrito.css'
import './styles/forms.css'
import './styles/perfil.css'
import './styles/seguimiento.css'
import './styles/producto-detalle.css'
import './styles/nosotros.css'
import './styles/blog.css'
import './styles/admin.css'
import './App.css'
import CabeceraSitio from './components/CabeceraSitio.jsx'
import PieSitio from './components/PieSitio.jsx'
import PanelAdmin from './components/PanelAdmin.jsx'
import { getSession } from './js/storage.js'
import { verifySession } from './js/api.js'
import { HomePage } from './pages/HomePage.jsx'
import { CatalogPage } from './pages/CatalogPage.jsx'
import { OffersPage } from './pages/OffersPage.jsx'
import { ProductDetailPage } from './pages/ProductDetailPage.jsx'
import { CartPage } from './pages/CartPage.jsx'
import { AboutPage } from './pages/AboutPage.jsx'
import { BlogPage } from './pages/BlogPage.jsx'
import { ContactPage } from './pages/ContactPage.jsx'
import { TrackingPage } from './pages/TrackingPage.jsx'
import { LoginPage } from './pages/LoginPage.jsx'
import { RegisterPage } from './pages/RegisterPage.jsx'
import { ProfilePage } from './pages/ProfilePage.jsx'
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx'
import { AdminOrdersPage } from './pages/AdminOrdersPage.jsx'
import { AdminProductsPage } from './pages/AdminProductsPage.jsx'
import { AdminProductFormPage } from './pages/AdminProductFormPage.jsx'
import { AdminCriticalProductsPage } from './pages/AdminCriticalProductsPage.jsx'
import { AdminCategoriesPage } from './pages/AdminCategoriesPage.jsx'
import { AdminUsersPage } from './pages/AdminUsersPage.jsx'
import { AdminUserFormPage } from './pages/AdminUserFormPage.jsx'
import { AdminUserHistoryPage } from './pages/AdminUserHistoryPage.jsx'
import { AdminReportsPage } from './pages/AdminReportsPage.jsx'
import { CategoriesPage } from './pages/CategoriesPage.jsx'
import { CheckoutPage } from './pages/CheckoutPage.jsx'
import { PurchaseResultPage } from './pages/PurchaseResultPage.jsx'
import { Pag1Bootstrap } from './pages/Pag1Bootstrap.jsx'
import { Pag2Bootstrap } from './pages/Pag2Bootstrap.jsx'
import { Pag3Bootstrap } from './pages/Pag3Bootstrap.jsx'

const publicRoutes = {
  '/': { title: 'HuertoHogar | Frescura del Campo a tu Mesa', active: '/', Page: HomePage },
  '/catalogo': { title: 'HuertoHogar | Catálogo de Productos', active: '/catalogo', Page: CatalogPage },
  '/categorias': { title: 'HuertoHogar | Categorías', active: '/categorias', Page: CategoriesPage },
  '/ofertas': { title: 'HuertoHogar | Ofertas', active: '/ofertas', Page: OffersPage },
  '/producto': { title: 'HuertoHogar | Detalle de Producto', active: '/catalogo', Page: ProductDetailPage },
  '/carrito': { title: 'HuertoHogar | Mi carrito', active: '', Page: CartPage },
  '/checkout': { title: 'HuertoHogar | Pago', active: '', Page: CheckoutPage },
  '/compra/exitosa': { title: 'HuertoHogar | Compra exitosa', active: '', Page: () => <PurchaseResultPage success /> },
  '/compra/error': { title: 'HuertoHogar | Error en el pago', active: '', Page: () => <PurchaseResultPage success={false} /> },
  '/nosotros': { title: 'HuertoHogar | Nosotros', active: '/nosotros', Page: AboutPage },
  '/blog': { title: 'HuertoHogar | Blog', active: '/blog', Page: BlogPage },
  '/contacto': { title: 'HuertoHogar | Contacto', active: '/contacto', Page: ContactPage },
  '/seguimiento': { title: 'HuertoHogar | Seguimiento', active: '/seguimiento', Page: TrackingPage },
  '/cuenta': { title: 'HuertoHogar | Iniciar sesión', active: '', Page: LoginPage },
  '/registro': { title: 'HuertoHogar | Crear cuenta', active: '', Page: RegisterPage },
  '/perfil': { title: 'HuertoHogar | Mi perfil', active: '', Page: ProfilePage },
  '/bootstrap/alertas': { title: 'HuertoHogar | Bootstrap: alertas y botones', active: '', Page: Pag1Bootstrap },
  '/bootstrap/productos': { title: 'HuertoHogar | Bootstrap: productos', active: '', Page: Pag2Bootstrap },
  '/bootstrap/ayuda': { title: 'HuertoHogar | Bootstrap: ayuda', active: '', Page: Pag3Bootstrap },
}

const adminRoutes = {
  '/admin': ['Dashboard - HuertoHogar', 'Resumen general', AdminDashboardPage],
  '/admin/ordenes': ['HuertoHogar | Órdenes y boletas', 'Órdenes y boletas', AdminOrdersPage],
  '/admin/productos': ['HuertoHogar | Administración de productos', 'Administración de productos', AdminProductsPage],
  '/admin/productos/nuevo': ['HuertoHogar | Nuevo producto', 'Agregar nuevo producto', () => <AdminProductFormPage />],
  '/admin/productos/editar': ['HuertoHogar | Editar producto', 'Editar producto', () => <AdminProductFormPage edit />],
  '/admin/productos-criticos': ['HuertoHogar | Stock crítico', 'Productos con stock crítico', AdminCriticalProductsPage],
  '/admin/categorias': ['HuertoHogar | Categorías', 'Administración de categorías', AdminCategoriesPage],
  '/admin/usuarios': ['HuertoHogar | Administración de usuarios', 'Administración de usuarios', AdminUsersPage],
  '/admin/usuarios/nuevo': ['HuertoHogar | Nuevo usuario', 'Registrar usuario', () => <AdminUserFormPage />],
  '/admin/usuarios/editar': ['HuertoHogar | Editar usuario', 'Editar usuario', () => <AdminUserFormPage edit />],
  '/admin/usuarios/historial': ['HuertoHogar | Historial de compras', 'Historial de compras del usuario', AdminUserHistoryPage],
  '/admin/reportes': ['HuertoHogar | Reportes', 'Reportes de ventas', AdminReportsPage],
  '/admin/perfil': ['HuertoHogar | Perfil de administrador', 'Perfil de administrador', () => <ProfilePage adminMode />],
}

// El panel exige una sesión de administrador. El rol NO se toma de localStorage (se podría falsificar desde el
// navegador): se le pregunta al backend con el token (GET /api/auth/me). Además, cada dato del panel viene de
// endpoints que el servidor solo responde a tokens con rol ADMIN.
// Estados: 'checking' (preguntando al backend), 'ok' (es ADMIN), 'forbidden' (sesión de cliente),
// 'login' (sin sesión válida) y 'offline' (el backend no responde).
function ProtectedAdmin({ title, Page }) {
  const [status, setStatus] = useState(() => (getSession()?.token ? 'checking' : 'login'))

  useEffect(() => {
    if (status !== 'checking') return undefined
    let active = true
    verifySession()
      .then((session) => {
        if (!active) return
        if (!session) setStatus('login')
        else setStatus(session.rol === 'admin' ? 'ok' : 'forbidden')
      })
      .catch(() => active && setStatus('offline'))
    return () => { active = false }
  }, [status])

  useEffect(() => {
    // Sin sesión válida: a iniciar sesión.
    if (status === 'login') window.location.replace('/cuenta')
  }, [status])

  if (status === 'checking') return <main className="container py-5"><p className="sin-resultados" role="status">Verificando sesión…</p></main>
  if (status === 'offline') return <main className="container py-5"><p className="form-error" role="alert">No se pudo conectar con el servidor. Revisa que el backend esté encendido y recarga la página.</p></main>
  if (status === 'forbidden') return <AccesoRestringido />
  if (status !== 'ok') return null
  return <PanelAdmin title={title}><Page /></PanelAdmin>
}

// Pantalla para un cliente que intenta entrar al panel de administración (restricción por rol).
// El panel no se dibuja; el backend además responde 403 a cualquier endpoint de administración con su token.
function AccesoRestringido() {
  const session = getSession()
  useEffect(() => {
    document.title = 'HuertoHogar | Acceso restringido'
  }, [])
  return (
    <>
      <CabeceraSitio />
      <main className="container not-found">
        <span className="section-kicker">403</span>
        <h2 className="serif">Acceso restringido</h2>
        <p role="alert">Esta sección es solo para administradores. Tu cuenta{session?.username ? ` (${session.username})` : ''} tiene rol Cliente.</p>
        <a className="btn-checkout" href="/">Volver a la tienda</a>
      </main>
      <PieSitio />
    </>
  )
}

function NotFoundPage() {
  return <main className="container not-found"><span className="section-kicker">404</span><h2 className="serif">No encontramos esa página</h2><p>La dirección puede haber cambiado o no existir.</p><a className="btn-checkout" href="/">Volver al inicio</a></main>
}

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const adminRoute = adminRoutes[path]
  const route = publicRoutes[path]
  const routeTitle = adminRoute?.[0] || route?.title || 'HuertoHogar'

  useEffect(() => {
    document.title = routeTitle
  }, [routeTitle])

  // Al recargar una página pública se comprueba con el backend que la sesión guardada siga vigente
  // (renueva el token si hace falta y actualiza nombre y rol). Si ya no es válida, se cierra sin redirigir.
  useEffect(() => {
    if (!adminRoute) verifySession().catch(() => {})
  }, [adminRoute])

  if (adminRoute) {
    const [, title, Page] = adminRoute
    return <ProtectedAdmin title={title} Page={Page} />
  }
  if (!route) return <><CabeceraSitio /><NotFoundPage /><PieSitio /></>
  const { Page, active } = route
  return <><CabeceraSitio active={active} /><Page /><PieSitio /></>
}

export default App
