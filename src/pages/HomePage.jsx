// Página de inicio (/): sección principal (hero) y productos destacados con TarjetaProducto en modo `featured`.
import { addCartItem } from '../js/storage.js'
import { useCatalogo } from '../hooks/useProductos.js'
import TarjetaProducto from '../components/TarjetaProducto.jsx'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function HomePage() {
  const { products, loading, error } = useCatalogo()
  const featured = products.slice(0, 4)
  return (
    <main>
      <section className="home-hero">
        <div className="home-hero__content container">
          <div>
            <span className="section-kicker">🌱 Cosecha de la semana</span>
            <h2 className="serif">Del campo directo a tu mesa</h2>
            <p>Productos frescos, orgánicos y cosechados por pequeños productores locales el día anterior a tu entrega.</p>
            <div className="hero-actions"><a href="/catalogo" className="btn-checkout home-btn">Ver Catálogo</a><a href="/nosotros" className="btn-secondary home-btn">Nuestra historia</a></div>
            <ul className="hero-points"><li>Entrega local</li><li>Sin intermediarios</li><li>Productos frescos</li></ul>
          </div>
        </div>
      </section>
      <section className="container home-section">
        <div className="section-heading"><span className="section-kicker">Lo más elegido</span><h2 className="serif">Productos destacados</h2></div>
        <EstadoCarga loading={loading} error={error} />
        <div className="row g-4">
          {featured.map((product) => <div className="col-12 col-sm-6 col-lg-3" key={product.id}><TarjetaProducto product={product} featured onAdd={addCartItem} /></div>)}
        </div>
      </section>
    </main>
  )
}
