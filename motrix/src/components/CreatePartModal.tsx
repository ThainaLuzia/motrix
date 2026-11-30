import { useEffect, useRef, useState, type SubmitEvent, type SyntheticEvent } from 'react'
import type { Category, Part } from '../types/part.ts'
import { INITIAL_FORM, partFromForm, validatePartForm, type FormState } from '../lib/partForm.ts'
import PartFormFields, {
  dialogAnimationClassName,
  dialogContentAnimationClassName,
  legendClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from './PartFormFields.tsx'
import PhotoGallery from './PhotoGallery.tsx'
import { formatFileSize, useNewPhotos } from '../lib/newPhotos.ts'

interface CreatePartModalProps {
  open: boolean
  categories: Category[]
  /** Cria a categoria no banco e devolve a linha criada. */
  onAddCategory: (name: string) => Promise<Category>
  onClose: () => void
  /** Salva a peça no banco; deve lançar erro se falhar. */
  onCreate: (part: Part) => Promise<void>
  /** Abre o chat do agente por cima do modal. */
  onChatClick?: () => void
}

export default function CreatePartModal({
  open,
  categories,
  onAddCategory,
  onClose,
  onCreate,
  onChatClick,
}: CreatePartModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const chatButtonRef = useRef<HTMLButtonElement>(null)
  const [form, setForm] = useState<FormState>(INITIAL_FORM)
  // Trocar a key remonta os campos e zera o estado interno deles (nova categoria, input de tag).
  const [fieldsKey, setFieldsKey] = useState(0)
  const [manualTags, setManualTags] = useState<string[]>([])
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const newPhotos = useNewPhotos()
  const photos = newPhotos.photos

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // Mostrado depois do showModal para ficar acima do modal na top layer.
      chatButtonRef.current?.showPopover()
      nameInputRef.current?.focus()
    } else if (!open && dialog.open) {
      if (chatButtonRef.current?.matches(':popover-open')) chatButtonRef.current.hidePopover()
      dialog.close()
    }
  }, [open])

  // Trava a rolagem da página atrás do modal enquanto ele estiver aberto.
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const { overflow, paddingRight } = root.style
    // Compensa a largura da barra de rolagem da página para o conteúdo não "pular".
    const scrollbarWidth = window.innerWidth - root.clientWidth
    root.style.overflow = 'hidden'
    if (scrollbarWidth > 0) root.style.paddingRight = `${scrollbarWidth}px`
    return () => {
      root.style.overflow = overflow
      root.style.paddingRight = paddingRight
    }
  }, [open])

  function update<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }))
    setError('')
  }

  function resetForm() {
    setForm(INITIAL_FORM)
    setFieldsKey((key) => key + 1)
    setManualTags([])
    setError('')
    newPhotos.reset()
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const validationError = validatePartForm(form)
    if (validationError) {
      setError(validationError)
      return
    }

    const categoryName = categories.find((c) => c.id === form.categoryId)?.name ?? ''
    const part: Part = {
      ...partFromForm(form, categoryName, manualTags),
      photos: photos.length > 0 ? photos.map((photo) => photo.file) : undefined,
    }

    setIsSubmitting(true)
    try {
      await onCreate(part)
    } catch (err) {
      setError(`Não foi possível salvar a peça: ${(err as Error).message}`)
      return
    } finally {
      setIsSubmitting(false)
    }
    resetForm()
    onClose()
  }

  // O React propaga o close da pré-visualização das fotos (um <dialog> dentro deste) até aqui;
  // só o close do próprio modal deve fechá-lo.
  function handleClose(event: SyntheticEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      aria-labelledby="create-part-title"
      className={`m-auto w-[calc(100%-2rem)] max-w-3xl max-h-[90svh] overflow-hidden open:flex open:flex-col p-0 text-start bg-neutral-primary-medium border border-default-strong rounded-base shadow-lg backdrop:bg-black/60 ${dialogAnimationClassName}`}
    >
      <form className={`flex min-h-0 flex-1 flex-col ${dialogContentAnimationClassName}`} onSubmit={handleSubmit}>
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-default-strong px-4 py-4 sm:px-6">
          <h2 id="create-part-title" className="m-0 text-xl font-semibold text-heading">
            Criar peça
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex items-center justify-center w-9 h-9 text-body hover:bg-neutral-tertiary-medium hover:text-heading rounded-base cursor-pointer"
          >
            <svg
              className="w-5 h-5"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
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
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <PartFormFields
            key={fieldsKey}
            idPrefix="create-part"
            form={form}
            onChange={update}
            categories={categories}
            onAddCategory={onAddCategory}
            manualTags={manualTags}
            onManualTagsChange={setManualTags}
            onError={setError}
            nameInputRef={nameInputRef}
          />

          <fieldset>
            <legend className={legendClassName}>
              Fotos <span className="text-sm font-normal text-body">— opcional</span>
            </legend>
            <PhotoGallery
              photos={photos.map((photo) => ({
                id: photo.id,
                url: photo.url,
                name: photo.file.name,
                detail: formatFileSize(photo.file.size),
              }))}
              inputId="part-photos"
              onAdd={newPhotos.add}
              onRemove={newPhotos.remove}
              disabled={isSubmitting}
              error={newPhotos.error}
            />
          </fieldset>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-default-strong px-4 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          {error && (
            <p role="alert" className="text-sm font-medium text-red-400 sm:me-auto">
              {error}
            </p>
          )}
          <button type="button" onClick={onClose} className={secondaryButtonClassName}>
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className={`${primaryButtonClassName} disabled:cursor-wait disabled:opacity-80`}
          >
            {isSubmitting ? 'Salvando...' : 'Criar peça'}
          </button>
        </div>
      </form>

      {/* Popover na top layer: fica no canto da tela, fora da caixa do modal, mas segue clicável por ser filho dele. */}
      {onChatClick && (
        <button
          ref={chatButtonRef}
          type="button"
          popover="manual"
          onClick={onChatClick}
          aria-haspopup="dialog"
          aria-label="Conversar com o agente"
          title="Conversar com o agente"
          className="fixed inset-auto end-4 bottom-4 m-0 size-12 items-center justify-center rounded-full border-0 bg-neutral-primary-medium p-0 text-violet-500 shadow-lg ring-1 ring-white/20 hover:bg-neutral-tertiary-medium focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-500/40 cursor-pointer open:flex sm:end-6 sm:bottom-6 animate-bounce motion-reduce:animate-none"
        >
          <svg
            className="size-6"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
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
        </button>
      )}
    </dialog>
  )
}
