import type { Period } from '@/types/content'

export const periods: Period[] = [
  { id: 'criacao', order: 1, name: 'Criação', summary: 'A criação dos céus, da terra e da humanidade, e a queda no Éden.', dating: 'Sem data estabelecida', datingNote: 'O texto bíblico não fornece uma data. Há leituras diversas sobre a cronologia de Gênesis 1–11.' },
  { id: 'antediluviano', order: 2, name: 'Antediluviano', summary: 'De Caim e Abel até o dilúvio e a dispersão em Babel.', dating: 'Sem data estabelecida', datingNote: 'As idades das genealogias são interpretadas de maneiras diferentes; não há consenso cronológico.' },
  { id: 'patriarcas', order: 3, name: 'Patriarcas', summary: 'Abraão, Isaque, Jacó e José.', dating: 'Estimativa: c. 2000–1700 a.C.', datingNote: 'Datas aproximadas e discutidas entre estudiosos.' },
  { id: 'egito', order: 4, name: 'Escravidão no Egito', summary: 'Israel se multiplica e é oprimido no Egito.', dating: 'Estimativa: séculos antes do Êxodo', datingNote: 'Êxodo 12:40 menciona 430 anos; a forma de contar esse período é discutida.' },
  { id: 'exodo', order: 5, name: 'Êxodo e deserto', summary: 'Libertação do Egito, aliança no Sinai e quarenta anos no deserto.', dating: 'Estimativa: c. 1446 a.C. ou c. 1260 a.C.', datingNote: 'Há duas propostas principais de datação do Êxodo, a "antiga" e a "tardia".' },
  { id: 'conquista', order: 6, name: 'Conquista de Canaã', summary: 'Josué conduz Israel na entrada e distribuição da terra.', dating: 'Depende da datação do Êxodo', datingNote: 'Segue a proposta adotada para o Êxodo.' },
  { id: 'juizes', order: 7, name: 'Período dos Juízes', summary: 'Ciclos de infidelidade e livramento até Samuel.', dating: 'Estimativa: c. 1350–1050 a.C.', datingNote: 'Alguns juízes podem ter atuado simultaneamente em regiões diferentes.' },
  { id: 'reino-unido', order: 8, name: 'Reino Unido', summary: 'Reinados de Saul, Davi e Salomão.', dating: 'Estimativa: c. 1050–930 a.C.', datingNote: 'Datas aproximadas baseadas na cronologia dos reis.' },
  { id: 'reino-dividido', order: 9, name: 'Reino Dividido', summary: 'Israel ao norte e Judá ao sul, até a queda de Samaria e de Jerusalém.', dating: 'Estimativa: c. 930–586 a.C.', datingNote: 'A queda de Samaria (c. 722 a.C.) e de Jerusalém (c. 586 a.C.) são datas amplamente aceitas.' },
  { id: 'exilio', order: 10, name: 'Exílio', summary: 'Judá levado à Babilônia.', dating: 'Estimativa: c. 586–538 a.C.', datingNote: 'A deportação ocorreu em etapas (c. 605, 597 e 586 a.C.).' },
  { id: 'retorno', order: 11, name: 'Retorno do Exílio', summary: 'Decreto de Ciro, reconstrução do Templo e dos muros.', dating: 'Estimativa: c. 538–430 a.C.', datingNote: 'Datas aproximadas a partir de registros persas.' },
  { id: 'intertestamentario', order: 12, name: 'Período Intertestamentário', summary: 'Entre Malaquias e o Novo Testamento.', dating: 'Estimativa: c. 430–5 a.C.', datingNote: 'Período conhecido sobretudo por fontes históricas externas à Bíblia protestante.' },
  { id: 'ministerio-de-jesus', order: 13, name: 'Ministério de Jesus', summary: 'Nascimento, ministério, morte e ressurreição de Jesus.', dating: 'Estimativa: c. 6–4 a.C. a c. 30–33 d.C.', datingNote: 'O ano exato do nascimento e da crucificação é discutido.' },
  { id: 'igreja-primitiva', order: 14, name: 'Igreja Primitiva', summary: 'Pentecostes, expansão do Evangelho e viagens de Paulo.', dating: 'Estimativa: c. 30–100 d.C.', datingNote: 'Datas das cartas e viagens são aproximadas.' },
]
