import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
  type SubmitEvent,
  type SyntheticEvent,
} from 'react'
import {
  dialogAnimationClassName,
  dialogContentAnimationClassName,
  primaryButtonClassName,
  secondaryButtonClassName,
} from './PartFormFields.tsx'

export type NavbarUser = {
  name: string
  email: string
  avatarUrl?: string
}

type NavbarProps = {
  query: string
  onQueryChange: (query: string) => void
  category: string
  /** Opções do filtro, já incluindo a opção "todas". */
  categoryOptions: string[]
  onCategoryChange: (category: string) => void
  user: NavbarUser | null
  onSignOut: () => Promise<void>
  /** Chamado ao clicar no ícone de chat. */
  onChatClick?: () => void
}

const dropdownItemClassName =
  'block w-full p-2 text-start hover:bg-neutral-tertiary-medium hover:text-heading rounded-md cursor-pointer'

/** Fecha um dropdown ao clicar fora dele ou apertar Esc. */
function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, setOpen: (open: boolean) => void) {
  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (!ref.current?.contains(event.target as Node)) setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [ref, open, setOpen])
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? '?').slice(0, 2)
  return letters.toUpperCase()
}

export default function Navbar({
  query,
  onQueryChange,
  category,
  categoryOptions,
  onCategoryChange,
  user,
  onSignOut,
  onChatClick,
}: NavbarProps) {
  const [isCategoryOpen, setIsCategoryOpen] = useState(false)
  const [isUserOpen, setIsUserOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const categoryRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const signOutConfirmRef = useRef<HTMLDialogElement>(null)

  useDismiss(categoryRef, isCategoryOpen, setIsCategoryOpen)
  useDismiss(userRef, isUserOpen, setIsUserOpen)

  function handleSearch(event: SubmitEvent<HTMLFormElement>) {
    // A busca já filtra enquanto digita; o submit só evita recarregar a página.
    event.preventDefault()
  }

  function openSignOutConfirm() {
    setIsUserOpen(false)
    signOutConfirmRef.current?.showModal()
  }

  function closeSignOutConfirm() {
    if (!isSigningOut) signOutConfirmRef.current?.close()
  }

  async function handleSignOut() {
    if (isSigningOut) return
    setIsSigningOut(true)
    try {
      await onSignOut()
      signOutConfirmRef.current?.close()
    } finally {
      setIsSigningOut(false)
    }
  }

  // Esc fecha o popup, exceto enquanto o logout está em andamento.
  function handleSignOutConfirmCancel(event: SyntheticEvent<HTMLDialogElement>) {
    if (isSigningOut) event.preventDefault()
  }

  function handleSignOutConfirmBackdropClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeSignOutConfirm()
  }

  return (
    <nav className="bg-neutral-primary sticky w-full z-30 top-0 start-0 border-b border-default">
      {/* Mobile: nome e usuário em cima, busca embaixo. A partir de md: 3 colunas com a busca no centro. */}
      <div className="max-w-screen-xl mx-auto p-4 grid grid-cols-[1fr_auto] items-center gap-4 md:grid-cols-[1fr_minmax(0,42rem)_1fr]">
        <h1 className="m-0 col-start-1 row-start-1 text-2xl font-bold text-start text-heading whitespace-nowrap">
          Motrix
        </h1>

        <div className="col-span-2 flex w-full md:col-span-1 md:col-start-2 md:row-start-1">
          <form className="min-w-0 flex-1" onSubmit={handleSearch}>
            <div className="flex shadow-xs rounded-base -space-x-0.5">
              <label htmlFor="search-dropdown" className="sr-only">
                Buscar peças
              </label>
              <div ref={categoryRef} className="relative shrink-0">
                <button
                  id="dropdown-button"
                  type="button"
                  onClick={() => setIsCategoryOpen((v) => !v)}
                  aria-haspopup="listbox"
                  aria-expanded={isCategoryOpen}
                  aria-controls="dropdown"
                  className="inline-flex h-full items-center z-10 text-body bg-neutral-secondary-medium box-border border border-default-strong hover:bg-neutral-tertiary-medium hover:text-heading focus:ring-4 focus:ring-neutral-tertiary font-medium leading-5 rounded-s-base text-sm px-3 sm:px-4 py-2.5 focus:outline-none cursor-pointer whitespace-nowrap"
                >
                  <svg
                    className="w-4 h-4 sm:me-1.5"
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
                      d="M9.143 4H4.857A.857.857 0 0 0 4 4.857v4.286c0 .473.384.857.857.857h4.286A.857.857 0 0 0 10 9.143V4.857A.857.857 0 0 0 9.143 4Zm10 0h-4.286a.857.857 0 0 0-.857.857v4.286c0 .473.384.857.857.857h4.286A.857.857 0 0 0 20 9.143V4.857A.857.857 0 0 0 19.143 4Zm-10 10H4.857a.857.857 0 0 0-.857.857v4.286c0 .473.384.857.857.857h4.286a.857.857 0 0 0 .857-.857v-4.286A.857.857 0 0 0 9.143 14Zm10 0h-4.286a.857.857 0 0 0-.857.857v4.286c0 .473.384.857.857.857h4.286a.857.857 0 0 0 .857-.857v-4.286a.857.857 0 0 0-.857-.857Z"
                    />
                  </svg>
                  <span className="sr-only sm:not-sr-only">{category}</span>
                  <svg
                    className="w-4 h-4 ms-1.5"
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
                      d="m19 9-7 7-7-7"
                    />
                  </svg>
                </button>
                {isCategoryOpen && (
                  <div
                    id="dropdown"
                    className="absolute start-0 top-full mt-1 z-20 bg-neutral-primary-medium border border-default-strong rounded-base shadow-lg w-44"
                  >
                    <ul
                      role="listbox"
                      aria-labelledby="dropdown-button"
                      className="p-2 text-sm text-body font-medium"
                    >
                      {categoryOptions.map((item) => (
                        <li key={item} role="option" aria-selected={item === category}>
                          <button
                            type="button"
                            onClick={() => {
                              onCategoryChange(item)
                              setIsCategoryOpen(false)
                            }}
                            className={`${dropdownItemClassName} ${item === category ? 'text-heading' : ''}`}
                          >
                            {item}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <input
                type="search"
                id="search-dropdown"
                name="search"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                className="min-w-0 px-3 py-2.5 bg-neutral-secondary-medium border border-default-strong text-heading text-sm focus:ring-brand focus:border-brand block w-full placeholder:text-body"
                placeholder="Buscar peças..."
              />
              <button
                type="submit"
                className="inline-flex items-center text-[#16171d] bg-[#bed084] hover:bg-[#a9bd6c] box-border border border-transparent focus:ring-4 focus:ring-brand-medium shadow-xs font-medium leading-5 rounded-e-base text-sm px-3 sm:px-4 py-2.5 focus:outline-none cursor-pointer shrink-0"
              >
                <svg
                  className="w-4 h-4 sm:me-1.5"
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
                    strokeWidth="2"
                    d="m21 21-3.5-3.5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z"
                  />
                </svg>
                <span className="sr-only sm:not-sr-only">Buscar</span>
              </button>
            </div>
          </form>
        </div>

        <div className="col-start-2 row-start-1 flex items-center gap-3 justify-self-end md:col-start-3">
          {user && (
            <button
              type="button"
              onClick={onChatClick}
              className="flex w-8 h-8 items-center justify-center rounded-full text-body hover:bg-neutral-tertiary-medium hover:text-heading focus:outline-none focus:ring-4 focus:ring-neutral-tertiary cursor-pointer"
            >
              <span className="sr-only">Abrir chat</span>
              <svg
                className="w-6 h-6"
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
            </button>
          )}
          <div ref={userRef} className="relative">
            {user && (
              <>
                <button
                  type="button"
                  id="user-menu-button"
                  onClick={() => setIsUserOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={isUserOpen}
                  aria-controls="user-dropdown"
                  className="flex items-center gap-2 text-sm rounded-full focus:outline-none focus:ring-4 focus:ring-neutral-tertiary cursor-pointer"
                >
                  <span className="sr-only">Abrir menu do usuário</span>
                  {user.avatarUrl ? (
                    <img className="w-8 h-8 rounded-full object-cover" src={user.avatarUrl} alt="" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex w-8 h-8 items-center justify-center rounded-full bg-[#bed084] text-xs font-semibold text-[#16171d]"
                    >
                      {initials(user.name)}
                    </span>
                  )}
                </button>
                {isUserOpen && (
                  <div
                    id="user-dropdown"
                    className="absolute end-0 top-full mt-2 z-50 bg-neutral-primary-medium border border-default-medium rounded-base shadow-lg w-56 text-start"
                  >
                    <div className="flex items-center gap-3 px-4 py-3 text-sm border-b border-default">
                      {user.avatarUrl ? (
                        <img className="w-9 h-9 shrink-0 rounded-full object-cover" src={user.avatarUrl} alt="" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex w-9 h-9 shrink-0 items-center justify-center rounded-full bg-[#bed084] text-xs font-semibold text-[#16171d]"
                        >
                          {initials(user.name)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <span className="block text-heading font-medium truncate">{user.name}</span>
                        <span className="block text-body truncate">{user.email}</span>
                      </div>
                    </div>
                    <ul role="menu" aria-labelledby="user-menu-button" className="p-2 text-sm text-body font-medium">
                      <li role="none">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={openSignOutConfirm}
                          aria-haspopup="dialog"
                          className={`${dropdownItemClassName} inline-flex items-center gap-2`}
                        >
                          <svg
                            className="w-4 h-4"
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
                              d="M20 12H8m12 0-4 4m4-4-4-4M9 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h2"
                            />
                          </svg>
                          Sair
                        </button>
                      </li>
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <dialog
        ref={signOutConfirmRef}
        role="alertdialog"
        aria-labelledby="sign-out-title"
        onCancel={handleSignOutConfirmCancel}
        onClick={handleSignOutConfirmBackdropClick}
        className={`m-auto w-[calc(100%-2rem)] max-w-sm p-0 text-start bg-neutral-primary-medium border border-default-strong rounded-base shadow-lg backdrop:bg-black/60 ${dialogAnimationClassName}`}
      >
        <div className={`flex flex-col items-center gap-4 px-6 py-6 text-center ${dialogContentAnimationClassName}`}>
          <svg
            className="w-12 h-12 text-body"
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
              d="M20 12H8m12 0-4 4m4-4-4-4M9 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h2"
            />
          </svg>
          <h3 id="sign-out-title" className="m-0 text-lg font-semibold text-heading">
            Deseja mesmo sair?
          </h3>
          <div className="flex w-full flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={closeSignOutConfirm}
              disabled={isSigningOut}
              autoFocus
              className={`${secondaryButtonClassName} disabled:cursor-not-allowed disabled:opacity-60`}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={isSigningOut}
              aria-busy={isSigningOut}
              className={`${primaryButtonClassName} disabled:cursor-wait disabled:opacity-80`}
            >
              {isSigningOut ? 'Saindo...' : 'Sim, sair'}
            </button>
          </div>
        </div>
      </dialog>
    </nav>
  )
}
