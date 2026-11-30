import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import AgentChatButton from '../components/AgentChatButton.tsx'
import ChatDrawer from '../components/ChatDrawer.tsx'
import CreatePartModal from '../components/CreatePartModal.tsx'
import PartAlert, { type PartAlertData } from '../components/PartAlert.tsx'
import Navbar, { type NavbarUser } from '../components/Navbar.tsx'
import PartCard, { partListClassName, partListItemClassName } from '../components/PartCard.tsx'
import Pagination from '../components/Pagination.tsx'
import PartModal from '../components/PartModal.tsx'
import Skeleton from '../components/Skeleton.tsx'
import { primaryButtonClassName } from '../components/PartFormFields.tsx'
import { partWithStatus } from '../lib/partForm.ts'
import { supabase } from '../lib/supabase.ts'
import {
  createCategory,
  createPart,
  deletePart,
  fetchCategories,
  fetchParts,
  updatePart,
  type PhotoChanges,
} from '../services/parts.ts'
import type { Category, Part, PartStatus } from '../types/part.ts'

const ALL_CATEGORIES = 'Todas as categorias'
const PAGE_SIZE = 10

/** Minúsculas e sem acentos, para a busca ignorar caixa e acentuação. */
function normalize(text: string) {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export default function Dashboard() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [category, setCategory] = useState(ALL_CATEGORIES)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [parts, setParts] = useState<Part[]>([])
  const [query, setQuery] = useState('')
  const [loadError, setLoadError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [openPart, setOpenPart] = useState<Part | null>(null)
  const [page, setPage] = useState(1)
  const [user, setUser] = useState<NavbarUser | null>(null)
  const [isChatOpen, setIsChatOpen] = useState(false)
  const [alert, setAlert] = useState<PartAlertData | null>(null)
  const dismissAlert = useCallback(() => setAlert(null), [])

  // Sem sessão o RLS bloqueia tudo (e pecas.user_id = auth.uid()), então volta para o login.
  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data } = await supabase.auth.getSession()
      if (!data.session) {
        navigate('/login', { replace: true })
        return
      }
      if (cancelled) return
      const { user: authUser } = data.session
      const metadata = authUser.user_metadata ?? {}
      const email = authUser.email ?? ''
      setUser({
        name: metadata.full_name || metadata.name || email.split('@')[0] || 'Usuário',
        email,
        avatarUrl: metadata.avatar_url || metadata.picture || undefined,
      })
      try {
        const [loadedCategories, loadedParts] = await Promise.all([fetchCategories(), fetchParts()])
        if (cancelled) return
        setCategories(loadedCategories)
        setParts(loadedParts)
      } catch (err) {
        if (!cancelled) setLoadError(`Não foi possível carregar o catálogo: ${(err as Error).message}`)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [navigate])

  // Filtro local: o catálogo inteiro já está em memória. O texto casa com o nome da peça ou da categoria.
  const filteredParts = useMemo(() => {
    const term = normalize(query)
    return parts.filter((part) => {
      if (category !== ALL_CATEGORIES && part.category !== category) return false
      if (!term) return true
      return normalize(part.name).includes(term) || normalize(part.category).includes(term)
    })
  }, [parts, category, query])

  const isFiltering = category !== ALL_CATEGORIES || normalize(query) !== ''

  // Paginação local. A página é limitada ao total, para não ficar numa página vazia quando
  // peças são excluídas ou o filtro reduz a lista.
  const totalPages = Math.max(1, Math.ceil(filteredParts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedParts = useMemo(
    () => filteredParts.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filteredParts, currentPage],
  )

  function handleQueryChange(value: string) {
    setQuery(value)
    setPage(1)
  }

  function handleCategoryChange(value: string) {
    setCategory(value)
    setPage(1)
  }

  function handlePageChange(next: number) {
    setPage(next)
    document.getElementById('dashboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const categoryOptions = useMemo(
    () => [ALL_CATEGORIES, ...categories.map((c) => c.name)],
    [categories],
  )

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/login', { replace: true })
  }

  /** Mostra o alerta de erro e relança, para os modais manterem o erro inline e não fecharem. */
  function alertError(action: string, err: unknown): never {
    setAlert({ kind: 'error', message: `Não foi possível ${action}: ${(err as Error).message}` })
    throw err
  }

  async function handleCreate(part: Part) {
    // createPart também envia part.photos para o Storage e grava em peca_fotos.
    let saved: Part
    try {
      saved = await createPart(part)
    } catch (err) {
      alertError('criar a peça', err)
    }
    setParts((current) => [saved, ...current])
    setAlert({ kind: 'created', partName: saved.name, part: saved })
  }

  async function handleSave(id: string, part: Part, photoChanges?: PhotoChanges) {
    let saved: Part
    try {
      saved = await updatePart(id, part, photoChanges)
    } catch (err) {
      alertError('atualizar a peça', err)
    }
    setParts((current) => current.map((item) => (item.id === id ? saved : item)))
    setAlert({ kind: 'updated', partName: saved.name, part: saved })
  }

  async function handleStatusChange(part: Part, status: PartStatus) {
    if (!part.id) return
    await handleSave(part.id, partWithStatus(part, status))
  }

  async function handleDelete(id: string) {
    const partName = parts.find((item) => item.id === id)?.name
    try {
      await deletePart(id)
    } catch (err) {
      alertError('excluir a peça', err)
    }
    setParts((current) => current.filter((item) => item.id !== id))
    setAlert({ kind: 'deleted', partName })
  }

  async function handleAddCategory(name: string) {
    const created = await createCategory(name)
    setCategories((current) =>
      [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
    )
    return created
  }

  return (
    <>
      <Navbar
        query={query}
        onQueryChange={handleQueryChange}
        category={category}
        categoryOptions={categoryOptions}
        onCategoryChange={handleCategoryChange}
        user={user}
        onSignOut={handleSignOut}
      />

      {user && <AgentChatButton onClick={() => setIsChatOpen(true)} className="z-40 flex" />}

      <ChatDrawer open={isChatOpen} onClose={() => setIsChatOpen(false)} />

      <section
        id="dashboard"
        className="mx-auto flex w-full max-w-[1126px] flex-1 flex-col px-4 py-8 sm:px-6"
      >
        <CreatePartModal
          open={isCreateOpen}
          categories={categories}
          onAddCategory={handleAddCategory}
          onClose={() => setIsCreateOpen(false)}
          onCreate={handleCreate}
          onChatClick={() => setIsChatOpen(true)}
        />

        <div className="flex-1">
          {/* Cabeçalho: título à esquerda e ações à direita; em telas pequenas as ações quebram para a linha de baixo. */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-2">
            <h2 className="m-0 text-3xl font-bold text-heading">Produtos</h2>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                aria-haspopup="dialog"
                className={primaryButtonClassName}
              >
                <svg
                  className="w-4 h-4 me-1.5"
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
                    d="M5 12h14m-7 7V5"
                  />
                </svg>
                Criar
              </button>
            </div>
          </div>

          {loadError && (
            <p role="alert" className="mt-4 text-sm font-medium text-red-400">
              {loadError}
            </p>
          )}

          {isLoading && (
            <div className="mt-4 p-2">
              <Skeleton label="Carregando catálogo..." />
            </div>
          )}

          {!isLoading && !loadError && parts.length === 0 && (
            <p className="mt-4 p-2 text-sm text-body">Nenhuma peça cadastrada ainda.</p>
          )}

          {!isLoading && isFiltering && parts.length > 0 && filteredParts.length === 0 && (
            <p className="mt-4 p-2 text-sm text-body">Nenhuma peça encontrada para esta busca.</p>
          )}

          {!isLoading && filteredParts.length > 0 && (
            // Ordem do backend (created_at desc); peças novas entram no topo via handleCreate.
            // p-2 dá folga para o efeito de hover não ser cortado pelo overflow do contêiner.
            <>
              <ul className={`${partListClassName} mt-4 p-2`}>
                {pagedParts.map((part, index) => (
                  <li key={part.id ?? index} className={partListItemClassName}>
                    <PartCard part={part} onOpen={setOpenPart} onStatusChange={handleStatusChange} />
                  </li>
                ))}
              </ul>
              <Pagination
                page={currentPage}
                pageSize={PAGE_SIZE}
                totalItems={filteredParts.length}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>

        <PartModal
          part={openPart}
          categories={categories}
          onAddCategory={handleAddCategory}
          onClose={() => setOpenPart(null)}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      </section>

      <PartAlert alert={alert} onOpen={setOpenPart} onDismiss={dismissAlert} />
    </>
  )
}
