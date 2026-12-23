import { ExternalLink } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { ButtonLink } from '@/components/ui/Button'
import { PassageText } from '@/components/bible/PassageText'
import type { RefString } from '@/types/content'
import { formatRef, parseRef } from '@/utils/references'
import { paths } from '@/routes/paths'

export const PassageModal = ({ refString, onClose }: { refString: RefString | null; onClose: () => void }) => {
  const parsed = refString === null ? null : parseRef(refString)
  return (
    <Modal
      open={refString !== null}
      onClose={onClose}
      title={refString === null ? '' : formatRef(refString)}
      footer={
        parsed !== null ? (
          <ButtonLink to={parsed.chapter === undefined ? paths.book(parsed.book) : paths.reader(parsed.book, parsed.chapter, parsed.verse)} variant="secondary" icon={ExternalLink} onClick={onClose}>
            {parsed.chapter === undefined ? 'Ver livro' : 'Abrir no leitor'}
          </ButtonLink>
        ) : undefined
      }
    >
      {refString !== null && parsed?.chapter !== undefined ? <PassageText refString={refString} /> : <p className="text-sm text-muted">Esta referência aponta para o livro inteiro.</p>}
    </Modal>
  )
}
