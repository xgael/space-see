// Tooltip mínimo con un ícono "?" disparador.
// CSS-only hover + focus para accesibilidad por teclado.
// No depende de Radix/Headless para mantener el bundle pequeño en MVP.

import { useId } from 'react'

interface TooltipProps {
  /** Texto explicativo (1-2 líneas). */
  text: string
  /** Label corto del término (también va al aria-label del trigger). */
  label: string
}

export function Tooltip({ text, label }: TooltipProps) {
  const id = useId()
  return (
    <span className="relative inline-flex group align-middle">
      <button
        type="button"
        aria-label={`Definición de ${label}`}
        aria-describedby={id}
        className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full border border-space-gray text-[10px] leading-none text-space-text-dim hover:border-space-cyan hover:text-space-cyan focus:outline-none focus:ring-2 focus:ring-space-cyan focus-visible:ring-2"
      >
        ?
      </button>
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-56 -translate-x-1/2 rounded border border-space-gray bg-space-bg/95 p-2 text-xs leading-snug text-space-text-dim shadow-lg backdrop-blur group-hover:block group-focus-within:block"
      >
        {text}
      </span>
    </span>
  )
}
