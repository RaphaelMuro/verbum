import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts'
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent'
import { ChartTooltipBox } from '@/components/charts/ChartTooltip'

export interface ActivityDatum {
  key: string
  label: string
  value: number
  detail: string
}

const axisTick = { fill: 'var(--color-muted)', fontSize: 11 }

const ActivityTooltip = ({ active, payload }: TooltipContentProps<ValueType, NameType>) => {
  const datum = payload?.[0]?.payload as ActivityDatum | undefined
  if (active !== true || datum === undefined) return null
  return <ChartTooltipBox title={datum.label}>{datum.detail}</ChartTooltipBox>
}

export const ActivityChart = ({ data, label, color = 'var(--color-primary)' }: { data: ActivityDatum[]; label: string; color?: string }) => (
  <div className="h-56 w-full" role="img" aria-label={label}>
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -20 }} barCategoryGap={2}>
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
        <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
        <Tooltip content={ActivityTooltip} cursor={{ fill: 'var(--color-surface-2)' }} />
        <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  </div>
)
