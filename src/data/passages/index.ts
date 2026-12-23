import type { KeyVerse, KeyVerseText } from '@/types/content'
import keyVerseList from '@/data/passages/keyVerses.json'
import keyVerseTextList from '@/data/passages/keyVerseTexts.json'

export const keyVerses = keyVerseList as KeyVerse[]

const textByRef = new Map((keyVerseTextList as KeyVerseText[]).map((entry) => [entry.ref, entry.text]))

export const keyVerseText = (ref: string): string => textByRef.get(ref) ?? ''

export const translationLabel = 'Bíblia Livre'
