import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Lightbulb, X } from 'lucide-react'
import type { ChoiceQuestion, MatchQuestion, OrderQuestion, QuizResponse, TrueFalseQuestion, TypingQuestion } from '@/services/quiz/quizTypes'
import { Button } from '@/components/ui/Button'
import { cx } from '@/utils/cx'
import { useHotkeys } from '@/hooks/useHotkeys'

interface ViewProps<Q> {
  question: Q
  response: QuizResponse | null
  onAnswer: (response: QuizResponse) => void
  showCorrection: boolean
}

const letters = ['A', 'B', 'C', 'D', 'E', 'F']

export const ChoiceView = ({ question, response, onAnswer, showCorrection }: ViewProps<ChoiceQuestion>) => {
  const [visibleClues, setVisibleClues] = useState(question.kind === 'clues' ? 1 : (question.clues?.length ?? 0))
  const answered = response !== null
  const chosen = response?.format === 'choice' ? response.index : null
  useHotkeys(Object.fromEntries(question.options.map((_, index) => [String(index + 1), () => !answered && onAnswer({ format: 'choice', index })])), !answered)
  return (
    <div className="space-y-4">
      {question.quote !== undefined && <blockquote className="rounded-2xl border-l-4 border-accent bg-accent-soft px-4 py-3 font-serif text-[1.05rem] leading-relaxed">{question.quote}</blockquote>}
      {question.clues !== undefined && question.clues.length > 0 && (
        <div className="space-y-2">
          <ol className="space-y-2">
            {question.clues.slice(0, visibleClues).map((clue, index) => (
              <li key={clue} className="flex gap-3 rounded-xl bg-surface-2 px-3.5 py-2.5 text-[0.95rem]">
                <span className="font-serif font-semibold text-accent">{index + 1}</span>
                {clue}
              </li>
            ))}
          </ol>
          {visibleClues < question.clues.length && !answered && (
            <Button variant="ghost" size="sm" icon={Lightbulb} onClick={() => setVisibleClues((current) => current + 1)}>
              Mais uma pista ({question.clues.length - visibleClues} restantes)
            </Button>
          )}
        </div>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {question.options.map((option, index) => {
          const isCorrect = index === question.answerIndex
          const isChosen = index === chosen
          const state = !answered || !showCorrection ? (isChosen ? 'chosen' : 'idle') : isCorrect ? 'correct' : isChosen ? 'wrong' : 'idle'
          return (
            <button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => onAnswer({ format: 'choice', index })}
              className={cx(
                'flex min-h-14 items-center gap-3 rounded-2xl border px-4 py-3 text-left text-[0.95rem] transition',
                state === 'idle' && 'border-line bg-surface hover:border-line-strong',
                state === 'chosen' && 'border-primary bg-surface-2',
                state === 'correct' && 'border-success bg-success-soft',
                state === 'wrong' && 'border-danger bg-danger-soft',
                answered && state === 'idle' && 'opacity-60',
              )}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-xs font-semibold">{letters[index]}</span>
              <span className="flex-1">{option}</span>
              {state === 'correct' && <Check size={18} className="text-success" aria-label="Correta" />}
              {state === 'wrong' && <X size={18} className="text-danger" aria-label="Sua resposta, incorreta" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const TrueFalseView = ({ question, response, onAnswer, showCorrection }: ViewProps<TrueFalseQuestion>) => {
  const answered = response !== null
  const chosen = response?.format === 'true-false' ? response.value : null
  useHotkeys({ v: () => !answered && onAnswer({ format: 'true-false', value: true }), f: () => !answered && onAnswer({ format: 'true-false', value: false }) }, !answered)
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface-2 px-4 py-3">
        <p className="text-sm font-semibold text-muted">Resposta proposta</p>
        <p className="mt-1 font-serif text-xl font-semibold">{question.statement}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[true, false].map((value) => {
          const isChosen = chosen === value
          const correct = value === question.value
          return (
            <button
              key={String(value)}
              type="button"
              disabled={answered}
              onClick={() => onAnswer({ format: 'true-false', value })}
              className={cx(
                'flex min-h-14 items-center justify-center gap-2 rounded-2xl border text-base font-semibold transition',
                !answered || !showCorrection ? (isChosen ? 'border-primary bg-surface-2' : 'border-line bg-surface hover:border-line-strong') : correct ? 'border-success bg-success-soft text-success' : isChosen ? 'border-danger bg-danger-soft text-danger' : 'border-line opacity-60',
              )}
            >
              {value ? <Check size={18} aria-hidden /> : <X size={18} aria-hidden />}
              {value ? 'Verdadeiro' : 'Falso'}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export const TypingView = ({ question, response, onAnswer, showCorrection }: ViewProps<TypingQuestion>) => {
  const [text, setText] = useState('')
  const answered = response !== null
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault()
        if (text.trim() !== '' && !answered) onAnswer({ format: 'typing', text })
      }}
    >
      <label className="sr-only" htmlFor="typing-answer">
        Sua resposta
      </label>
      <input
        id="typing-answer"
        name={question.id}
        value={answered && response?.format === 'typing' ? response.text : text}
        onChange={(event) => setText(event.target.value)}
        disabled={answered}
        autoFocus
        autoComplete="off"
        autoCapitalize="sentences"
        placeholder="Digite sua resposta"
        className="min-h-14 w-full rounded-2xl border border-line bg-surface px-4 text-lg focus:border-accent focus:outline-none"
      />
      {!answered && (
        <Button type="submit" fullWidth size="lg" disabled={text.trim() === ''}>
          Responder
        </Button>
      )}
      {answered && showCorrection && <p className="text-sm text-muted">Acentos e pequenas variações de grafia são aceitos.</p>}
    </form>
  )
}

export const OrderView = ({ question, response, onAnswer, showCorrection }: ViewProps<OrderQuestion>) => {
  const [items, setItems] = useState(question.shuffled)
  const answered = response !== null
  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const next = [...items]
    const current = next[index] as string
    next[index] = next[target] as string
    next[target] = current
    setItems(next)
  }
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {items.map((item, index) => {
          const correct = question.items[index] === item
          return (
            <li key={item} className={cx('flex min-h-14 items-center gap-2 rounded-2xl border px-3 py-2', answered && showCorrection ? (correct ? 'border-success bg-success-soft' : 'border-danger bg-danger-soft') : 'border-line bg-surface')}>
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface-2 text-sm font-semibold">{index + 1}</span>
              <span className="flex-1 text-[0.95rem]">{item}</span>
              {!answered && (
                <span className="flex gap-1">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className="grid size-10 place-items-center rounded-xl hover:bg-surface-2 disabled:opacity-30" aria-label={`Mover ${item} para cima`}>
                    <ArrowUp size={18} aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(index, 1)} disabled={index === items.length - 1} className="grid size-10 place-items-center rounded-xl hover:bg-surface-2 disabled:opacity-30" aria-label={`Mover ${item} para baixo`}>
                    <ArrowDown size={18} aria-hidden />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {!answered && (
        <Button fullWidth size="lg" onClick={() => onAnswer({ format: 'order', items })}>
          Confirmar ordem
        </Button>
      )}
    </div>
  )
}

export const MatchView = ({ question, response, onAnswer, showCorrection }: ViewProps<MatchQuestion>) => {
  const [rights, setRights] = useState<string[]>(question.pairs.map(() => ''))
  const answered = response !== null
  const chosen = response?.format === 'match' ? response.rights : rights
  const complete = rights.every((value) => value !== '')
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {question.pairs.map((pair, index) => {
          const correct = chosen[index] === pair.right
          return (
            <li key={pair.left} className={cx('rounded-2xl border p-3', answered && showCorrection ? (correct ? 'border-success bg-success-soft' : 'border-danger bg-danger-soft') : 'border-line bg-surface')}>
              <label className="block text-[0.95rem] font-medium" htmlFor={`match-${index}`}>
                {pair.left}
              </label>
              <select
                id={`match-${index}`}
                disabled={answered}
                value={chosen[index] ?? ''}
                onChange={(event) => setRights((current) => current.map((value, position) => (position === index ? event.target.value : value)))}
                className="mt-2 min-h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.95rem]"
              >
                <option value="">Escolha…</option>
                {question.rightOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
              {answered && showCorrection && !correct && <p className="mt-1.5 text-sm text-success">Correto: {pair.right}</p>}
            </li>
          )
        })}
      </ul>
      {!answered && (
        <Button fullWidth size="lg" disabled={!complete} onClick={() => onAnswer({ format: 'match', rights })}>
          Confirmar associações
        </Button>
      )}
    </div>
  )
}
