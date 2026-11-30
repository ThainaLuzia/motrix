import { useEffect, useState, type CSSProperties, type SubmitEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { LandingState } from './Landing.tsx'
import { supabase } from '../lib/supabase.ts'
import PageLoader from '../components/BarLoader.tsx'

const TITLE = 'Faça seu Login'
const TYPE_SPEED_MS = 80
const DELETE_SPEED_MS = 40
const PAUSE_AFTER_TYPE_MS = 2000
const PAUSE_AFTER_DELETE_MS = 500
/** Tempo mínimo do loader antes de abrir o Dashboard. */
const MIN_LOADER_MS = 1200

/** Ordem do item na cascata da transição de tela (ver RevealTransition). */
const rtOrder = (i: number) => ({ '--rt-i': i }) as CSSProperties

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldName = 'email' | 'password'
type FieldStatus = { state: 'idle' } | { state: 'success' } | { state: 'error'; message: string }

const SUCCESS_MESSAGES: Record<FieldName, string> = {
  email: 'Email preenchido corretamente.',
  password: 'Senha preenchida.',
}

function validateField(name: FieldName, value: string): FieldStatus {
  if (name === 'email') {
    if (!value.trim()) return { state: 'error', message: 'Informe seu email.' }
    if (!EMAIL_PATTERN.test(value.trim())) return { state: 'error', message: 'Digite um email válido.' }
    return { state: 'success' }
  }
  if (!value) return { state: 'error', message: 'Informe sua senha.' }
  return { state: 'success' }
}

const inputBaseClassName = 'block w-full ps-9 py-2.5 border text-sm rounded-base shadow-xs'

const fieldStyles = {
  idle: {
    label: 'text-heading',
    icon: 'text-body',
    input:
      'bg-neutral-secondary-medium border-default-strong text-heading focus:ring-brand focus:border-brand placeholder:text-body',
  },
  success: {
    label: 'text-fg-success-strong',
    icon: 'text-fg-success-strong',
    input:
      'bg-success-soft border-success-subtle text-fg-success-strong focus:ring-success focus:border-success placeholder:text-fg-success-strong',
  },
  error: {
    label: 'text-fg-danger-strong',
    icon: 'text-fg-danger-strong',
    input:
      'bg-danger-soft border-danger-subtle text-fg-danger-strong focus:ring-danger focus:border-danger placeholder:text-fg-danger-strong',
  },
} as const

function FieldMessage({ name, status }: { name: FieldName; status: FieldStatus }) {
  if (status.state === 'idle') return null
  if (status.state === 'success') {
    return (
      <p id={`${name}-message`} className="mt-2.5 text-sm text-fg-success-strong">
        <span className="font-medium">Muito bem!</span> {SUCCESS_MESSAGES[name]}
      </p>
    )
  }
  return (
    <p id={`${name}-message`} role="alert" className="mt-2.5 text-sm text-fg-danger-strong">
      <span className="font-medium">Ops!</span> {status.message}
    </p>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  // Veio da home pelo botão Login: volta no histórico (o círculo fecha no ponto do clique).
  // Acesso direto a /login: substitui pela home, para o "voltar" do navegador não reabrir o login.
  function handleBack() {
    if ((location.state as LandingState | null)?.rtOrigin) navigate(-1)
    else navigate('/', { replace: true })
  }
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isEntering, setIsEntering] = useState(false)
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<FieldName, FieldStatus>>({
    email: { state: 'idle' },
    password: { state: 'idle' },
  })

  function updateField(name: FieldName, status: FieldStatus) {
    setFields((current) => ({ ...current, [name]: status }))
  }

  // Valida ao sair do campo; enquanto digita, só reavalia se o campo já foi marcado.
  function handleFieldBlur(name: FieldName, value: string) {
    updateField(name, validateField(name, value))
  }

  function handleFieldChange(name: FieldName, value: string) {
    setError('')
    if (fields[name].state !== 'idle') updateField(name, validateField(name, value))
  }

  // Falha no login (credenciais inválidas) marca os dois campos como erro até o usuário editar.
  function visualState(name: FieldName) {
    return error ? 'error' : fields[name].state
  }

  function describedBy(name: FieldName) {
    const ids = [!error && fields[name].state !== 'idle' && `${name}-message`, error && 'login-error']
    return ids.filter(Boolean).join(' ') || undefined
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isLoading) return

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '').trim()
    const password = String(formData.get('password') ?? '')

    const emailStatus = validateField('email', email)
    const passwordStatus = validateField('password', password)
    setFields({ email: emailStatus, password: passwordStatus })
    if (emailStatus.state === 'error' || passwordStatus.state === 'error') return

    setError('')
    setIsLoading(true)

    // A sessão do Supabase Auth é o que preenche pecas.user_id (auth.uid()) e libera o RLS.
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
    if (authError) {
      setError('Email ou senha inválidos.')
      setIsLoading(false)
      return
    }

    // Mostra o loader de tela cheia enquanto o Dashboard carrega (com tempo mínimo para não "piscar").
    setIsEntering(true)
    try {
      await Promise.all([
        import('./Dashboard.tsx'),
        new Promise((resolve) => setTimeout(resolve, MIN_LOADER_MS)),
      ])
      navigate('/dashboard')
    } catch {
      setIsEntering(false)
      setIsLoading(false)
    }
  }
  const [typedLength, setTypedLength] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)
  const [prefersReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    if (prefersReducedMotion) return

    let delay = isDeleting ? DELETE_SPEED_MS : TYPE_SPEED_MS
    let next = () => setTypedLength((length) => length + (isDeleting ? -1 : 1))

    if (!isDeleting && typedLength === TITLE.length) {
      delay = PAUSE_AFTER_TYPE_MS
      next = () => setIsDeleting(true)
    } else if (isDeleting && typedLength === 0) {
      delay = PAUSE_AFTER_DELETE_MS
      next = () => setIsDeleting(false)
    }

    const timeout = setTimeout(next, delay)
    return () => clearTimeout(timeout)
  }, [typedLength, isDeleting, prefersReducedMotion])

  const visibleLength = prefersReducedMotion ? TITLE.length : typedLength

  return (
    <section className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
      {isEntering && <PageLoader label="Entrando..." />}
      <div className="w-full max-w-sm text-left">
        <button
          type="button"
          onClick={handleBack}
          data-rt
          style={rtOrder(0)}
          className="group inline-flex items-center gap-2 text-sm font-medium text-body hover:text-[#bed084] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#bed084] rounded-base px-1 py-0.5 cursor-pointer"
        >
          <svg
            className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
            viewBox="0 0 15 15"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6.85355 3.14645C7.04882 3.34171 7.04882 3.65829 6.85355 3.85355L3.70711 7H12.5C12.7761 7 13 7.22386 13 7.5C13 7.77614 12.7761 8 12.5 8H3.70711L6.85355 11.1464C7.04882 11.3417 7.04882 11.6583 6.85355 11.8536C6.65829 12.0488 6.34171 12.0488 6.14645 11.8536L2.14645 7.85355C1.95118 7.65829 1.95118 7.34171 2.14645 7.14645L6.14645 3.14645C6.34171 2.95118 6.65829 2.95118 6.85355 3.14645Z"
              fill="currentColor"
              fillRule="evenodd"
              clipRule="evenodd"
            />
          </svg>
          Voltar
        </button>
        <h1 className="text-center" aria-label={TITLE} data-rt style={rtOrder(1)}>
          <span aria-hidden="true">{TITLE.slice(0, visibleLength)}</span>
          <span
            aria-hidden="true"
            className="inline-block w-0.5 h-[1em] ms-1 align-middle bg-current animate-pulse"
          />
        </h1>
        <form className="space-y-5" onSubmit={handleSubmit} noValidate>
          <div data-rt style={rtOrder(2)}>
            <label htmlFor="email" className={`block mb-2.5 text-sm font-medium ${fieldStyles[visualState('email')].label}`}>
              Seu Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none">
                <svg
                  className={`w-4 h-4 ${fieldStyles[visualState('email')].icon}`}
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
                    d="m3.5 5.5 7.893 6.036a1 1 0 0 0 1.214 0L20.5 5.5M4 19h16a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1Z"
                  />
                </svg>
              </div>
              <input
                type="text"
                id="email"
                name="email"
                required
                autoComplete="username"
                aria-invalid={visualState('email') === 'error' ? true : undefined}
                aria-describedby={describedBy('email')}
                onBlur={(e) => handleFieldBlur('email', e.currentTarget.value)}
                onChange={(e) => handleFieldChange('email', e.currentTarget.value)}
                className={`${inputBaseClassName} ${fieldStyles[visualState('email')].input} pe-3`}
                placeholder="Digite seu email aqui..."
              />
            </div>
            {!error && <FieldMessage name="email" status={fields.email} />}
          </div>

          <div data-rt style={rtOrder(3)}>
            <label htmlFor="password" className={`block mb-2.5 text-sm font-medium ${fieldStyles[visualState('password')].label}`}>
              Sua Senha
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none">
                <svg
                  className={`w-4 h-4 ${fieldStyles[visualState('password')].icon}`}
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
                    d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
                  />
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeWidth="2"
                    d="M17.5 12a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0Z"
                  />
                </svg>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                required
                autoComplete="current-password"
                aria-invalid={visualState('password') === 'error' ? true : undefined}
                aria-describedby={describedBy('password')}
                onBlur={(e) => handleFieldBlur('password', e.currentTarget.value)}
                onChange={(e) => handleFieldChange('password', e.currentTarget.value)}
                className={`${inputBaseClassName} ${fieldStyles[visualState('password')].input} pe-10`}
                placeholder="Digite sua senha aqui..."
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                aria-pressed={showPassword}
                aria-controls="password"
                className="absolute inset-y-0 end-0 flex items-center pe-3 text-body hover:text-heading cursor-pointer"
              >
                {showPassword ? (
                  <svg
                    className="w-4 h-4"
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
                      d="M3.933 13.909A4.357 4.357 0 0 1 3 12c0-1 4-6 9-6m7.6 3.8A5.068 5.068 0 0 1 21 12c0 1-3 6-9 6-.314 0-.62-.014-.918-.04M5 19 19 5m-4 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                ) : (
                  <svg
                    className="w-4 h-4"
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke="currentColor"
                      strokeWidth="2"
                      d="M21 12c0 1.2-4.03 6-9 6s-9-4.8-9-6c0-1.2 4.03-6 9-6s9 4.8 9 6Z"
                    />
                    <path
                      stroke="currentColor"
                      strokeWidth="2"
                      d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                    />
                  </svg>
                )}
              </button>
            </div>
            {!error && <FieldMessage name="password" status={fields.password} />}
          </div>

          {error && (
            <p id="login-error" role="alert" className="text-sm text-fg-danger-strong">
              <span className="font-medium">Ops!</span> {error}
            </p>
          )}

          {/* Wrapper com data-rt para não sobrescrever as transições próprias do botão (mesmo padrão do App.tsx) */}
          <div data-rt style={rtOrder(4)}>
          <button
            type="submit"
            disabled={isLoading}
            aria-busy={isLoading}
            className="group inline-flex w-full items-center justify-center overflow-hidden text-[#16171d] bg-[#bed084] enabled:hover:bg-[#a9bd6c] enabled:hover:shadow-[var(--shadow)] motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:-translate-y-1 motion-safe:enabled:active:scale-x-90 motion-safe:enabled:active:scale-y-110 transition-[background-color,box-shadow,translate,scale] duration-300 ease-[cubic-bezier(0.175,0.885,0.32,1.275)] focus:ring-4 focus:ring-brand-medium shadow-xs font-medium rounded-base text-sm px-4 py-2.5 focus:outline-none cursor-pointer disabled:cursor-wait disabled:opacity-80"
          >
            {isLoading ? (
              <>
                <svg
                  className="w-4 h-4 me-2 animate-spin"
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4Z"
                  />
                </svg>
                Carregando...
              </>
            ) : (
              <>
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
              </>
            )}
          </button>
          </div>
        </form>
      </div>
    </section>
  )
}
