import { useEffect } from 'react'

/** Fração mínima do elemento visível na tela para ele ficar aparente. */
const VISIBLE_RATIO = 0.35

/**
 * Aplica fade in/out nos elementos com a classe `.fade-on-scroll`:
 * aparecem ao entrar na tela e somem (fade out) quando a maior parte
 * deles sai da área visível durante a rolagem.
 */
export function useScrollFade(selector = '.fade-on-scroll') {
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(selector)

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle(
            'is-visible',
            entry.isIntersecting && entry.intersectionRatio >= VISIBLE_RATIO,
          )
        }
      },
      { threshold: [0, VISIBLE_RATIO, 0.6, 1] },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [selector])
}
