import { useEffect, useMemo, useState } from 'react'
import { getProductos, toCatalogProduct } from '../js/api.js'

// Carga los productos del backend. Devuelve { productos, setProductos, loading, error };
// setProductos permite al panel admin reflejar cambios sin volver a pedir la lista.
export function useProductos() {
  const [state, setState] = useState({ productos: [], loading: true, error: '' })

  useEffect(() => {
    let active = true
    getProductos()
      .then((productos) => active && setState({ productos, loading: false, error: '' }))
      .catch((err) => active && setState({ productos: [], loading: false, error: err.message }))
    return () => { active = false }
  }, [])

  function setProductos(update) {
    setState((prev) => ({ ...prev, productos: typeof update === 'function' ? update(prev.productos) : update }))
  }

  return { ...state, setProductos }
}

// Productos en el formato de la tienda (tarjetas, catálogo, ofertas y ficha de producto).
export function useCatalogo() {
  const { productos, loading, error } = useProductos()
  const products = useMemo(() => productos.map(toCatalogProduct), [productos])
  return { products, loading, error }
}
