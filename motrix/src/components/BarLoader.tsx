import type { CSSProperties } from 'react'
import styles from './BarLoader.module.css'

const BAR_COUNT = 5

/** Barras animadas em cascata. */
export function BarLoader() {
  return (
    <div className={styles.bars} aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => (
        <div key={i} className={styles.bar} style={{ '--bar-i': i } as CSSProperties} />
      ))}
    </div>
  )
}

interface PageLoaderProps {
  label?: string
}

/** Tela cheia de carregamento (ex.: entre o login e o Dashboard). */
export default function PageLoader({ label = 'Carregando...' }: PageLoaderProps) {
  return (
    <div role="status" aria-live="polite" className={styles.overlay}>
      <BarLoader />
      <span className="text-sm text-body">{label}</span>
    </div>
  )
}
