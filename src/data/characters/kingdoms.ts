import type { RefString } from '@/types/content'

export type Kingdom = 'united' | 'israel' | 'judah'

export interface KingdomReign {
  kingdom: Kingdom
  ref: RefString
}

export const kingdomLabels: Record<Kingdom, string> = {
  united: 'Reino Unido de Israel',
  israel: 'Reino do Norte (Israel)',
  judah: 'Reino do Sul (Judá)',
}

export const reigns: Record<string, KingdomReign> = {
  saul: { kingdom: 'united', ref: '1sa.11.15' },
  davi: { kingdom: 'united', ref: '2sa.5.3' },
  salomao: { kingdom: 'united', ref: '1ki.4.1' },
  roboao: { kingdom: 'judah', ref: '1ki.14.21' },
  josafa: { kingdom: 'judah', ref: '1ki.22.41' },
  atalia: { kingdom: 'judah', ref: '2ki.11.3' },
  'joas-rei-de-juda': { kingdom: 'judah', ref: '2ki.12.1' },
  uzias: { kingdom: 'judah', ref: '2ch.26.3' },
  acaz: { kingdom: 'judah', ref: '2ki.16.1-2' },
  ezequias: { kingdom: 'judah', ref: '2ki.18.1-2' },
  'manasses-rei': { kingdom: 'judah', ref: '2ki.21.1' },
  josias: { kingdom: 'judah', ref: '2ki.22.1' },
  zedequias: { kingdom: 'judah', ref: '2ki.24.18' },
  jeroboao: { kingdom: 'israel', ref: '1ki.12.20' },
  onri: { kingdom: 'israel', ref: '1ki.16.23' },
  acabe: { kingdom: 'israel', ref: '1ki.16.29' },
  jeu: { kingdom: 'israel', ref: '2ki.10.36' },
  'jeroboao-ii': { kingdom: 'israel', ref: '2ki.14.23' },
}
