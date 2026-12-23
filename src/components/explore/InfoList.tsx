import type { ReactNode } from 'react'

export const notInScripture = 'Não informado nas Escrituras'

export const InfoList = ({ items }: { items: Array<{ label: string; value: ReactNode | null | undefined }> }) => (
  <dl className="divide-y divide-line">
    {items.map((item) => (
      <div key={item.label} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
        <dt className="text-sm font-medium text-muted">{item.label}</dt>
        <dd className="text-[0.95rem]">{item.value === null || item.value === undefined || item.value === '' ? <span className="text-muted italic">{notInScripture}</span> : item.value}</dd>
      </div>
    ))}
  </dl>
)
