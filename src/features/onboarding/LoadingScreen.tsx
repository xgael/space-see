// Pantalla full-screen mientras `store.loading === true`.

import { useSpaceSeeStore } from '@/app/store'

export function LoadingScreen() {
  const loading = useSpaceSeeStore((s) => s.loading)
  if (!loading) return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-space-bg"
    >
      <h1 className="font-mono text-4xl tracking-tight text-space-cyan">Space See</h1>
      <p className="mt-3 text-sm text-space-text-dim">
        Cargando ~15,000 satélites en órbita…
      </p>

      <div className="mt-6 flex items-center gap-2" aria-hidden>
        <span className="h-2 w-2 animate-pulse rounded-full bg-space-cyan [animation-delay:0ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-space-cyan [animation-delay:200ms]" />
        <span className="h-2 w-2 animate-pulse rounded-full bg-space-cyan [animation-delay:400ms]" />
      </div>

      <p className="mt-10 text-xs text-space-gray">
        Datos de NORAD/Celestrak · Propagación SGP4
      </p>
    </div>
  )
}
