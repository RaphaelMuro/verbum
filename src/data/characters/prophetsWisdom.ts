import type { Character } from '@/types/content'

export const prophetsWisdomCharacters: Character[] = [
  {
    id: 'jo', name: 'Jó', gender: 'male', testament: ['old', 'new'], roles: [], fame: 'well-known',
    summary: 'Homem íntegro da terra de Uz, provado com grandes perdas e restaurado por Deus.',
    introducedIn: 'job.1.1', books: ['job', 'ezk', 'jas'],
    origin: { text: 'Terra de Uz', ref: 'job.1.1' },
    events: [{ text: '"O Senhor o deu, e o Senhor o tomou"', ref: 'job.1.21' }, { text: 'Restaurado em dobro', ref: 'job.42.10' }],
    curiosities: [
      { text: 'Suas filhas após a restauração chamavam-se Jemima, Quézia e Quéren-Hapuque.', ref: 'job.42.14' },
      { text: 'Viveu cento e quarenta anos depois da restauração.', ref: 'job.42.16' },
    ],
  },
  {
    id: 'elifaz', name: 'Elifaz, o temanita', gender: 'male', testament: ['old'], roles: ['foreigner'], fame: 'lesser-known',
    summary: 'Um dos três amigos que vieram consolar Jó.',
    introducedIn: 'job.2.11', books: ['job'],
  },
  {
    id: 'bildade', name: 'Bildade, o suíta', gender: 'male', testament: ['old'], roles: ['foreigner'], fame: 'lesser-known',
    summary: 'Um dos três amigos que vieram consolar Jó.',
    introducedIn: 'job.2.11', books: ['job'],
  },
  {
    id: 'zofar', name: 'Zofar, o naamatita', gender: 'male', testament: ['old'], roles: ['foreigner'], fame: 'lesser-known',
    summary: 'Um dos três amigos que vieram consolar Jó.',
    introducedIn: 'job.2.11', books: ['job'],
  },
  {
    id: 'eliu', name: 'Eliú', gender: 'male', testament: ['old'], roles: ['youth'], fame: 'lesser-known',
    summary: 'Filho de Baraquel, o buzita; jovem que falou depois dos três amigos de Jó.',
    introducedIn: 'job.32.2', books: ['job'],
  },
  {
    id: 'asafe', name: 'Asafe', gender: 'male', testament: ['old'], roles: ['leader'], fame: 'lesser-known',
    summary: 'Levita nomeado por Davi como chefe dos cantores; seu nome aparece no título de vários salmos.',
    period: 'reino-unido', introducedIn: '1ch.6.39', books: ['1ch', '2ch', 'neh', 'psa'],
    occupations: [{ label: 'Chefe dos cantores', kind: 'religious', ref: '1ch.16.5' }],
  },
  {
    id: 'isaias', name: 'Isaías', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'well-known',
    summary: 'Filho de Amoz, profeta em Judá nos dias de Uzias, Jotão, Acaz e Ezequias.',
    period: 'reino-dividido', introducedIn: '2ki.19.2', books: ['2ki', '2ch', 'isa', 'mat', 'mrk', 'luk', 'jhn', 'act', 'rom'],
    events: [{ text: 'Visão do Senhor no ano da morte do rei Uzias', ref: 'isa.6.1' }, { text: '"Eis-me aqui, envia-me a mim"', ref: 'isa.6.8' }],
    curiosities: [{ text: 'Andou despido e descalço por três anos como sinal.', ref: 'isa.20.3' }],
  },
  {
    id: 'jeremias', name: 'Jeremias', gender: 'male', testament: ['old', 'new'], roles: ['prophet', 'priest'], fame: 'well-known',
    summary: 'Filho de Hilquias, dos sacerdotes de Anatote, profeta dos últimos dias de Judá.',
    period: 'reino-dividido', introducedIn: 'jer.1.1', books: ['2ch', 'ezr', 'jer', 'dan', 'mat'],
    origin: { text: 'Anatote, na terra de Benjamim', ref: 'jer.1.1' },
    events: [
      { text: 'Disse ao Senhor que era apenas um jovem', ref: 'jer.1.6' }, { text: 'Visitou a casa do oleiro', ref: 'jer.18.2-4' },
      { text: 'Lançado numa cisterna de lama', ref: 'jer.38.6' },
    ],
    curiosities: [{ text: 'Recebeu ordem de não se casar.', ref: 'jer.16.2' }],
  },
  {
    id: 'ezequiel', name: 'Ezequiel', gender: 'male', testament: ['old'], roles: ['prophet', 'priest'], fame: 'well-known',
    summary: 'Sacerdote, filho de Buzi, que profetizou entre os exilados junto ao rio Quebar.',
    period: 'exilio', introducedIn: 'ezk.1.3', books: ['ezk'],
    occupations: [{ label: 'Sacerdote', kind: 'religious', ref: 'ezk.1.3' }, { label: 'Atalaia da casa de Israel', kind: 'religious', ref: 'ezk.3.17' }],
    events: [{ text: 'Visão do vale de ossos secos', ref: 'ezk.37.1-10' }],
  },
  {
    id: 'oseias', name: 'Oseias', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Filho de Beeri, profeta cujo casamento com Gômer ilustrou a infidelidade de Israel.',
    period: 'reino-dividido', introducedIn: 'hos.1.1', books: ['hos', 'rom'],
  },
  {
    id: 'gomer', name: 'Gômer', gender: 'female', testament: ['old'], roles: [], fame: 'lesser-known',
    summary: 'Filha de Diblaim e esposa do profeta Oseias.',
    period: 'reino-dividido', introducedIn: 'hos.1.3', books: ['hos'],
  },
  {
    id: 'joel', name: 'Joel', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Filho de Petuel, profeta do Dia do Senhor, citado por Pedro no Pentecostes.',
    introducedIn: 'jol.1.1', books: ['jol', 'act'],
  },
  {
    id: 'amos', name: 'Amós', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Pastor de Tecoa enviado a profetizar contra o reino do norte.',
    period: 'reino-dividido', introducedIn: 'amo.1.1', books: ['amo', 'act'],
    origin: { text: 'Tecoa', ref: 'amo.1.1' },
    occupations: [
      { label: 'Boieiro', kind: 'profession', ref: 'amo.7.14' },
      { label: 'Cultivador de sicômoros', kind: 'profession', ref: 'amo.7.14' },
    ],
    curiosities: [{ text: 'Profetizou dois anos antes do terremoto.', ref: 'amo.1.1' }],
  },
  {
    id: 'amazias-sacerdote', name: 'Amazias, sacerdote de Betel', gender: 'male', testament: ['old'], roles: ['priest'], fame: 'lesser-known',
    summary: 'Sacerdote de Betel que mandou Amós voltar para Judá.',
    period: 'reino-dividido', introducedIn: 'amo.7.10', books: ['amo'],
  },
  {
    id: 'obadias-profeta', name: 'Obadias (profeta)', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta que escreveu o livro mais curto do Antigo Testamento, contra Edom.',
    introducedIn: 'oba.1.1', books: ['oba'],
  },
  {
    id: 'jonas', name: 'Jonas', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'well-known',
    summary: 'Filho de Amitai, de Gate-Hefer; fugiu de sua missão em Nínive e foi engolido por um grande peixe.',
    period: 'reino-dividido', introducedIn: '2ki.14.25', books: ['2ki', 'jon', 'mat', 'luk'],
    origin: { text: 'Gate-Hefer', ref: '2ki.14.25' },
    events: [
      { text: 'Embarcou para Társis', ref: 'jon.1.3' }, { text: 'Três dias e três noites no ventre do peixe', ref: 'jon.1.17' },
      { text: 'Pregou em Nínive', ref: 'jon.3.4' }, { text: 'Irritou-se com a planta que secou', ref: 'jon.4.7-9' },
    ],
  },
  {
    id: 'miqueias', name: 'Miqueias', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta de Moresete nos dias de Jotão, Acaz e Ezequias, que anunciou um governante vindo de Belém.',
    period: 'reino-dividido', introducedIn: 'mic.1.1', books: ['jer', 'mic', 'mat'],
  },
  {
    id: 'naum', name: 'Naum', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta elcosita que anunciou a queda de Nínive.',
    introducedIn: 'nam.1.1', books: ['nam'],
  },
  {
    id: 'habacuque', name: 'Habacuque', gender: 'male', testament: ['old', 'new'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta que questionou Deus sobre a injustiça e recebeu a resposta de que o justo viverá pela fé.',
    introducedIn: 'hab.1.1', books: ['hab', 'rom', 'gal', 'heb'],
  },
  {
    id: 'sofonias', name: 'Sofonias', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Filho de Cusi, descendente de Ezequias, profeta nos dias de Josias.',
    period: 'reino-dividido', introducedIn: 'zep.1.1', books: ['zep'],
  },
  {
    id: 'ageu', name: 'Ageu', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta do pós-exílio que exortou o povo a reconstruir o Templo.',
    period: 'retorno', introducedIn: 'ezr.5.1', books: ['ezr', 'hag'],
  },
  {
    id: 'zacarias-profeta', name: 'Zacarias (profeta)', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Filho de Berequias, profeta do pós-exílio com visões de restauração.',
    period: 'retorno', introducedIn: 'ezr.5.1', books: ['ezr', 'zec'],
  },
  {
    id: 'malaquias', name: 'Malaquias', gender: 'male', testament: ['old'], roles: ['prophet'], fame: 'lesser-known',
    summary: 'Profeta do último livro do Antigo Testamento na ordem protestante.',
    period: 'retorno', introducedIn: 'mal.1.1', books: ['mal'],
  },
  {
    id: 'jabez', name: 'Jabez', gender: 'male', testament: ['old'], roles: [], fame: 'lesser-known',
    summary: 'Homem mais ilustre que seus irmãos, conhecido por sua oração em 1 Crônicas.',
    introducedIn: '1ch.4.9', books: ['1ch'],
    nameMeaning: { text: 'Sua mãe lhe deu esse nome dizendo: porque com dores o dei à luz.', ref: '1ch.4.9', kind: 'biblical' },
  },
  {
    id: 'josafa', name: 'Josafá', gender: 'male', testament: ['old', 'new'], roles: ['king'], fame: 'lesser-known',
    summary: 'Filho de Asa, rei de Judá que buscou ao Senhor e se aliou a Acabe.',
    period: 'reino-dividido', introducedIn: '1ki.15.24', books: ['1ki', '2ki', '2ch', 'mat'],
    events: [{ text: 'Batalha vencida com cantores à frente do exército', ref: '2ch.20.21-22' }],
  },
]
