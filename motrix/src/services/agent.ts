import { supabase } from '../lib/supabase.ts'

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
  /** URL local (object URL) da foto enviada pelo usuário, só para exibição. */
  imageUrl?: string
}

/** Webhook do n8n que responde como o agente. */
const AGENT_WEBHOOK_URL = 'https://n8n.flowerslab.ai/webhook/motrix-assist'

/** Lê o claim `session_id` do access token (JWT) do Supabase. */
function readSessionId(accessToken: string): string | undefined {
  try {
    const payload = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = JSON.parse(atob(payload.padEnd(payload.length + ((4 - (payload.length % 4)) % 4), '=')))
    return typeof json.session_id === 'string' ? json.session_id : undefined
  } catch {
    return undefined
  }
}

/** Extrai o texto da resposta do n8n, aceitando os formatos mais comuns. */
function extractReply(data: unknown): string | undefined {
  if (typeof data === 'string') return data
  if (Array.isArray(data)) return extractReply(data[0])
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    for (const key of ['output', 'reply', 'message', 'text', 'response']) {
      if (typeof record[key] === 'string') return record[key]
    }
  }
  return undefined
}

/**
 * Envia a mensagem (e opcionalmente uma foto) para o agente no n8n e devolve a resposta.
 * Body multipart: `message` (texto) e `file` (foto → binary data no n8n).
 * Header `sessionid`: id da sessão do usuário logado no Supabase.
 */
export async function sendAgentMessage(message: string, file?: File | null): Promise<string> {
  const { data: sessionData } = await supabase.auth.getSession()
  const session = sessionData.session
  if (!session) throw new Error('Sessão expirada. Faça login novamente.')
  const sessionId = readSessionId(session.access_token)
  if (!sessionId) throw new Error('Não foi possível identificar a sessão do usuário.')

  const body = new FormData()
  body.append('message', message)
  if (file) body.append('file', file, file.name)

  const response = await fetch(AGENT_WEBHOOK_URL, {
    method: 'POST',
    headers: { sessionid: sessionId },
    body,
  })
  if (!response.ok) throw new Error(`erro ${response.status}`)

  const raw = await response.text()
  let reply: string | undefined
  try {
    reply = extractReply(JSON.parse(raw))
  } catch {
    reply = raw
  }
  reply = reply?.trim()
  if (!reply) throw new Error('O agente não retornou uma resposta.')
  return reply
}
