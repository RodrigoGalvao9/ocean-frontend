import type { ChatMessage, ConversationSummary } from '../types/chat'

const MAX_TITLE_LENGTH = 60

function truncate(text: string): string {
  const oneLine = text.replace(/\s+/g, ' ').trim()
  return oneLine.length > MAX_TITLE_LENGTH
    ? `${oneLine.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : oneLine
}

/**
 * Title shown in the header: the API's title when it has one, otherwise the start of the
 * first question in the open conversation, otherwise a neutral label. Never a raw id.
 */
export function conversationTitle(
  activeId: string | null,
  conversations: ConversationSummary[],
  messages: ChatMessage[],
): string {
  if (!activeId) return 'Nova conversa'
  const summary = conversations.find((conversation) => conversation.id === activeId)
  if (summary?.title?.trim()) return truncate(summary.title)
  const firstQuestion = messages.find((message) => message.role === 'user')
  if (firstQuestion?.content.trim()) return truncate(firstQuestion.content)
  return 'Conversa'
}
