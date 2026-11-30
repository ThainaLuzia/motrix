import type { ComponentProps } from 'react'

const agentChatButtonClassName =
  'fixed inset-auto end-4 bottom-4 m-0 size-12 items-center justify-center rounded-full border-0 bg-neutral-primary-medium p-0 text-violet-500 shadow-lg ring-1 ring-white/20 hover:bg-neutral-tertiary-medium focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/40 cursor-pointer animate-bounce motion-reduce:animate-none sm:end-6 sm:bottom-6'

/**
 * Botão flutuante, no canto inferior da tela, que abre o chat do agente.
 * Não define `display`: quem usa passa `flex` (ou `open:flex` quando for um popover).
 */
export default function AgentChatButton({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label="Conversar com o agente"
      title="Conversar com o agente"
      className={`${agentChatButtonClassName} ${className}`}
      {...props}
    >
      <svg className="size-6" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <path
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M16 10.5h.01m-4.01 0h.01M8 10.5h.01M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-6.6a1 1 0 0 0-.69.275l-2.866 2.723A.5.5 0 0 1 8 18.635V17a1 1 0 0 0-1-1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
        />
      </svg>
    </button>
  )
}
