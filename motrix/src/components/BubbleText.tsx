import styles from './BubbleText.module.css'

interface BubbleTextProps {
  text: string
  as?: 'h1' | 'h2' | 'p'
  className?: string
}

/** Texto em que cada letra "incha" ao passar o mouse, afetando as vizinhas. */
export function BubbleText({ text, as: Tag = 'h1', className = '' }: BubbleTextProps) {
  return (
    <Tag className={`${styles.bubbleText} ${className}`} aria-label={text}>
      {text.split('').map((char, idx) => (
        <span key={idx} className={styles.hoverText} aria-hidden="true">
          {char}
        </span>
      ))}
    </Tag>
  )
}
