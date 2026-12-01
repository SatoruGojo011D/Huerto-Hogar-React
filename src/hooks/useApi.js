import { useCallback, useEffect, useState } from 'react'

// Ejecuta una función que pide datos al backend (por ejemplo getPedidos) y devuelve
// { data, setData, loading, error, reload }.
// `key` identifica la consulta: si cambia (por ejemplo, otro id de usuario), los datos se vuelven a pedir.
export function useApi(loader, key = '') {
  const [state, setState] = useState({ data: null, loading: true, error: '' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let active = true
    loader()
      .then((data) => active && setState({ data, loading: false, error: '' }))
      .catch((err) => active && setState({ data: null, loading: false, error: err.message }))
    return () => { active = false }
    // Solo se vuelve a pedir cuando cambia la consulta (key) o se llama a reload().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version])

  const setData = useCallback((update) => {
    setState((prev) => ({ ...prev, data: typeof update === 'function' ? update(prev.data) : update }))
  }, [])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { ...state, setData, reload }
}
