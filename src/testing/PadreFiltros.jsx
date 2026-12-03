// Componente de apoyo solo para pruebas: padre con estado que alimenta a FiltrosCatalogo y muestra un resumen de lo seleccionado.
import { useState } from 'react'
import FiltrosCatalogo from '../components/FiltrosCatalogo.jsx'

// Padre real con estado: permite comprobar que el componente controlado se actualiza.
export default function PadreFiltros({ onSearch }) {
  const [categories, setCategories] = useState([])
  const [prices, setPrices] = useState([])
  const [search, setSearch] = useState('')
  return (
    <>
      <FiltrosCatalogo
        categoryOptions={[['frutas-frescas', 'Frutas Frescas'], ['verduras-organicas', 'Verduras Orgánicas'], ['productos-lacteos', 'Productos Lácteos']]}
        categories={categories}
        setCategories={setCategories}
        prices={prices}
        setPrices={setPrices}
        search={search}
        setSearch={(value) => { setSearch(value); onSearch?.(value) }}
      />
      <output data-testid="resumen">{`${categories.join(',')}|${prices.join(',')}|${search}`}</output>
    </>
  )
}
