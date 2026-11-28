import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { PHOTO_MIME_TYPES } from '../services/parts.ts'
import { dialogAnimationClassName } from './PartFormFields.tsx'

export interface GalleryPhoto {
  id: string
  url: string
  /** Legenda opcional exibida abaixo da miniatura (ex.: nome do arquivo). */
  name?: string
  /** Texto secundário da legenda (ex.: tamanho do arquivo). */
  detail?: string
}

function Icon({ d, className = 'w-5 h-5' }: { d: string; className?: string }) {
  return (
    <svg className={className} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={d} />
    </svg>
  )
}

const closePath = 'M6 18 17.94 6M18 18 6.06 6'
const prevPath = 'm15 19-7-7 7-7'
const nextPath = 'm9 5 7 7-7 7'
const trashPath =
  'M5 7h14m-9 3v8m4-8v8M10 3h4a1 1 0 0 1 1 1v3H9V4a1 1 0 0 1 1-1ZM6 7h12v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7Z'
const uploadPath =
  'M15 17h3a3 3 0 0 0 0-6h-.025a5.56 5.56 0 0 0 .025-.5A5.5 5.5 0 0 0 7.207 9.021C7.137 9.017 7.071 9 7 9a4 4 0 1 0 0 8h2.167M12 19v-9m0 0-2 2m2-2 2 2'

const overlayButtonClassName =
  'inline-flex shrink-0 items-center justify-center text-white bg-black/60 hover:bg-black/80 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50'

interface PhotoGalleryProps {
  photos: GalleryPhoto[]
  /** Id do <input type="file">; precisa ser único na página. */
  inputId: string
  /** Texto alternativo base das fotos (ex.: nome da peça). */
  altPrefix?: string
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  disabled?: boolean
  error?: string
}

/**
 * Fotos em uma faixa horizontal (com setas quando não cabem), pré-visualização ampliada ao clicar,
 * botão de remover em cada foto e um card para adicionar mais no final.
 */
