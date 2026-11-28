import { useState } from 'react'
import { useLocation } from 'react-router'
import App from '../App.tsx'
import RevealTransition, { type RevealOrigin } from '../components/RevealTransition.tsx'
import Login from './Login.tsx'

export interface LandingState {
  rtOrigin?: RevealOrigin
}

/**
 * Home (/) e Login (/login) vivem no mesmo layout: trocar de rota só abre/fecha a
 * transição, sem remontar as telas. O "voltar" do navegador faz o caminho inverso.
 */
export default function Landing() {
  const location = useLocation()
  const isLogin = location.pathname === '/login'
  const stateOrigin = (location.state as LandingState | null)?.rtOrigin

  // Guarda a última origem para o círculo fechar no mesmo ponto ao voltar.
  const [origin, setOrigin] = useState<RevealOrigin | null>(stateOrigin ?? null)
  if (stateOrigin && stateOrigin !== origin) setOrigin(stateOrigin)

  return <RevealTransition open={isLogin} origin={origin} first={<App />} second={<Login />} />
}
