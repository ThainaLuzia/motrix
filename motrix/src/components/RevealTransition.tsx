import { useState, type CSSProperties, type ReactNode, type TransitionEvent } from 'react'
import styles from './RevealTransition.module.css'
import DotBackground from './DotBackground'

/** Ponto (coordenadas da viewport) de onde o círculo da 2ª tela nasce. */
export interface RevealOrigin {
  x: number
  y: number
}

type Phase = 'closed' | 'opening' | 'open' | 'closing'

const phaseClassName: Record<Phase, string> = {
  closed: '',
  opening: styles.open,
  open: `${styles.open} ${styles.settled}`,
  closing: styles.revealing,
}

interface RevealTransitionProps {
  open: boolean
  origin?: RevealOrigin | null
  first: ReactNode
  second: ReactNode
}

/**
 * Troca entre duas telas: os itens `[data-rt]` da 1ª saem em cascata, a 2ª é revelada
 * em círculo a partir de `origin` e seus itens `[data-rt]` entram em cascata.
 * Use `style={{ '--rt-i': n }}` nos itens para definir a ordem da cascata.
 */
export default function RevealTransition({ open, origin, first, second }: RevealTransitionProps) {
  // Começar já aberto (ex.: acesso direto a /login) não anima nada.
  const [phase, setPhase] = useState<Phase>(open ? 'open' : 'closed')
  const [prevOpen, setPrevOpen] = useState(open)

  if (open !== prevOpen) {
    setPrevOpen(open)
    setPhase(open ? 'opening' : 'closing')
  }

  function handleTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.propertyName !== 'clip-path') return
    setPhase((current) => {
      if (current === 'opening') return 'open'
      if (current === 'closing') return 'closed'
      return current
    })
  }

  const style = {
    '--rt-ox': origin ? `${origin.x}px` : '50%',
    '--rt-oy': origin ? `${origin.y}px` : '50%',
  } as CSSProperties

  return (
    <div className={`${styles.stage} ${phaseClassName[phase]}`} style={style}>
      <div className={styles.first} inert={open}>
        {first}
      </div>
      <div className={styles.second} inert={!open} onTransitionEnd={handleTransitionEnd}>
        <DotBackground />
        <div className={styles.frame}>{second}</div>
      </div>
    </div>
  )
}
