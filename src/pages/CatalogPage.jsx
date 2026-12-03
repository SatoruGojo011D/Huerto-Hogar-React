// Página /catalogo: búsqueda y filtros (FiltrosCatalogo) y grilla responsive de TarjetaProducto.
import { useMemo, useState } from 'react'
import { addCartItem, normalizeCategory } from '../js/storage.js'
import { getCategorias } from '../js/api.js'
import { useApi } from '../hooks/useApi.js'
import { useCatalogo } from '../hooks/useProductos.js'
import FiltrosCatalogo from '../components/FiltrosCatalogo.jsx'
import TarjetaProducto from '../components/TarjetaProducto.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function CatalogPage() {
  const [categories, setCategories] = useState([])
  const [prices, setPrices] = useState([])
  const [search, setSearch] = useState('')
  const { products: catalog, loading, error } = useCatalogo()
  // Las opciones del filtro son las categorías del backend, incluidas las creadas desde Swagger o el panel.
  const { data: categorias } = useApi(getCategorias)
  const categoryOptions = useMemo(() => (categorias || []).map((categoria) => [normalizeCategory(categoria.nombre), categoria.nombre]), [categorias])
  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return catalog.filter((product) => {
      const categoryMatches = categories.length === 0 || categories.includes(product.category)
      const priceMatches = prices.length === 0 || prices.some((range) => (
        range === 'bajo' ? product.price < 1000 : range === 'medio' ? product.price >= 1000 && product.price <= 3000 : product.price > 3000
      ))
      return categoryMatches && priceMatches && product.name.toLowerCase().includes(normalizedSearch)
    })
  }, [catalog, categories, prices, search])

  return (
    <main className="container catalog-page py-5">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-2 mb-4">
        <div><h2 className="cart-title serif mb-1">Catálogo de productos</h2><p className="cart-subtitle mb-0">Selecciona productos frescos directamente traídos de la granja.</p></div>
        <span className="badge rounded-pill text-bg-success align-self-start align-self-md-end">{filteredProducts.length} productos</span>
      </div>
      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-3"><FiltrosCatalogo categoryOptions={categoryOptions} categories={categories} setCategories={setCategories} prices={prices} setPrices={setPrices} search={search} setSearch={setSearch} /></div>
        <section className="col-12 col-lg-9" aria-label="Resultados del catálogo">
          <div className="row g-3 catalog-results">
            <EstadoCarga loading={loading} error={error} className="col-12" />
            {!loading && !error && filteredProducts.length === 0 && <p className="sin-resultados col-12">No encontramos productos con esos filtros.</p>}
            {filteredProducts.map((product) => <div className="col-12 col-sm-6 col-xl-4 d-flex" key={product.id}><TarjetaProducto product={product} onAdd={addCartItem} /></div>)}
          </div>
        </section>
      </div>
    </main>
  )
}
