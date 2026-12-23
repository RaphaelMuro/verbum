const pad = (value: number): string => String(value).padStart(2, '0')

export const DAY_MS = 86_400_000

export const toDayKey = (date: Date | number = new Date()): string => {
  const value = typeof date === 'number' ? new Date(date) : date
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

export const fromDayKey = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

export const addDays = (key: string, amount: number): string => {
  const date = fromDayKey(key)
  date.setDate(date.getDate() + amount)
  return toDayKey(date)
}

export const diffDays = (from: string, to: string): number =>
  Math.round((fromDayKey(to).getTime() - fromDayKey(from).getTime()) / DAY_MS)

export const startOfDay = (time: number): number => fromDayKey(toDayKey(time)).getTime()

export const endOfDay = (time: number): number => startOfDay(time) + DAY_MS - 1

export const weekdayOf = (key: string): number => fromDayKey(key).getDay()

export const lastDays = (count: number, today: string = toDayKey()): string[] =>
  Array.from({ length: count }, (_, index) => addDays(today, index - count + 1))

export const formatDay = (key: string, options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }): string =>
  new Intl.DateTimeFormat('pt-BR', options).format(fromDayKey(key))

export const formatDateTime = (time: number): string =>
  new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(time))

export const formatDuration = (ms: number): string => {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 1) return '< 1 min'
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`
}

export const formatInterval = (ms: number): string => {
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${Math.max(1, minutes)} min`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h`
  const days = Math.round(ms / DAY_MS)
  if (days < 30) return `${days} d`
  const months = Math.round(days / 30)
  if (months < 12) return `${months} m`
  return `${(days / 365).toFixed(1).replace('.', ',')} a`
}

export const greetingFor = (date: Date = new Date()): string => {
  const hour = date.getHours()
  if (hour < 5) return 'Boa noite'
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}
