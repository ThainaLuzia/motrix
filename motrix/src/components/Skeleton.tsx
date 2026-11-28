import { partListClassName, partListItemClassName, partRowGridClassName } from './PartCard.tsx'

interface SkeletonProps {
  label?: string
  /** Quantos cards de placeholder exibir. */
  count?: number
}

const barClassName = 'bg-neutral-quaternary rounded-full'
/** Célula com rótulo (lg+), como o InfoCell do PartCard: barra fina do rótulo em cima, valor embaixo. */
function CellSkeleton({ valueClassName, heightClassName = 'h-5' }: { valueClassName: string; heightClassName?: string }) {
  return (
    <div className="col-span-2 flex flex-col justify-center lg:col-span-1">
      <div className="mb-0.5 hidden h-4 items-center lg:flex">
        <div className={`${barClassName} h-1.5 w-10`} />
      </div>
      <div className={`flex items-center ${heightClassName}`}>
        <div className={`${barClassName} ${valueClassName}`} />
      </div>
    </div>
  )
}

/** Placeholder com o mesmo formato do PartCard (linha única no lg+, empilhado no celular). */
function PartCardSkeleton() {
  return (
    <div
      className={`${partRowGridClassName} w-full px-3 py-2 bg-neutral-secondary-medium border border-default-strong rounded-base shadow-xs`}
    >
      <div className="row-span-6 size-16 self-start rounded-base bg-neutral-quaternary lg:row-span-1 lg:self-center" />
      {/* Nome */}
      <div className="flex h-7 items-center">
        <div className={`${barClassName} h-3.5 w-3/4 max-w-56`} />
      </div>
      {/* Categoria, carro e posição */}
      {/* No lg+ as colunas são "auto" (tamanho do conteúdo), então as barras precisam de largura fixa. */}
      <CellSkeleton valueClassName="h-2 w-2/3 max-w-32 lg:w-16" />
      <CellSkeleton valueClassName="h-2 w-3/4 max-w-48 lg:w-36" />
      <CellSkeleton valueClassName="h-2 w-2/3 max-w-28 lg:w-28" />
      {/* Quantidade */}
      <CellSkeleton valueClassName="h-2 w-1/2 max-w-16 lg:w-14" />
      {/* Preço */}
      <CellSkeleton valueClassName="h-3 w-20" heightClassName="h-6" />

      {/* Status */}
      <div className="col-start-3 row-start-1 flex justify-end self-start lg:col-start-auto lg:row-start-auto lg:self-center">
        <div className={`${barClassName} h-5 w-16`} />
      </div>
    </div>
  )
}

/** Lista de cards animados exibida enquanto o catálogo carrega. */
export default function Skeleton({ label = 'Carregando...', count = 3 }: SkeletonProps) {
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <ul className={partListClassName} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className={partListItemClassName}>
            <PartCardSkeleton />
          </li>
        ))}
      </ul>
      <span className="sr-only">{label}</span>
    </div>
  )
}
