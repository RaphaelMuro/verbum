import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Highlighter, NotebookPen, Search } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Badge'
import { Switch, TextField } from '@/components/ui/Field'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/States'
import { noteLink } from '@/components/explore/EntityActions'
import { RefLink } from '@/components/explore/RefLink'
import { useAsync } from '@/hooks/useAsync'
import { db } from '@/services/database/db'
import { loadPassage, type PassageVerse } from '@/services/bible/bibleService'
import { translationById, translations, type TranslationId } from '@/services/bible/translations'
import { formatRef, parseHumanRef, parseRef, toRefString } from '@/utils/references'
import { diffWords, type DiffSegment } from '@/utils/wordDiff'
import { formatDateTime } from '@/utils/date'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'

const suggestions = ['jhn.3.16', 'psa.23.1-6', 'gen.1.1-3', 'rom.8.28', 'isa.53.5', 'mat.5.3-10']

const isTranslationId = (value: string): value is TranslationId => translationById.has(value as TranslationId)

const validRef = (value: string | null): string | null => {
  if (value === null) return null
  try {
    const parsed = parseRef(value)
    return parsed.chapter === undefined ? null : value
  } catch {
    return null
  }
}

const Segments = ({ segments, highlight }: { segments: DiffSegment[]; highlight: boolean }) => (
  <>
    {segments.map((segment, index) => (
      <span key={index} className={cx(highlight && segment.changed && 'rounded bg-warning-soft px-0.5 text-ink underline decoration-warning decoration-2 underline-offset-2')}>
        {segment.text}
      </span>
    ))}
  </>
)

type Column = { id: TranslationId; verses: PassageVerse[] }

const diffPartner = (columns: Column[], id: TranslationId): TranslationId | null => {
  const language = translationById.get(id)?.language
  const partner = columns.find((column) => column.id !== id && translationById.get(column.id)?.language === language)
  return partner?.id ?? null
}

const verseKey = (verse: PassageVerse): string => `${verse.chapter}:${verse.verse}`

