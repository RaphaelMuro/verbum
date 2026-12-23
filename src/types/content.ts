export type Testament = 'old' | 'new'

export type BookGroup =
  | 'pentateuch'
  | 'history'
  | 'poetry'
  | 'major-prophets'
  | 'minor-prophets'
  | 'gospels'
  | 'acts'
  | 'pauline'
  | 'general'
  | 'apocalyptic'

export type BookId =
  | 'gen' | 'exo' | 'lev' | 'num' | 'deu' | 'jos' | 'jdg' | 'rut' | '1sa' | '2sa' | '1ki' | '2ki' | '1ch' | '2ch'
  | 'ezr' | 'neh' | 'est' | 'job' | 'psa' | 'pro' | 'ecc' | 'sng' | 'isa' | 'jer' | 'lam' | 'ezk' | 'dan'
  | 'hos' | 'jol' | 'amo' | 'oba' | 'jon' | 'mic' | 'nam' | 'hab' | 'zep' | 'hag' | 'zec' | 'mal'
  | 'mat' | 'mrk' | 'luk' | 'jhn' | 'act' | 'rom' | '1co' | '2co' | 'gal' | 'eph' | 'php' | 'col'
  | '1th' | '2th' | '1ti' | '2ti' | 'tit' | 'phm' | 'heb' | 'jas' | '1pe' | '2pe' | '1jn' | '2jn' | '3jn' | 'jud' | 'rev'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced' | 'expert'

export type SourceKind = 'biblical' | 'historical' | 'tradition' | 'interpretation' | 'academic'

export type RefString = string

export interface ScriptureRef {
  book: BookId
  chapter?: number
  verse?: number
  chapterEnd?: number
  verseEnd?: number
}

export interface Sourced {
  text: string
  ref?: RefString
  kind?: SourceKind
}

export interface Book {
  id: BookId
  order: number
  name: string
  abbreviation: string
  testament: Testament
  group: BookGroup
  chapters: number
  theme: string
  summary: string
  authorship: Sourced
  authorshipNote?: string
  keyCharacters: string[]
  keyEvents: Sourced[]
  keyPassages: RefString[]
}

export type CharacterRole =
  | 'king'
  | 'queen'
  | 'prophet'
  | 'prophetess'
  | 'priest'
  | 'judge'
  | 'apostle'
  | 'disciple'
  | 'patriarch'
  | 'matriarch'
  | 'military'
  | 'servant'
  | 'ruler'
  | 'foreigner'
  | 'scribe'
  | 'youth'
  | 'leader'
  | 'artisan'
  | 'evangelist'

export type OccupationKind = 'profession' | 'office' | 'religious' | 'social'

export interface Occupation {
  label: string
  kind: OccupationKind
  ref: RefString
}

export interface Character {
  id: string
  name: string
  gender: 'male' | 'female'
  testament: Testament[]
  roles: CharacterRole[]
  fame: 'well-known' | 'lesser-known'
  summary: string
  period?: string
  tribe?: string
  origin?: Sourced
  alternateNames?: Sourced[]
  nameMeaning?: Sourced
  occupations?: Occupation[]
  traits?: string[]
  events?: Sourced[]
  curiosities?: Sourced[]
  introducedIn: RefString
  firstMention?: RefString
  lastMention?: RefString
  books: BookId[]
  renamed?: boolean
  unnamed?: boolean
}

export type FamilyRelationType = 'parent' | 'spouse' | 'sibling' | 'adoptive-parent' | 'ancestor' | 'in-law' | 'kin'

export type Certainty = 'explicit' | 'inferred' | 'disputed'

export interface FamilyRelation {
  from: string
  to: string
  type: FamilyRelationType
  ref: RefString
  certainty: Certainty
  note?: string
}

export type LinkKind =
  | 'mentor'
  | 'friend'
  | 'enemy'
  | 'servant-of'
  | 'anointed'
  | 'confronted'
  | 'companion'
  | 'successor'
  | 'contemporary'
  | 'killed'

export interface CharacterLink {
  from: string
  to: string
  kind: LinkKind
  ref: RefString
  label: string
}

export type PlaceKind = 'city' | 'region' | 'mountain' | 'river' | 'sea' | 'country' | 'island'

export interface Place {
  id: string
  name: string
  kind: PlaceKind
  testament: Testament[]
  summary: string
  facts: Sourced[]
}

export interface Period {
  id: string
  order: number
  name: string
  summary: string
  dating: string
  datingNote: string
}

export interface BiblicalEvent {
  id: string
  title: string
  period: string
  order: number
  summary: string
  context?: Sourced
  characters: string[]
  places: string[]
  refs: RefString[]
  dating?: string
}

export type ConnectionKind =
  | 'direct-quote'
  | 'explicit-reference'
  | 'prophecy-fulfillment'
  | 'typology'
  | 'thematic-parallel'
  | 'historical-context'

export interface TestamentConnection {
  id: string
  title: string
  oldRef: RefString
  newRef: RefString
  kind: ConnectionKind
  explicitness: 'stated' | 'interpretive'
  note: string
}

export interface Theme {
  id: string
  name: string
  description: string
  keywords: string[]
  refs: RefString[]
}

export interface KeyVerse {
  ref: RefString
  cloze: string
  theme: string
  speaker?: string
  audience?: string
  context?: string
  difficulty: Difficulty
}

export interface KeyVerseText {
  ref: RefString
  text: string
}

export type CategoryId =
  | 'books'
  | 'characters'
  | 'genealogies'
  | 'professions'
  | 'verses'
  | 'context'
  | 'curiosities'
  | 'chronology'
  | 'geography'
  | 'kings'
  | 'prophets'
  | 'miracles'
  | 'parables'
  | 'treasures'
  | 'connections'

export type AnswerPool =
  | 'book'
  | 'character'
  | 'place'
  | 'profession'
  | 'number'
  | 'reference'
  | 'testament'
  | 'book-group'
  | 'event'
  | 'period'
  | 'summary'
  | 'free'

export interface Flashcard {
  id: string
  front: string
  answer: string
  detail?: string
  ref: RefString
  category: CategoryId
  subcategory?: string
  difficulty: Difficulty
  tags: string[]
  source: SourceKind
  pool: AnswerPool
  books: BookId[]
  testament: Testament
  entity?: { type: 'character' | 'book' | 'place' | 'event' | 'theme'; id: string }
  custom?: boolean
  reversible?: boolean
}

export interface Curiosity {
  id: string
  front: string
  answer: string
  detail?: string
  ref: RefString
  category: CategoryId
  subcategory?: string
  difficulty: Difficulty
  tags: string[]
  pool: AnswerPool
  source?: SourceKind
  entity?: Flashcard['entity']
}
