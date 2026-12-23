import type { Difficulty, SourceKind } from '@/types/content'
import type { BadgeTone } from '@/components/ui/Badge'

export const difficultyTone: Record<Difficulty, BadgeTone> = {
  beginner: 'success',
  intermediate: 'info',
  advanced: 'warning',
  expert: 'danger',
}

export const sourceLabels: Record<SourceKind, string> = {
  biblical: 'Texto bíblico',
  historical: 'Informação histórica',
  tradition: 'Tradição',
  interpretation: 'Interpretação teológica',
  academic: 'Hipótese acadêmica',
}