export const ComparePage = () => {
  const [params, setParams] = useSearchParams()
  const ref = validRef(params.get('ref')) ?? 'jhn.3.16'
  const selected = (params.get('versoes')?.split(',').filter(isTranslationId) ?? []).slice(0, 3)
  const versions: TranslationId[] = selected.length > 0 ? selected : ['blivre', 'kjv', 'web']
  const [input, setInput] = useState(formatRef(ref))
  const [error, setError] = useState<string | null>(null)
  const [highlight, setHighlight] = useState(true)
  const state = useAsync(async () => Promise.all(versions.map(async (id) => ({ id, verses: await loadPassage(id, ref) }))), [ref, versions.join(',')])
  const notes = useLiveQuery(() => db.notes.filter((note) => note.target?.id === ref).toArray(), [ref], [])

  const update = (nextRef: string, nextVersions: TranslationId[]) => {
    setParams({ ref: nextRef, versoes: nextVersions.join(',') }, { replace: true })
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = parseHumanRef(input)
    if (parsed === null || parsed.chapter === undefined) {
      setError('Referência não reconhecida. Exemplos: João 3:16, Sl 23, Gn 1:1-3.')
      return
    }
    setError(null)
    const nextRef = toRefString(parsed)
    setInput(formatRef(nextRef))
    update(nextRef, versions)
  }

  const toggleVersion = (id: TranslationId) => {
    const next = versions.includes(id) ? versions.filter((item) => item !== id) : [...versions, id]
    if (next.length === 0) return
    update(ref, next.slice(0, 3))
  }

  const diffs = useMemo(() => {
    const result = new Map<string, DiffSegment[]>()
    if (state.status !== 'ready') return result
    for (const column of state.value) {
      const partnerId = diffPartner(state.value, column.id)
      const partner = state.value.find((item) => item.id === partnerId)
      if (partner === undefined) continue
      const partnerText = new Map(partner.verses.map((verse) => [verseKey(verse), verse.text]))
      for (const verse of column.verses) {
        const other = partnerText.get(verseKey(verse))
        if (other !== undefined) result.set(`${column.id}|${verseKey(verse)}`, diffWords(verse.text, other).left)
      }
    }
    return result
  }, [state])

  const hasPairs = versions.some((id) => diffPartner(versions.map((item) => ({ id: item, verses: [] })), id) !== null)
  const parsed = parseRef(ref)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Comparar traduções"
      />
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <TextField label="Referência" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ex.: João 3:16" error={error ?? undefined} />
        </div>
        <Button type="submit" icon={Search}>
          Comparar
        </Button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((item) => (
          <Chip
            key={item}
            selected={item === ref}
            onClick={() => {
              setInput(formatRef(item))
              update(item, versions)
            }}
          >
            {formatRef(item, 'short')}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Traduções">
          {translations.map((translation) => (
            <Chip key={translation.id} selected={versions.includes(translation.id)} onClick={() => toggleVersion(translation.id)}>
              {translation.name}
            </Chip>
          ))}
        </div>
        {hasPairs && <Switch label="Destacar diferenças" checked={highlight} onChange={setHighlight} />}
      </div>
      {state.status === 'loading' && (
        <div className="grid gap-3 md:grid-cols-3">
          {versions.map((id) => (
            <Skeleton key={id} className="h-40" />
          ))}
        </div>
      )}
      {state.status === 'error' && <ErrorState message={state.error.message} />}
      {state.status === 'ready' && (
        <div className={cx('grid gap-3', state.value.length === 2 && 'md:grid-cols-2', state.value.length === 3 && 'md:grid-cols-2 xl:grid-cols-3')}>
          {state.value.map((column) => {
            const translation = translationById.get(column.id)
            return (
              <Card key={column.id}>
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h2 className="font-semibold">{translation?.name}</h2>
                  <span className="text-xs text-muted">{translation?.license}</span>
                </div>
                {column.verses.length === 0 ? (
                  <p className="text-sm text-muted">Trecho não encontrado nesta tradução.</p>
                ) : (
                  <p className="font-serif text-[1.05rem] leading-relaxed" lang={translation?.language === 'en' ? 'en' : 'pt-BR'}>
                    {column.verses.map((verse) => {
                      const segments = diffs.get(`${column.id}|${verseKey(verse)}`)
                      return (
                        <span key={verseKey(verse)}>
                          <sup className="mr-0.5 font-sans text-[0.65rem] font-semibold text-accent">{verse.verse}</sup>
                          {segments === undefined ? verse.text : <Segments segments={segments} highlight={highlight} />}{' '}
                        </span>
                      )
                    })}
                  </p>
                )}
              </Card>
            )
          })}
        </div>
      )}
      {hasPairs && highlight && (
        <p className="flex items-center gap-2 text-sm text-muted">
          <Highlighter className="size-4" aria-hidden />
          Palavras destacadas diferem da outra versão no mesmo idioma.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {parsed.chapter !== undefined && (
          <ButtonLink to={paths.reader(parsed.book, parsed.chapter, parsed.verse)} variant="secondary">
            Ler o capítulo
          </ButtonLink>
        )}
        <ButtonLink to={noteLink('verse', ref, formatRef(ref))} variant="secondary" icon={NotebookPen}>
          Nova observação
        </ButtonLink>
      </div>
      <section>
        <SectionTitle title="Minhas observações" description={`Anotações ligadas a ${formatRef(ref)}.`} />
        {notes.length === 0 ? (
          <EmptyState icon={NotebookPen} title="Nenhuma observação ainda" description="Registre diferenças de expressão, dúvidas ou descobertas sobre este trecho." />
        ) : (
          <ul className="space-y-2">
            {notes.map((note) => (
              <li key={note.id}>
                <Link to={paths.note(note.id)} className="block rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
                  <p className="font-semibold">{note.title}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{note.body}</p>
                  <p className="mt-1 text-xs text-muted">{formatDateTime(note.updatedAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-xs text-muted">
        Somente traduções em domínio público ou com licença livre. Veja a <Link to={paths.about} className="underline">página Sobre</Link>. Referência atual: <RefLink refString={ref} />
      </p>
    </div>
  )
}
