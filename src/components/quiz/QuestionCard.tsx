import type { QuizQuestion, QuizResponse } from '@/services/quiz/quizTypes'
import { quizKindLabels } from '@/services/quiz/quizTypes'
import { difficultyLabels } from '@/services/content/cardFilter'
import { Badge } from '@/components/ui/Badge'
import { difficultyTone } from '@/components/flashcards/cardMeta'
import { ChoiceView, MatchView, OrderView, TrueFalseView, TypingView } from '@/components/quiz/QuestionViews'

export const QuestionCard = ({ question, response, onAnswer, showCorrection }: { question: QuizQuestion; response: QuizResponse | null; onAnswer: (response: QuizResponse) => void; showCorrection: boolean }) => (
  <div className="rounded-[1.75rem] border border-line bg-surface p-5 shadow-[var(--shadow-soft)] sm:p-6">
    <div className="mb-3 flex flex-wrap gap-1.5">
      <Badge tone="accent">{quizKindLabels[question.kind]}</Badge>
      <Badge tone={difficultyTone[question.level]}>{difficultyLabels[question.level]}</Badge>
    </div>
    <h2 className="mb-5 text-xl leading-snug font-semibold text-balance">{question.prompt}</h2>
    {question.format === 'choice' && <ChoiceView key={question.id} question={question} response={response} onAnswer={onAnswer} showCorrection={showCorrection} />}
    {question.format === 'true-false' && <TrueFalseView key={question.id} question={question} response={response} onAnswer={onAnswer} showCorrection={showCorrection} />}
    {question.format === 'typing' && <TypingView key={question.id} question={question} response={response} onAnswer={onAnswer} showCorrection={showCorrection} />}
    {question.format === 'order' && <OrderView key={question.id} question={question} response={response} onAnswer={onAnswer} showCorrection={showCorrection} />}
    {question.format === 'match' && <MatchView key={question.id} question={question} response={response} onAnswer={onAnswer} showCorrection={showCorrection} />}
  </div>
)
