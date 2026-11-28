import type { CSSProperties, MouseEvent } from 'react'
import { useNavigate } from 'react-router'
import './App.css'
import { useScrollFade } from './hooks/useScrollFade'
import { BubbleText } from './components/BubbleText'
import type { LandingState } from './pages/Landing'

/** Ordem do item na cascata da transição de tela (ver RevealTransition). */
const rtOrder = (i: number) => ({ '--rt-i': i }) as CSSProperties

function App() {
  const navigate = useNavigate()
  useScrollFade()

  // O círculo da tela de login nasce do ponto clicado (ou do centro do botão, via teclado).
  function handleLoginClick(event: MouseEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const fromPointer = event.detail > 0
    const state: LandingState = {
      rtOrigin: {
        x: fromPointer ? event.clientX : rect.left + rect.width / 2,
        y: fromPointer ? event.clientY : rect.top + rect.height / 2,
      },
    }
    navigate('/login', { state })
  }

  return (
    <>
      <section id="center" className="fade-on-scroll">
        <div id="text" data-rt style={rtOrder(1)}>
          <BubbleText text="Bem-vindo ao Motrix!" />
          <p>
           Seu aplicativo de catalogo de peças de automoveis.
          </p>
        </div>
        {/* Wrapper com data-rt para não sobrescrever as transições próprias do .LoginButton */}
        <div data-rt style={rtOrder(2)} className="flex w-full justify-center">
        <button
          type="button"
          className="LoginButton group relative inline-flex items-center justify-center overflow-hidden"
          onClick={handleLoginClick}
        >
          <span
            aria-hidden="true"
            className="mr-0 w-0 -translate-x-full opacity-0 transition-all duration-200 group-hover:mr-2 group-hover:w-[1.1em] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:mr-2 group-focus-visible:w-[1.1em] group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
          >
            <svg
              viewBox="0 0 15 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-[1.1em] w-[1.1em]"
            >
              <path
                d="M8.14645 3.14645C8.34171 2.95118 8.65829 2.95118 8.85355 3.14645L12.8536 7.14645C13.0488 7.34171 13.0488 7.65829 12.8536 7.85355L8.85355 11.8536C8.65829 12.0488 8.34171 12.0488 8.14645 11.8536C7.95118 11.6583 7.95118 11.3417 8.14645 11.1464L11.2929 8H2.5C2.22386 8 2 7.77614 2 7.5C2 7.22386 2.22386 7 2.5 7H11.2929L8.14645 3.85355C7.95118 3.65829 7.95118 3.34171 8.14645 3.14645Z"
                fill="currentColor"
                fillRule="evenodd"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <span>Login</span>
        </button>
        </div>
      </section>

      <div className="ticks" style={{ marginTop: '5px' }}></div>

      <section id="next-steps" className="fade-on-scroll">
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true" data-rt style={rtOrder(3)}>
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2 data-rt style={rtOrder(4)}>Fale Conosco!</h2>
          <p data-rt style={rtOrder(5)}>Veja nossas formas de contato!</p>
          <ul data-rt style={rtOrder(6)}>
            <li>
              <a href="https://github.com/ThainaLuzia" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a
                href="https://www.linkedin.com/in/thaina-luzia-vieira"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#linkedin-icon"></use>
                </svg>
                LinkedIn
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks" style={{ marginTop: '5px', textAlign: 'center' }}></div>
      <section id="spacer"></section>
    </>
  )
}

export default App
