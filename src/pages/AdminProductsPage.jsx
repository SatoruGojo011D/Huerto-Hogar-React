// Página /admin/productos: listado del catálogo (backend) con acciones para editar o eliminar productos.
import { useState } from 'react'
import { deleteProducto } from '../js/api.js'
import { getDiscountedPrice, resolveProductImage } from '../js/products.js'
import { formatPrice } from '../js/format.js'
import { useProductos } from '../hooks/useProductos.js'
import EstadoCarga from '../components/EstadoCarga.jsx'
import MensajeEstado from '../components/MensajeEstado.jsx'

export function AdminProductsPage() {
  const { productos, setProductos, loading, error } = useProductos()
  const [message, setMessage] = useState('')

  async function remove(product) {
    if (!window.confirm(`¿Eliminar "${product.nombre}" del catálogo?`)) return
    try {
      await deleteProducto(product.id)
      setProductos((prev) => prev.filter((item) => item.id !== product.id))
      setMessage('')
    } catch (err) {
      setMessage(err.message)
    }
  }

  return <section className="summary-box"><div className="products-toolbar"><div><h2 className="serif">Administración de productos</h2><p>Gestiona el catálogo, los precios y los descuentos de la tienda.</p></div><a href="/admin/productos/nuevo" className="btn btn-primary">＋ Agregar producto</a></div><EstadoCarga loading={loading} error={error} /><MensajeEstado>{message}</MensajeEstado><div className="admin-table-wrap"><table className="admin-products-table"><thead><tr><th>Imagen</th><th>Nombre</th><th>Categoría</th><th>Precio normal</th><th>Descuento</th><th>Stock</th><th>Acciones</th></tr></thead><tbody>{productos.length ? productos.map((product) => <tr key={product.id}><td><img className="product-thumb" src={resolveProductImage(product.imagenUrl)} alt="" /></td><td className="product-name">{product.nombre}</td><td className="product-category">{product.categoria}</td><td className="product-price">{formatPrice(product.precio)}</td><td>{product.descuento > 0 ? `${product.descuento}% · ${formatPrice(getDiscountedPrice(product.precio, product.descuento))}` : '—'}</td><td>{product.stock}</td><td><div className="product-actions"><a className="btn-action btn-edit" href={`/admin/productos/editar?id=${encodeURIComponent(product.id)}`} aria-label={`Editar ${product.nombre}`}>Editar</a><button className="btn-action btn-delete" type="button" onClick={() => remove(product)} aria-label={`Eliminar ${product.nombre}`}>×</button></div></td></tr>) : !loading && <tr><td colSpan="7" className="table-empty">No hay productos en el catálogo.</td></tr>}</tbody></table></div></section>
}
