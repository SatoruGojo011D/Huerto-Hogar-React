// Página /admin/categorias: agregar, editar y eliminar las categorías del catálogo (/api/categorias).
// Renombrar una categoría actualiza sus productos en el backend; no se puede eliminar una categoría con productos.
import { useState } from 'react'
import { createCategoria, deleteCategoria, getCategorias, updateCategoria } from '../js/api.js'
import { useApi } from '../hooks/useApi.js'
import EstadoCarga from '../components/EstadoCarga.jsx'

export function AdminCategoriesPage() {
  const { data, loading, error, reload } = useApi(getCategorias)
  const [editing, setEditing] = useState(null)
  const [message, setMessage] = useState('')
  const categories = data || []

  async function submit(event) {
    event.preventDefault()
    const formElement = event.currentTarget
    const name = String(new FormData(formElement).get('category')).trim()
    if (!name) return
    try {
      if (editing) await updateCategoria(editing.id, name)
      else await createCategoria(name)
      setMessage(editing ? 'Categoría actualizada.' : 'Categoría agregada.')
      setEditing(null)
      formElement.reset()
      reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  async function remove(category) {
    if (!window.confirm(`¿Eliminar la categoría "${category.nombre}"?`)) return
    try {
      await deleteCategoria(category.id)
      setMessage('Categoría eliminada.')
      reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <section className="summary-box">
      <div className="products-toolbar"><div><h2 className="serif">Categorías</h2><p>Crea y modifica las categorías disponibles para clasificar productos.</p></div></div>
      <form className="category-form" onSubmit={submit}>
        <div className="form-group"><label htmlFor="category-name">{editing ? 'Editar categoría' : 'Nueva categoría'}</label><input id="category-name" name="category" key={editing?.id || 'new-category'} defaultValue={editing?.nombre || ''} maxLength="60" required /></div>
        <div className="form-actions"><button className="btn btn-primary" type="submit" disabled={loading || Boolean(error)}>{editing ? 'Guardar cambios' : 'Agregar categoría'}</button>{editing && <button className="btn btn-secondary" type="button" onClick={() => setEditing(null)}>Cancelar edición</button>}</div>
      </form>
      <p className="admin-feedback" aria-live="polite">{message}</p>
      <EstadoCarga loading={loading} error={error} />
      <div className="admin-table-wrap"><table className="admin-products-table">
        <thead><tr><th>Categoría</th><th>Productos</th><th>Acciones</th></tr></thead>
        <tbody>{categories.map((category) => (
          <tr key={category.id}><td className="product-name">{category.nombre}</td><td>{category.cantidadProductos}</td><td><div className="product-actions"><button className="btn btn-secondary" type="button" onClick={() => { setEditing(category); setMessage('') }}>Editar</button><button className="btn-action btn-delete" type="button" aria-label={`Eliminar ${category.nombre}`} onClick={() => remove(category)} disabled={category.cantidadProductos > 0} title={category.cantidadProductos > 0 ? 'Tiene productos asociados' : 'Eliminar categoría'}>×</button></div></td></tr>
        ))}</tbody>
      </table></div>
    </section>
  )
}
