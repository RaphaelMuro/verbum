import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { ChartTooltipBox } from '@/components/charts/ChartTooltip'

export interface AccuracyDatum {
  key: string
  label: string
  accuracy: number | null
  answered: number
}

const axisTick = { fill: 'var(--color-muted)', fontSize: 11 }

const AccuracyTooltip = ({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
  const datum = payload?.[0]?.payload as AccuracyDatum | undefined
  if (active !== true || datum === undefined) return null
  return <ChartTooltipBox title={datum.label}>{datum.accuracy === null ? 'Sem respostas' : `${Math.round(datum.accuracy)}% de acertos em ${datum.answered} respostas`}</ChartTooltipBox>
}

export const AccuracyChart = ({ data, label }: { data: AccuracyDatum[]; label: string }) => (
  <div className="h-48 w-full" role="img" aria-label={label}>
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
        <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(value: number) => `${value}%`} tick={axisTick} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={AccuracyTooltip} cursor={{ stroke: 'var(--color-line-strong)' }} />
        <Line type="monotone" dataKey="accuracy" stroke="var(--color-accent)" strokeWidth={2} dot={{ r: 3, fill: 'var(--color-accent)', stroke: 'var(--color-surface)', strokeWidth: 2 }} activeDot={{ r: 5 }} connectNulls isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  </div>
)
