import type { Character } from '@/types/content'
import { patriarchCharacters } from '@/data/characters/patriarchs'
import { exodusJudgesCharacters } from '@/data/characters/exodusJudges'
import { monarchyCharacters } from '@/data/characters/monarchy'
import { kingdomsExileCharacters } from '@/data/characters/kingdomsExile'
import { prophetsWisdomCharacters } from '@/data/characters/prophetsWisdom'
import { gospelCharacters } from '@/data/characters/gospels'
import { earlyChurchCharacters } from '@/data/characters/earlyChurch'

export const characters: Character[] = [
  ...patriarchCharacters,
  ...exodusJudgesCharacters,
  ...monarchyCharacters,
  ...kingdomsExileCharacters,
  ...prophetsWisdomCharacters,
  ...gospelCharacters,
  ...earlyChurchCharacters,
]

export const tribeReferences: Record<string, string> = {
  moises: 'exo.2.1',
  calebe: 'num.13.6',
  josue: 'num.13.8',
  bezalel: 'exo.31.2',
  aoliabe: 'exo.31.6',
  sansao: 'jdg.13.2',
  eude: 'jdg.3.15',
  quis: '1sa.9.1',
  saul: '1sa.9.21',
  aca: 'jos.7.1',
  jeroboao: '1ki.11.26',
  mardoqueu: 'est.2.5',
  daniel: 'dan.1.6',
  'ana-profetisa': 'luk.2.36',
  barnabe: 'act.4.36',
  paulo: 'php.3.5',
  jesus: 'heb.7.14',
  gideao: 'jdg.6.15',
  manoa: 'jdg.13.2',
}
