import { supabase } from '../lib/supabase.ts'

export type ChatRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  role: ChatRole
  content: string
}

/** Nome da Edge Function do Supabase que responde como o agente. */
const AGENT_FUNCTION = 'agent-chat'

/**
 * Envia o histórico da conversa para o agente e devolve a resposta dele.
 * A Edge Function recebe `{ messages: [{ role, content }] }` e deve responder `{ reply: string }`.
 */
export async function sendAgentMessage(messages: ChatMessage[]): Promise<string> {
  const { data, error } = await supabase.functions.invoke<{ reply?: string }>(AGENT_FUNCTION, {
    body: { messages: messages.map(({ role, content }) => ({ role, content })) },
  })
  if (error) throw error
  const reply = data?.reply?.trim()
  if (!reply) throw new Error('O agente não retornou uma resposta.')
  return reply
}
