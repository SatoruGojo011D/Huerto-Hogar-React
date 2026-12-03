// Página /categorias: las categorías vienen del backend (GET /api/categorias), así aparecen también las nuevas
// creadas desde Swagger o el panel, aunque todavía no tengan productos. Debajo, los productos de la categoría elegida.
import { useMemo } from 'react'
import { addCartItem, normalizeCategory } from '../js/storage.js'
import { getCategorias } from '../js/api.js'
import { useApi } from '../hooks/useApi.js'
import { useCatalogo } from '../hooks/useProductos.js'
import TarjetaProducto from '../components/TarjetaProducto.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function CategoriesPage() {
  const { products: catalog, loading: loadingProducts, error: productsError } = useCatalogo()
  const { data, loading: loadingCategories, error: categoriesError } = useApi(getCategorias)
  const categories = useMemo(() => (data || []).map((categoria) => ({ slug: normalizeCategory(categoria.nombre), ...categoria })), [data])
  const selected = new URLSearchParams(window.location.search).get('categoria') || categories[0]?.slug
  const current = categories.find((categoria) => categoria.slug === selected)
  const visible = catalog.filter((product) => product.category === selected)
  const loading = loadingProducts || loadingCategories
  const error = productsError || categoriesError

  return (
    <main className="container py-5">
      <h2 className="cart-title serif">Categorías</h2>
      <nav aria-label="Categorías de productos" className="row g-3 mb-4">
        {categories.map((categoria) => (
          <div className="col-6 col-md-3" key={categoria.id}>
            <a href={`/categorias?categoria=${categoria.slug}`} className={`card text-center text-decoration-none h-100 p-3 ${categoria.slug === selected ? 'border-success' : ''}`} aria-current={categoria.slug === selected ? 'page' : undefined}>
              <strong>{categoria.nombre}</strong>
              <small className="text-body-secondary">{categoria.cantidadProductos} {categoria.cantidadProductos === 1 ? 'producto' : 'productos'}</small>
            </a>
          </div>
        ))}
      </nav>
      <EstadoCarga loading={loading} error={error} />
      {current && <h3 className="serif">{current.nombre}</h3>}
      {current?.descripcion && <p className="cart-subtitle">{current.descripcion}</p>}
      {!loading && !error && !current && <p className="sin-resultados">No encontramos esa categoría.</p>}
      {!loading && !error && current && visible.length === 0 && <p className="sin-resultados">Aún no hay productos en esta categoría.</p>}
      <div className="row g-3">
        {visible.map((product) => <div className="col-12 col-sm-6 col-lg-4 d-flex" key={product.id}><TarjetaProducto product={product} onAdd={addCartItem} /></div>)}
      </div>
    </main>
  )
}
