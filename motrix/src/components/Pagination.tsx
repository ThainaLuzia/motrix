interface PaginationProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange: (page: number) => void
}

type PageItem = number | 'ellipsis-start' | 'ellipsis-end'

/** Primeira, última, a atual e uma vizinha de cada lado; o resto vira reticências. */
function buildPageItems(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1)

  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)
  const items: PageItem[] = [1]
  if (start > 2) items.push('ellipsis-start')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < totalPages - 1) items.push('ellipsis-end')
  items.push(totalPages)
  return items
}

const baseItemClassName =
  'flex items-center justify-center min-w-9 h-9 px-3 text-sm font-medium border border-default-strong rounded-base focus:outline-none focus:ring-4 focus:ring-neutral-tertiary'
const idleItemClassName =
  'text-body bg-neutral-secondary-medium hover:bg-neutral-tertiary-medium hover:text-heading cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-neutral-secondary-medium disabled:hover:text-body'
const activeItemClassName = 'text-[#16171d] bg-[#bed084] border-transparent'

export default function Pagination({ page, pageSize, totalItems, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalPages <= 1) return null

  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalItems)

  return (
    <nav
      aria-label="Paginação dos produtos"
      className="mt-4 flex flex-col items-center justify-between gap-3 px-2 sm:flex-row"
    >
      <p className="m-0 text-sm text-body">
        Mostrando <span className="font-semibold text-heading">{first}</span>–
        <span className="font-semibold text-heading">{last}</span> de{' '}
        <span className="font-semibold text-heading">{totalItems}</span>
      </p>

      <ul className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page === 1}
            aria-label="Página anterior"
            className={`${baseItemClassName} ${idleItemClassName}`}
          >
            <svg className="w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m15 19-7-7 7-7" />
            </svg>
          </button>
        </li>

        {buildPageItems(page, totalPages).map((item) =>
          typeof item === 'number' ? (
            <li key={item}>
              <button
                type="button"
                onClick={() => onPageChange(item)}
                aria-current={item === page ? 'page' : undefined}
                aria-label={`Página ${item}`}
                className={`${baseItemClassName} ${item === page ? activeItemClassName : idleItemClassName}`}
              >
                {item}
              </button>
            </li>
          ) : (
            <li key={item} aria-hidden="true" className="px-1 text-sm text-body">
              …
            </li>
          ),
        )}

        <li>
          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page === totalPages}
            aria-label="Próxima página"
            className={`${baseItemClassName} ${idleItemClassName}`}
          >
            <svg className="w-4 h-4" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m9 5 7 7-7 7" />
            </svg>
          </button>
        </li>
      </ul>
    </nav>
  )
}
