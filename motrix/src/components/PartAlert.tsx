import { useEffect } from 'react'
import type { Part } from '../types/part.ts'

/** Tempo, em ms, até o alerta sumir sozinho. */
const AUTO_DISMISS_MS = 5000

export type PartAlertKind = 'created' | 'updated' | 'deleted' | 'error'

export interface PartAlertData {
  kind: PartAlertKind
  /** Nome da peça destacado (sublinhado) na mensagem. */
  partName?: string
  /** Peça a abrir ao clicar no alerta; sem ela o alerta não é clicável (ex.: peça excluída). */
  part?: Part
  /** Detalhe do erro, usado quando kind = 'error'. */
  message?: string
}

// Cores seguem as variantes do modelo de alerta pequeno do Flowbite.
const VARIANTS: Record<PartAlertKind, { badge: string; container: string; badgeClassName: string }> = {
  created: {
    badge: 'Nova',
    container: 'text-fg-success-strong bg-success-soft border-success-subtle',
    badgeClassName: 'bg-success-medium text-fg-success-strong',
  },
  updated: {
    badge: 'Atualizada',
    container: 'text-fg-brand-strong bg-brand-softer border-brand-subtle',
    badgeClassName: 'bg-brand-soft text-fg-brand-strong',
  },
  deleted: {
    badge: 'Excluída',
    container: 'text-fg-danger-strong bg-danger-soft border-danger-subtle',
    badgeClassName: 'bg-danger-medium text-fg-danger-strong',
  },
  error: {
    badge: 'Erro',
    container: 'text-fg-warning-strong  bg-warning-soft border-warning-subtle',
    badgeClassName: 'bg-warning-medium text-fg-warning-strong',
  },
}

function AlertMessage({ alert }: { alert: PartAlertData }) {
  const name = alert.partName ? (
    <span className={`font-medium ${alert.part ? 'underline hover:no-underline' : ''}`}>{alert.partName}</span>
  ) : null

  switch (alert.kind) {
    case 'created':
      return <>Peça {name} criada com sucesso!</>
    case 'updated':
      return <>Peça {name} atualizada com sucesso!</>
    case 'deleted':
      return <>Peça {name} excluída.</>
    case 'error':
      return <>{alert.message ?? 'Algo deu errado.'}</>
  }
}

interface PartAlertProps {
  /** Alerta atual; null esconde. Um objeto novo reinicia o timer. */
  alert: PartAlertData | null
  onOpen: (part: Part) => void
  onDismiss: () => void
}

export default function PartAlert({ alert, onOpen, onDismiss }: PartAlertProps) {
  useEffect(() => {
    if (!alert) return
    const timer = window.setTimeout(onDismiss, AUTO_DISMISS_MS)
    return () => window.clearTimeout(timer)
  }, [alert, onDismiss])

  if (!alert) return null

  const variant = VARIANTS[alert.kind]
  const { part } = alert
  const content = (
    <>
      <span className="ms-2 truncate text-sm">
        <AlertMessage alert={alert} />
      </span>
      {part && (
        <svg
          className="w-4 h-4 ms-1 shrink-0"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 5 7 7-7 7" />
        </svg>
      )}
    </>
  )

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <div
        role="alert"
        className={`pointer-events-auto w-auto max-w-full inline-flex items-center p-1 pe-2 text-sm rounded-full border shadow-lg ${variant.container}`}
      >
        <span className={`shrink-0 py-0.5 px-2 rounded-full ${variant.badgeClassName}`}>{variant.badge}</span>
        {part ? (
          <button
            type="button"
            onClick={() => {
              onOpen(part)
              onDismiss()
            }}
            className="inline-flex min-w-0 items-center cursor-pointer"
          >
            {content}
          </button>
        ) : (
          <span className="inline-flex min-w-0 items-center">{content}</span>
        )}
      </div>
    </div>
  )
}
