import { BookOpen, Fish, Waves, Wind } from 'lucide-react'

// Each suggestion maps to something Ocean can really answer: sea conditions, fishing closures
// (defeso) and the knowledge base (tide glossary, Beaufort scale). Keep it that way.
const suggestions = [
  {
    title: 'Como está o mar em Recife agora?',
    icon: Waves,
  },
  {
    title: 'Existe defeso da lagosta em Pernambuco?',
    icon: Fish,
  },
  {
    title: 'O que é preamar?',
    icon: BookOpen,
  },
  {
    title: 'Como funciona a escala Beaufort?',
    icon: Wind,
  },
]

interface EmptyStateProps {
  onSuggestion: (prompt: string) => void
}

export default function EmptyState({ onSuggestion }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-emblem"><Waves size={30} /></div>
      <p className="empty-eyebrow">INTELIGÊNCIA MARÍTIMA</p>
      <h1>O que você quer saber sobre o mar?</h1>
      <p className="empty-description">
        Consulte as condições do mar, a tábua de marés, os períodos de defeso
        da pesca e conceitos como preamar e a escala Beaufort.
      </p>
      <div className="suggestion-grid">
        {suggestions.map(({ title, icon: Icon }) => (
          <button
            type="button"
            className="suggestion-card"
            key={title}
            onClick={() => onSuggestion(title)}
          >
            <Icon size={17} />
            <span>{title}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
