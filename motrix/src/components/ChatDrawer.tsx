import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type SubmitEvent,
  type SyntheticEvent,
} from 'react'
import { sendAgentMessage, type ChatMessage } from '../services/agent.ts'

type ChatDrawerProps = {
  open: boolean
  onClose: () => void
}

// Painel desliza da direita ao abrir e volta ao fechar; o fundo escurece/clareia junto.
// `transition-discrete` mantém o <dialog> visível durante a animação de saída.
const drawerAnimationClassName =
  'transition-[display,overlay,translate] transition-discrete duration-300 ease-out starting:translate-x-full not-open:translate-x-full backdrop:transition-[display,overlay,opacity] backdrop:transition-discrete backdrop:duration-300 starting:backdrop:opacity-0 not-open:backdrop:opacity-0 motion-reduce:transition-none motion-reduce:backdrop:transition-none'

// Cada mensagem nova sobe e aparece.
const messageAnimationClassName =
  'transition duration-300 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none'

const GREETING: ChatMessage = {
  id: 'greeting',
  role: 'assistant',
  content: 'Olá! Sou o assistente do Motrix. Como posso ajudar hoje?',
}

function newId() {
  return crypto.randomUUID()
}

export default function ChatDrawer({ open, onClose }: ChatDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const listEndRef = useRef<HTMLDivElement>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      inputRef.current?.focus()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  // Trava a rolagem da página atrás do drawer enquanto ele estiver aberto.
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const { overflow, paddingRight } = root.style
    const scrollbarWidth = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) root.style.paddingRight = `${scrollbarWidth}px`
    return () => {
      root.style.overflow = overflow
      root.style.paddingRight = paddingRight
    }
  }, [open])

  // Mantém a última mensagem visível.
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isSending])

  async function send() {
    const content = draft.trim()
    if (!content || isSending) return

    const userMessage: ChatMessage = { id: newId(), role: 'user', content }
    // A saudação é só da interface; não vai para o agente.
    const history = [...messages.filter((m) => m.id !== GREETING.id), userMessage]
    setMessages((current) => [...current, userMessage])
    setDraft('')
    setError('')
    setIsSending(true)
    try {
      const reply = await sendAgentMessage(history)
      setMessages((current) => [...current, { id: newId(), role: 'assistant', content: reply }])
    } catch (err) {
      setError(`Não foi possível falar com o agente: ${(err as Error).message}`)
    } finally {
      setIsSending(false)
      inputRef.current?.focus()
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    void send()
  }

  // Enter envia; Shift+Enter quebra a linha.
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void send()
    }
  }

  function handleClose(event: SyntheticEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  function handleBackdropClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="chat-drawer-title"
      onClose={handleClose}
      onClick={handleBackdropClick}
      className={`fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-96 p-0 text-start bg-neutral-primary-soft border-s border-default shadow-lg open:flex open:flex-col backdrop:bg-black/60 backdrop:backdrop-blur-sm ${drawerAnimationClassName}`}
    >
      <div className="relative flex items-center border-b border-default p-4">
        <h5 id="chat-drawer-title" className="m-0 inline-flex items-center text-lg font-medium text-body">
          <svg
            className="w-5 h-5 me-1.5"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M16 10.5h.01m-4.01 0h.01M8 10.5h.01M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-6.6a1 1 0 0 0-.69.275l-2.866 2.723A.5.5 0 0 1 8 18.635V17a1 1 0 0 0-1-1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
            />
          </svg>
          Assistente
        </h5>
        <button
          type="button"
          onClick={onClose}
          className="absolute top-2.5 end-2.5 flex w-9 h-9 items-center justify-center rounded-base bg-transparent text-body hover:bg-neutral-tertiary hover:text-heading cursor-pointer"
        >
          <svg
            className="w-5 h-5"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M6 18 17.94 6M18 18 6.06 6"
            />
          </svg>
          <span className="sr-only">Fechar chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4" aria-live="polite">
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} ${messageAnimationClassName}`}
            >
              <p
                className={`m-0 max-w-[85%] whitespace-pre-wrap break-words rounded-base px-3 py-2 text-sm ${
                  message.role === 'user'
                    ? 'rounded-ee-none bg-[#bed084] text-[#16171d]'
                    : 'rounded-es-none bg-neutral-secondary-medium text-heading'
                }`}
              >
                <span className="sr-only">{message.role === 'user' ? 'Você: ' : 'Assistente: '}</span>
                {message.content}
              </p>
            </li>
          ))}
          {isSending && (
            <li className={`flex justify-start ${messageAnimationClassName}`}>
              <span className="inline-flex gap-1 rounded-base rounded-es-none bg-neutral-secondary-medium px-3 py-3">
                <span className="sr-only">O assistente está digitando…</span>
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    aria-hidden="true"
                    style={{ animationDelay: `${delay}ms` }}
                    className="h-1.5 w-1.5 rounded-full bg-body animate-bounce motion-reduce:animate-none"
                  />
                ))}
              </span>
            </li>
          )}
        </ul>
        <div ref={listEndRef} />
      </div>

      <form className="border-t border-default p-4" onSubmit={handleSubmit}>
        {error && (
          <p role="alert" className="m-0 mb-2 text-sm text-red-500">
            {error}
          </p>
        )}
        <div className="flex items-end gap-2">
          <label htmlFor="chat-input" className="sr-only">
            Mensagem para o assistente
          </label>
          <textarea
            ref={inputRef}
            id="chat-input"
            rows={1}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escreva sua mensagem..."
            className="field-sizing-content max-h-32 min-w-0 flex-1 resize-none rounded-base border border-default-strong bg-neutral-secondary-medium px-3 py-2.5 text-sm text-heading placeholder:text-body focus:border-brand focus:ring-brand"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isSending}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-base bg-[#bed084] text-[#16171d] hover:bg-[#a9bd6c] focus:outline-none focus:ring-4 focus:ring-brand-medium cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              className="w-5 h-5 rtl:-scale-x-100"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M19 12H5m14 0-4 4m4-4-4-4"
              />
            </svg>
            <span className="sr-only">Enviar</span>
          </button>
        </div>
      </form>
    </dialog>
  )
}
