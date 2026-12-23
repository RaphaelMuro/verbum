import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { SelectField, TextArea } from '@/components/ui/Field'
import { db } from '@/services/database/db'
import { createId } from '@/utils/text'
import { useToast } from '@/components/ui/Toast'

const reasons = [
  { value: 'reference', label: 'Referência incorreta' },
  { value: 'answer', label: 'Resposta incorreta' },
  { value: 'ambiguous', label: 'Pergunta ambígua' },
  { value: 'typo', label: 'Erro de digitação' },
  { value: 'other', label: 'Outro' },
]

export const ReportModal = ({ cardId, onClose }: { cardId: string | null; onClose: () => void }) => {
  const [reason, setReason] = useState('reference')
  const [message, setMessage] = useState('')
  const { notify } = useToast()
  const submit = async () => {
    if (cardId === null) return
    await db.reports.put({ id: createId('report'), cardId, reason, message: message.trim(), createdAt: Date.now() })
    notify({ tone: 'success', title: 'Obrigado pelo aviso', description: 'O relato ficou salvo neste dispositivo e pode ser exportado no backup.' })
    setMessage('')
    onClose()
  }
  return (
    <Modal
      open={cardId !== null}
      onClose={onClose}
      title="Reportar erro no conteúdo"
      description="Ajude a manter o conteúdo fiel às Escrituras."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void submit()}>Salvar relato</Button>
        </>
      }
    >
      <div className="space-y-4">
        <SelectField label="Motivo" value={reason} onChange={(event) => setReason(event.target.value)} options={reasons} />
        <TextArea label="Detalhes" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Descreva o que está errado e, se possível, a referência correta." />
      </div>
    </Modal>
  )
}