export default function PhotoGallery({
  photos,
  inputId,
  altPrefix = 'Foto',
  onAdd,
  onRemove,
  disabled = false,
  error,
}: PhotoGalleryProps) {
  const scrollerRef = useRef<HTMLUListElement>(null)
  const lightboxRef = useRef<HTMLDialogElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [canScroll, setCanScroll] = useState({ prev: false, next: false })
  // O índice continua salvo depois de fechar, para a foto seguir na tela durante a animação de saída.
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)

  const updateArrows = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanScroll({
      prev: el.scrollLeft > 1,
      next: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    })
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    updateArrows()
    const observer = new ResizeObserver(updateArrows)
    observer.observe(el)
    return () => observer.disconnect()
  }, [photos.length, updateArrows])

  useEffect(() => {
    const dialog = lightboxRef.current
    if (!dialog) return
    if (lightboxOpen && !dialog.open) dialog.showModal()
    else if (!lightboxOpen && dialog.open) dialog.close()
  }, [lightboxOpen])

  function scrollStrip(direction: 1 | -1) {
    const el = scrollerRef.current
    el?.scrollBy({ left: direction * el.clientWidth, behavior: 'smooth' })
  }

  function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    onAdd(Array.from(files))
    // Leva a faixa até o fim para mostrar as fotos recém-adicionadas.
    requestAnimationFrame(() => {
      const el = scrollerRef.current
      el?.scrollTo({ left: el.scrollWidth, behavior: 'smooth' })
    })
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    addFiles(event.target.files)
    // Permite selecionar o mesmo arquivo de novo depois de removê-lo.
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setIsDragging(false)
    if (!disabled) addFiles(event.dataTransfer.files)
  }

  function openLightbox(index: number) {
    setLightboxIndex(index)
    setLightboxOpen(true)
  }

  function showRelative(step: 1 | -1) {
    if (photos.length === 0) return
    setLightboxIndex((index) => (index + step + photos.length) % photos.length)
  }

  function removeFromLightbox() {
    const photo = photos[lightboxIndex]
    if (!photo) return
    onRemove(photo.id)
    if (photos.length === 1) setLightboxOpen(false)
    else if (lightboxIndex >= photos.length - 1) setLightboxIndex(photos.length - 2)
  }

  function handleLightboxKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      showRelative(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      showRelative(1)
    }
  }

  // Clique fora da imagem (no backdrop ou na área vazia em volta dela) fecha a pré-visualização.
  function handleLightboxClick(event: MouseEvent<HTMLDialogElement>) {
    const target = event.target as HTMLElement
    if (target === event.currentTarget || target.dataset.backdrop !== undefined) setLightboxOpen(false)
  }

  function renderDropzone(compact: boolean) {
    return (
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        aria-disabled={disabled}
        className={`flex flex-col items-center justify-center w-full border border-dashed rounded-base ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-neutral-tertiary-medium'
        } ${compact ? 'flex-1 min-h-32 px-3' : 'h-64'} ${
          isDragging ? 'bg-neutral-tertiary-medium border-brand' : 'bg-neutral-secondary-medium border-default-strong'
        }`}
      >
        <div className={`flex flex-col items-center justify-center text-center text-body ${compact ? 'py-4' : 'pt-5 pb-6'}`}>
          <Icon d={uploadPath} className={compact ? 'w-7 h-7 mb-2' : 'w-8 h-8 mb-4'} />
          {compact ? (
            <>
              <p className="text-sm font-semibold">Adicionar fotos</p>
              <p className="mt-1 text-xs">Clique ou arraste</p>
            </>
          ) : (
            <>
              <p className="mb-2 text-sm">
                <span className="font-semibold">Clique para enviar</span> ou arraste e solte
              </p>
              <p className="text-xs">PNG, JPG ou WEBP de até 5 MB — pode selecionar várias fotos</p>
            </>
          )}
        </div>
        <input
          id={inputId}
          type="file"
          accept={PHOTO_MIME_TYPES.join(',')}
          multiple
          disabled={disabled}
          onChange={handleInput}
          className="hidden"
        />
      </label>
    )
  }

  const current = photos[Math.min(lightboxIndex, photos.length - 1)]
  const currentNumber = Math.min(lightboxIndex, photos.length - 1) + 1
  const tileWidthClassName = 'w-[calc((100%-1rem)/2)] sm:w-[calc((100%-2rem)/3)]'

  return (
    <div>
      {photos.length === 0 ? (
        renderDropzone(false)
      ) : (
        <div className="relative">
          <ul
            ref={scrollerRef}
            onScroll={updateArrows}
            aria-label="Fotos"
            className="flex gap-4 overflow-x-auto overscroll-x-contain snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {photos.map((photo, index) => (
              <li
                key={photo.id}
                className={`relative shrink-0 snap-start overflow-hidden bg-neutral-secondary-medium border border-default-strong rounded-base shadow-xs ${tileWidthClassName}`}
              >
                <button
                  type="button"
                  onClick={() => openLightbox(index)}
                  aria-label={`Ampliar ${altPrefix.toLowerCase()} ${index + 1}`}
                  className="group block w-full overflow-hidden cursor-zoom-in focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-medium"
                >
                  <img
                    src={photo.url}
                    alt={`${altPrefix} ${index + 1}`}
                    className="block w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </button>
                {(photo.name || photo.detail) && (
                  <div className="px-3 py-2">
                    {photo.name && (
                      <p className="truncate text-sm font-medium text-heading" title={photo.name}>
                        {photo.name}
                      </p>
                    )}
                    {photo.detail && <p className="text-xs text-body">{photo.detail}</p>}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(photo.id)}
                  disabled={disabled}
                  aria-label={`Remover ${altPrefix.toLowerCase()} ${index + 1}`}
                  className={`absolute top-2 end-2 w-8 h-8 rounded-base ${overlayButtonClassName}`}
                >
                  <Icon d={closePath} className="w-4 h-4" />
                </button>
              </li>
            ))}
            <li className={`flex shrink-0 snap-start ${tileWidthClassName}`}>{renderDropzone(true)}</li>
          </ul>

          {canScroll.prev && (
            <button
              type="button"
              onClick={() => scrollStrip(-1)}
              aria-label="Fotos anteriores"
              className={`absolute top-1/2 start-2 -translate-y-1/2 w-9 h-9 rounded-full shadow-lg ${overlayButtonClassName}`}
            >
              <Icon d={prevPath} />
            </button>
          )}
          {canScroll.next && (
            <button
              type="button"
              onClick={() => scrollStrip(1)}
              aria-label="Próximas fotos"
              className={`absolute top-1/2 end-2 -translate-y-1/2 w-9 h-9 rounded-full shadow-lg ${overlayButtonClassName}`}
            >
              <Icon d={nextPath} />
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-400">
          {error}
        </p>
      )}

      <dialog
        ref={lightboxRef}
        aria-label={current ? `${altPrefix} ${currentNumber} de ${photos.length}` : altPrefix}
        onClose={() => setLightboxOpen(false)}
        onClick={handleLightboxClick}
        onKeyDown={handleLightboxKeyDown}
        className={`m-auto w-[calc(100%-2rem)] max-w-5xl max-h-[95svh] p-0 overflow-hidden bg-transparent border-0 shadow-none backdrop:bg-black/80 ${dialogAnimationClassName}`}
      >
        {current && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-base bg-black/60 px-3 py-1.5 text-sm font-medium text-white">
                {currentNumber} / {photos.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={removeFromLightbox}
                  disabled={disabled}
                  className={`gap-2 h-9 px-3 rounded-base text-sm font-medium hover:bg-red-600 ${overlayButtonClassName}`}
                >
                  <Icon d={trashPath} className="w-4 h-4" />
                  Remover
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Fechar pré-visualização"
                  autoFocus
                  className={`w-9 h-9 rounded-base ${overlayButtonClassName}`}
                >
                  <Icon d={closePath} />
                </button>
              </div>
            </div>

            <div data-backdrop className="relative flex items-center justify-center">
              <img
                src={current.url}
                alt={`${altPrefix} ${currentNumber}`}
                className="block max-w-full max-h-[80svh] object-contain rounded-base"
              />
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => showRelative(-1)}
                    aria-label="Foto anterior"
                    className={`absolute top-1/2 start-2 -translate-y-1/2 w-11 h-11 rounded-full shadow-lg ${overlayButtonClassName}`}
                  >
                    <Icon d={prevPath} className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    onClick={() => showRelative(1)}
                    aria-label="Próxima foto"
                    className={`absolute top-1/2 end-2 -translate-y-1/2 w-11 h-11 rounded-full shadow-lg ${overlayButtonClassName}`}
                  >
                    <Icon d={nextPath} className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {current.name && (
              <p className="m-0 truncate text-center text-sm text-white/80" title={current.name}>
                {current.name}
              </p>
            )}
          </div>
        )}
      </dialog>
    </div>
  )
}
