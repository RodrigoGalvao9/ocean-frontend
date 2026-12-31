import { useCallback, useEffect, useState } from 'react'
import { ApiError, api } from '../services/api'
import { sendChatMessage } from '../services/chatService'
import type { ChatMessage, ChatResponse, ConversationSummary } from '../types/chat'

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Informational (not a failure): e.g. the conversation was lost and a new one was started.
  const [notice, setNotice] = useState<string | null>(null)

  const refreshConversations = useCallback(async () => {
    try {
      setConversations(await api.listConversations())
    } catch {
      // Listing is supplementary; chat remains usable if it is unavailable.
    }
  }, [])

  useEffect(() => {
    void refreshConversations()
  }, [refreshConversations])

  const newConversation = useCallback(() => {
    setMessages([])
    setConversationId(null)
    setError(null)
    setNotice(null)
  }, [])

  const openConversation = useCallback(async (id: string) => {
    setIsLoading(true)
    setError(null)
    setNotice(null)
    try {
      const conversation = await api.getConversation(id)
      setConversationId(conversation.id)
      setMessages(conversation.messages)
    } catch (caught) {
      if (caught instanceof ApiError && caught.isConversationGone) {
        setNotice('Essa conversa não existe mais (o servidor reiniciou ou a sessão mudou).')
        await refreshConversations()
      } else {
        setError(
          caught instanceof Error ? caught.message : 'Não foi possível abrir a conversa.',
        )
      }
    } finally {
      setIsLoading(false)
    }
  }, [refreshConversations])

  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await api.deleteConversation(id)
      } catch (caught) {
        // Already gone on the server is the outcome the user wanted.
        if (!(caught instanceof ApiError && caught.isConversationGone)) {
          setError(
            caught instanceof Error
              ? caught.message
              : 'Não foi possível excluir a conversa.',
          )
          return
        }
      }
      if (conversationId === id) newConversation()
      await refreshConversations()
    },
    [conversationId, newConversation, refreshConversations],
  )

  const sendMessage = useCallback(
    async (content: string) => {
      const message = content.trim()
      if (!message || isLoading) return

      setError(null)
      setNotice(null)
      const userMessage: ChatMessage = { role: 'user', content: message }
      setMessages((current) => [...current, userMessage])
      setIsLoading(true)

      try {
        let response: ChatResponse
        try {
          response = await sendChatMessage(message, conversationId)
        } catch (caught) {
          const conversationLost =
            conversationId !== null &&
            caught instanceof ApiError &&
            caught.isConversationGone
          if (!conversationLost) throw caught
          // The API no longer knows this conversation (restart or new session). Start a new
          // one with the same message instead of failing forever, and say so.
          setConversationId(null)
          setMessages([userMessage])
          setNotice(
            'A conversa anterior não existe mais (o servidor reiniciou ou a sessão mudou). ' +
              'Comecei uma nova conversa com a sua mensagem; o histórico anterior não foi mantido.',
          )
          response = await sendChatMessage(message, null)
        }
        setConversationId(response.conversation_id)
        setMessages((current) => [
          ...current,
          {
            role: 'assistant',
            content: response.response,
            metadata: response.sources?.length
              ? { sources: response.sources }
              : {},
          },
        ])
        await refreshConversations()
      } catch (caught) {
        setError(
          caught instanceof Error ? caught.message : 'Não foi possível enviar a mensagem.',
        )
      } finally {
        setIsLoading(false)
      }
    },
    [conversationId, isLoading, refreshConversations],
  )

  return {
    messages,
    conversationId,
    conversations,
    isLoading,
    error,
    notice,
    sendMessage,
    newConversation,
    openConversation,
    deleteConversation,
  }
}
