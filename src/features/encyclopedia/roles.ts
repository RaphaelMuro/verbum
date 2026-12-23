import type { CharacterRole } from '@/types/content'

export const roleLabels: Record<CharacterRole, string> = {
  king: 'Rei',
  queen: 'Rainha',
  prophet: 'Profeta',
  prophetess: 'Profetisa',
  priest: 'Sacerdote',
  judge: 'Juiz',
  apostle: 'Apóstolo',
  disciple: 'Discípulo',
  patriarch: 'Patriarca',
  matriarch: 'Matriarca',
  military: 'Militar',
  servant: 'Servo',
  ruler: 'Governante',
  foreigner: 'Estrangeiro',
  scribe: 'Escriba',
  youth: 'Jovem',
  leader: 'Líder',
  artisan: 'Artesão',
  evangelist: 'Evangelista',
}

export const roleFilters: Array<{ value: string; label: string; roles: CharacterRole[] }> = [
  { value: 'king', label: 'Reis e rainhas', roles: ['king', 'queen'] },
  { value: 'prophet', label: 'Profetas', roles: ['prophet', 'prophetess'] },
  { value: 'apostle', label: 'Apóstolos', roles: ['apostle'] },
  { value: 'judge', label: 'Juízes', roles: ['judge'] },
  { value: 'priest', label: 'Sacerdotes', roles: ['priest'] },
  { value: 'patriarch', label: 'Patriarcas e matriarcas', roles: ['patriarch', 'matriarch'] },
  { value: 'disciple', label: 'Discípulos', roles: ['disciple', 'evangelist'] },
  { value: 'military', label: 'Militares', roles: ['military'] },
  { value: 'foreigner', label: 'Estrangeiros', roles: ['foreigner'] },
]
