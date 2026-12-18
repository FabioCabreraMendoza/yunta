import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

/** Lleva al formulario del piloto en la landing (con HashRouter no se pueden usar anclas #id). */
export function usePilotCta() {
  const navigate = useNavigate()
  const location = useLocation()
  return useCallback(() => {
    const el = document.getElementById('piloto')
    if (location.pathname === '/' && el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      el.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
    } else navigate('/', { state: { scrollTo: 'piloto' } })
  }, [location.pathname, navigate])
}
