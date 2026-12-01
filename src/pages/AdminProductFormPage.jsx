// Formulario compartido para crear (/admin/productos/nuevo) y editar (/admin/productos/editar) productos; la prop `edit` distingue ambos casos.
// Guarda en el backend con el token JWT del administrador.
import { useState } from 'react'
import { createProducto, deleteProducto, getCategorias, updateProducto } from '../js/api.js'
import { resolveProductImage } from '../js/products.js'
import { imageOptions } from '../js/adminData.js'
import { useProductos } from '../hooks/useProductos.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function AdminProductFormPage({ edit = false }) {
  const id = new URLSearchParams(window.location.search).get('id')
  const { productos, loading, error } = useProductos()
  const { data: categorias, loading: loadingCategories, error: categoriesError } = useApi(getCategorias)
  if (loading || error || loadingCategories || categoriesError) {
    return <section className="card"><div className="card-body"><EstadoCarga loading={loading || loadingCategories} error={error || categoriesError} /></div></section>
  }

  const existing = edit ? productos.find((product) => String(product.id) === id) : null
  if (edit && !existing) return <section className="card"><div className="card-body"><p role="alert">No se encontró el producto.</p><a className="btn btn-secondary" href="/admin/productos">Volver a productos</a></div></section>

  const categories = categorias.map((categoria) => categoria.nombre)
  if (existing?.categoria && !categories.includes(existing.categoria)) categories.push(existing.categoria)
  return <FormularioProducto existing={existing} categories={categories.length ? categories : ['Otros']} />
}

function FormularioProducto({ existing, categories }) {
  const edit = Boolean(existing)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [image, setImage] = useState(existing?.imagenUrl || imageOptions[0][0])

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const nombre = String(form.get('name')).trim()
    const precio = Number(form.get('price'))
    const descuento = Number(form.get('discountPercent'))
    const stock = Number(form.get('stock'))
    if (!nombre || !Number.isFinite(precio) || precio <= 0 || !Number.isInteger(descuento) || descuento < 0 || descuento > 90 || !Number.isInteger(stock) || stock < 0) {
      setMessage('Completa nombre, precio mayor a cero, stock entero y un descuento entre 0% y 90%.')
      return
    }
    const payload = { ...existing, nombre, categoria: String(form.get('category')), precio, descuento, stock, imagenUrl: image }
    setSaving(true)
    try {
      if (edit) await updateProducto(existing.id, payload)
      else await createProducto(payload)
      window.location.href = '/admin/productos'
    } catch (err) {
      setMessage(err.message)
      setSaving(false)
    }
  }

  async function remove() {
    if (!window.confirm('¿Eliminar este producto?')) return
    try {
      await deleteProducto(existing.id)
      window.location.href = '/admin/productos'
    } catch (err) {
      setMessage(err.message)
    }
  }

  return <section className="card"><div className="card-header"><h2>{edit ? 'Modificar detalles' : 'Detalles del producto'}</h2></div><div className="card-body"><form className="form" onSubmit={submit}><div className="form-group"><label htmlFor="product-name">Nombre del producto *</label><input id="product-name" name="name" defaultValue={existing?.nombre || ''} required /></div><div className="form-group"><label htmlFor="product-category">Categoría *</label><select id="product-category" name="category" defaultValue={existing?.categoria || categories[0]}>{categories.map((category) => <option key={category}>{category}</option>)}</select></div><div className="form-row"><div className="form-group"><label htmlFor="product-price">Precio normal (CLP) *</label><input id="product-price" name="price" type="number" min="1" defaultValue={existing?.precio || ''} required /></div><div className="form-group"><label htmlFor="product-discount">Descuento (%)</label><input id="product-discount" name="discountPercent" type="number" min="0" max="90" step="1" defaultValue={existing?.descuento || 0} /><span className="texto-ayuda">Usa 0 para no publicar una oferta; máximo 90%.</span></div><div className="form-group"><label htmlFor="product-stock">Stock disponible *</label><input id="product-stock" name="stock" type="number" min="0" step="1" defaultValue={existing?.stock ?? ''} placeholder="Ej: 25" required /></div></div><fieldset className="form-group image-picker-field"><legend>Imagen del producto</legend><div className="image-picker">{imageOptions.map(([path, label]) => <label className="image-option" key={path}><input type="radio" name="product-image" checked={image === path} onChange={() => setImage(path)} /><img src={resolveProductImage(path)} alt="" /><span>{label}</span></label>)}</div></fieldset><p className="form-message" aria-live="polite">{message}</p><div className="form-actions"><button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : edit ? 'Actualizar producto' : 'Guardar producto'}</button>{edit && <button className="btn btn-danger" type="button" onClick={remove}>Eliminar</button>}<a href="/admin/productos" className="btn btn-secondary">Cancelar</a></div></form></div></section>
}
