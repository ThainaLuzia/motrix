import { useNavigate } from 'react-router'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import { useScrollFade } from './hooks/useScrollFade'
import { BubbleText } from './components/BubbleText'

function App() {
  const navigate = useNavigate()
  useScrollFade()

  return (
    <>
      <section id="center" className="fade-on-scroll">
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div id="text">
          <BubbleText text="Bem-vindo ao Motrix!" />
          <p>
           Seu aplicativo de catalogo de peças de automoveis.
          </p>
        </div>
        <button
          type="button"
          className="LoginButton group relative inline-flex items-center justify-center overflow-hidden"
          onClick={() => navigate('/login')}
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
      </section>

      <div className="ticks" style={{ marginTop: '5px' }}></div>

      <section id="next-steps" className="fade-on-scroll">
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2 >Fale Conosco!</h2>
          <p>Veja nossas formas de contato!</p>
          <ul>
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
