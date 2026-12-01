// Aviso mientras se cargan datos del backend o si la carga falla. No muestra nada cuando ya hay datos.
import MensajeEstado from './MensajeEstado.jsx'

export default function EstadoCarga({ loading, error, className = '' }) {
  if (loading) return <p className={`sin-resultados ${className}`.trim()} role="status">Cargando productos…</p>
  return <MensajeEstado className={className}>{error}</MensajeEstado>
}
