import {
  useEffect,
  type ChangeEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type SubmitEvent,
  type SyntheticEvent,
} from 'react'
import { sendAgentMessage, type ChatMessage } from '../services/agent.ts'
import MarkdownMessage from './MarkdownMessage.tsx'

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

// Sugestões da tela inicial. `needsPhoto` abre o seletor de foto junto.
const SUGGESTIONS = [
  { text: 'Qual é essa peça?', needsPhoto: true },
  { text: 'Em quais carros ela é compatível?', needsPhoto: false },
]

const suggestionCardClassName =
  'flex w-full items-center gap-3 rounded-base border border-default-strong bg-neutral-secondary-medium px-4 py-3 text-start text-sm font-medium text-heading shadow-xs transition duration-200 ease-out hover:-translate-y-0.5 hover:bg-neutral-tertiary-medium hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-brand-medium cursor-pointer motion-reduce:transition-none'

function newId() {
  return crypto.randomUUID()
}

const ACCEPTED_PHOTO_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_PHOTO_SIZE = 5 * 1024 * 1024

export default function ChatDrawer({ open, onClose }: ChatDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const listEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const objectUrlsRef = useRef<string[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const previewRef = useRef<HTMLDialogElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // Abre/fecha o preview da foto em tela cheia.
  useEffect(() => {
    const preview = previewRef.current
    if (!preview) return
    if (previewUrl && !preview.open) preview.showModal()
    else if (!previewUrl && preview.open) preview.close()
  }, [previewUrl])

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

  // Libera as URLs das fotos ao desmontar.
  useEffect(() => {
    const urls = objectUrlsRef.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])

  // Mantém a última mensagem visível.
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, isSending])

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (!ACCEPTED_PHOTO_TYPES.includes(file.type) || file.size > MAX_PHOTO_SIZE) {
      setError('A foto precisa ser PNG, JPG ou WEBP de até 5 MB.')
      return
    }
    const url = URL.createObjectURL(file)
    objectUrlsRef.current.push(url)
    setPhoto({ file, url })
    setError('')
    inputRef.current?.focus()
  }

  function removePhoto() {
    setPhoto(null)
    inputRef.current?.focus()
  }

  async function send() {
    const content = draft.trim()
    if ((!content && !photo) || isSending) return

    const userMessage: ChatMessage = { id: newId(), role: 'user', content, imageUrl: photo?.url }
    const file = photo?.file
    setMessages((current) => [...current, userMessage])
    setDraft('')
    setPhoto(null)
    setError('')
    setIsSending(true)
    try {
      const reply = await sendAgentMessage(content, file)
      setMessages((current) => [...current, { id: newId(), role: 'assistant', content: reply }])
    } catch (err) {
      setError(`Não foi possível falar com o agente: ${(err as Error).message}`)
    } finally {
      setIsSending(false)
      inputRef.current?.focus()
    }
  }

  function handleSuggestion(suggestion: (typeof SUGGESTIONS)[number]) {
    setDraft(suggestion.text)
    if (suggestion.needsPhoto && !photo) fileInputRef.current?.click()
    else inputRef.current?.focus()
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
      className={`fixed inset-y-0 start-auto end-0 m-0 h-dvh max-h-none w-full max-w-full sm:max-w-md lg:max-w-lg overflow-hidden p-0 text-start bg-neutral-primary-soft border-s border-default shadow-lg open:flex open:flex-col backdrop:bg-black/60 backdrop:backdrop-blur-sm ${drawerAnimationClassName}`}
    >
      <div className="relative flex items-center border-b border-default p-4">
        <h5 id="chat-drawer-title" className="m-0 inline-flex items-center text-lg font-medium text-heading">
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

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4" aria-live="polite">
        {messages.length === 0 && !isSending ? (
          <div className="my-auto flex flex-col items-center gap-6 px-2 py-8 text-center">
            <div className="flex flex-col items-center gap-2">
              <h2 className="m-0 text-2xl font-bold text-heading sm:text-3xl">Assistente Motrix</h2>
              <p className="m-0 text-base text-body">Como posso ajudar hoje?</p>
            </div>
            <ul className="m-0 flex w-full list-none flex-col gap-3 p-0">
              {SUGGESTIONS.map((suggestion) => (
                <li key={suggestion.text}>
                  <button type="button" onClick={() => handleSuggestion(suggestion)} className={suggestionCardClassName}>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-base bg-[#bed084] text-[#16171d]">
                      <svg className="h-5 w-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        {suggestion.needsPhoto ? (
                          <>
                            <path
                              stroke="currentColor"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M4 18V8a1 1 0 0 1 1-1h1.5l1.707-1.707A1 1 0 0 1 8.914 5h6.172a1 1 0 0 1 .707.293L17.5 7H19a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"
                            />
                            <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                          </>
                        ) : (
                          <path
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M9.529 9.988a2.502 2.502 0 1 1 5 .191A2.441 2.441 0 0 1 12 12.582V14m-.01 3.008H12M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                          />
                        )}
                      </svg>
                    </span>
                    <span className="min-w-0 break-words">{suggestion.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} ${messageAnimationClassName}`}
            >
              <div
                className={`m-0 flex max-w-[85%] flex-col gap-2 whitespace-pre-wrap [overflow-wrap:anywhere] rounded-base px-3 py-2 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'rounded-ee-none bg-[#bed084] text-[#16171d]'
                    : 'rounded-es-none bg-neutral-secondary-medium text-heading'
                }`}
              >
                <span className="sr-only">{message.role === 'user' ? 'Você: ' : 'Assistente: '}</span>
                {message.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewUrl(message.imageUrl ?? null)}
                    className="block cursor-zoom-in rounded-base p-0 focus:outline-none focus:ring-2 focus:ring-brand"
                  >
                    <img
                      src={message.imageUrl}
                      alt="Foto enviada"
                      className="max-h-60 w-full rounded-base object-cover"
                    />
                    <span className="sr-only">Ampliar foto</span>
                  </button>
                )}
                {message.content &&
                  (message.role === 'assistant' ? (
                    <MarkdownMessage content={message.content} />
                  ) : (
                    <span>{message.content}</span>
                  ))}
              </div>
            </li>
          ))}
          {isSending && (
            <li className={`flex justify-start ${messageAnimationClassName}`}>
              <span className="rounded-base rounded-es-none bg-neutral-secondary-medium px-3 py-2 text-sm italic text-body animate-pulse motion-reduce:animate-none">
                Digitando...
              </span>
            </li>
          )}
        </ul>
        )}
        <div ref={listEndRef} />
      </div>

      <form className="border-t border-default p-4" onSubmit={handleSubmit}>
        {error && (
          <p role="alert" className="m-0 mb-2 text-sm text-red-500">
            {error}
          </p>
        )}
        {photo && (
          <div className="relative mb-2 inline-block">
            <button
              type="button"
              onClick={() => setPreviewUrl(photo.url)}
              className="block cursor-zoom-in rounded-base p-0 focus:outline-none focus:ring-2 focus:ring-brand"
            >
              <img src={photo.url} alt="Foto anexada" className="h-20 w-20 rounded-base object-cover" />
              <span className="sr-only">Ampliar foto</span>
            </button>
            <button
              type="button"
              onClick={removePhoto}
              className="absolute -top-2 -end-2 flex h-6 w-6 items-center justify-center rounded-full bg-neutral-tertiary text-heading shadow cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18 17.94 6M18 18 6.06 6" />
              </svg>
              <span className="sr-only">Remover foto</span>
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_PHOTO_TYPES.join(',')}
            className="hidden"
            onChange={handlePhotoChange}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSending}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-base border border-default-strong bg-neutral-secondary-medium text-body hover:text-heading cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg className="w-5 h-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 18V8a1 1 0 0 1 1-1h1.5l1.707-1.707A1 1 0 0 1 8.914 5h6.172a1 1 0 0 1 .707.293L17.5 7H19a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"
              />
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
            <span className="sr-only">Anexar foto</span>
          </button>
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
            disabled={(!draft.trim() && !photo) || isSending}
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

      {/* Preview da foto: clique fora, no X ou Esc fecha. */}
      <dialog
        ref={previewRef}
        aria-label="Preview da foto"
        onClose={(event) => {
          if (event.target === event.currentTarget) setPreviewUrl(null)
        }}
        onClick={(event) => {
          event.stopPropagation()
          if (event.target === event.currentTarget) setPreviewUrl(null)
        }}
        className="m-auto max-h-[90dvh] max-w-[90vw] overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      >
        {previewUrl && (
          <div className="relative">
            <img
              src={previewUrl}
              alt="Foto ampliada"
              className="block max-h-[90dvh] max-w-[90vw] rounded-base object-contain"
            />
            <button
              type="button"
              onClick={() => setPreviewUrl(null)}
              className="absolute top-2 end-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
            >
              <svg className="h-5 w-5" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18 17.94 6M18 18 6.06 6" />
              </svg>
              <span className="sr-only">Fechar preview</span>
            </button>
          </div>
        )}
      </dialog>
    </dialog>
  )
}
