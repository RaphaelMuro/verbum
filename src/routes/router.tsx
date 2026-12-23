import { lazy, type ComponentType } from 'react'
import { createBrowserRouter, Navigate } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'

const page = <T extends Record<string, unknown>>(loader: () => Promise<T>, name: keyof T) =>
  lazy(async () => ({ default: (await loader())[name] as ComponentType }))

const DashboardPage = page(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage')
const StudyHubPage = page(() => import('@/features/study/StudyHubPage'), 'StudyHubPage')
const SessionPage = page(() => import('@/features/study/SessionPage'), 'SessionPage')
const QuizPage = page(() => import('@/features/quiz/QuizPage'), 'QuizPage')
const ExamPage = page(() => import('@/features/quiz/ExamPage'), 'ExamPage')
const ExplorePage = page(() => import('@/features/explore/ExplorePage'), 'ExplorePage')
const BooksPage = page(() => import('@/features/library/BooksPage'), 'BooksPage')
const BookPage = page(() => import('@/features/library/BookPage'), 'BookPage')
const CharactersPage = page(() => import('@/features/encyclopedia/CharactersPage'), 'CharactersPage')
const CharacterPage = page(() => import('@/features/encyclopedia/CharacterPage'), 'CharacterPage')
const PlacesPage = page(() => import('@/features/encyclopedia/PlacesPage'), 'PlacesPage')
const PlacePage = page(() => import('@/features/encyclopedia/PlacePage'), 'PlacePage')
const ThemesPage = page(() => import('@/features/encyclopedia/ThemesPage'), 'ThemesPage')
const ThemePage = page(() => import('@/features/encyclopedia/ThemePage'), 'ThemePage')
const ProfessionsPage = page(() => import('@/features/encyclopedia/ProfessionsPage'), 'ProfessionsPage')
const CuriositiesPage = page(() => import('@/features/encyclopedia/CuriositiesPage'), 'CuriositiesPage')
const VersesPage = page(() => import('@/features/encyclopedia/VersesPage'), 'VersesPage')
const EventsPage = page(() => import('@/features/encyclopedia/EventsPage'), 'EventsPage')
const EventPage = page(() => import('@/features/encyclopedia/EventPage'), 'EventPage')
const GenealogiesPage = page(() => import('@/features/genealogy/GenealogiesPage'), 'GenealogiesPage')
const GenealogyPage = page(() => import('@/features/genealogy/GenealogyPage'), 'GenealogyPage')
const TimelinePage = page(() => import('@/features/timeline/TimelinePage'), 'TimelinePage')
const GraphPage = page(() => import('@/features/graph/GraphPage'), 'GraphPage')
const ConnectionsPage = page(() => import('@/features/connections/ConnectionsPage'), 'ConnectionsPage')
const ConnectionPage = page(() => import('@/features/connections/ConnectionPage'), 'ConnectionPage')
const ReaderPage = page(() => import('@/features/reader/ReaderPage'), 'ReaderPage')
const ReaderRedirect = page(() => import('@/features/reader/ReaderPage'), 'ReaderRedirect')
const ComparePage = page(() => import('@/features/reader/ComparePage'), 'ComparePage')
const ProgressPage = page(() => import('@/features/statistics/ProgressPage'), 'ProgressPage')
const AchievementsPage = page(() => import('@/features/achievements/AchievementsPage'), 'AchievementsPage')
const MorePage = page(() => import('@/features/more/MorePage'), 'MorePage')
const DecksPage = page(() => import('@/features/decks/DecksPage'), 'DecksPage')
const DeckPage = page(() => import('@/features/decks/DeckPage'), 'DeckPage')
const CardsPage = page(() => import('@/features/cards/CardsPage'), 'CardsPage')
const CardPage = page(() => import('@/features/cards/CardPage'), 'CardPage')
const CardEditorPage = page(() => import('@/features/cards/CardEditorPage'), 'CardEditorPage')
const PlansPage = page(() => import('@/features/plans/PlansPage'), 'PlansPage')
const PlanPage = page(() => import('@/features/plans/PlanPage'), 'PlanPage')
const NewPlanPage = page(() => import('@/features/plans/NewPlanPage'), 'NewPlanPage')
const NotesPage = page(() => import('@/features/notes/NotesPage'), 'NotesPage')
const NoteEditorPage = page(() => import('@/features/notes/NoteEditorPage'), 'NoteEditorPage')
const JournalPage = page(() => import('@/features/notes/JournalPage'), 'JournalPage')
const FavoritesPage = page(() => import('@/features/favorites/FavoritesPage'), 'FavoritesPage')
const LessonsPage = page(() => import('@/features/lessons/LessonsPage'), 'LessonsPage')
const LessonEditorPage = page(() => import('@/features/lessons/LessonEditorPage'), 'LessonEditorPage')
const ReadBooksPage = page(() => import('@/features/reading/ReadBooksPage'), 'ReadBooksPage')
const SettingsPage = page(() => import('@/features/settings/SettingsPage'), 'SettingsPage')
const BackupPage = page(() => import('@/features/settings/BackupPage'), 'BackupPage')
const AboutPage = page(() => import('@/features/settings/AboutPage'), 'AboutPage')
const SearchPage = page(() => import('@/features/search/SearchPage'), 'SearchPage')
const NotFoundPage = page(() => import('@/features/more/NotFoundPage'), 'NotFoundPage')

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'estudar', element: <StudyHubPage /> },
      { path: 'estudar/sessao', element: <SessionPage />, handle: { immersive: true } },
      { path: 'estudar/quiz', element: <QuizPage /> },
      { path: 'estudar/simulado', element: <ExamPage /> },
      { path: 'explorar', element: <ExplorePage /> },
      { path: 'explorar/livros', element: <BooksPage />, handle: { wide: true } },
      { path: 'explorar/livros/:bookId', element: <BookPage /> },
      { path: 'explorar/personagens', element: <CharactersPage />, handle: { wide: true } },
      { path: 'explorar/personagens/:characterId', element: <CharacterPage /> },
      { path: 'explorar/lugares', element: <PlacesPage /> },
      { path: 'explorar/lugares/:placeId', element: <PlacePage /> },
      { path: 'explorar/temas', element: <ThemesPage /> },
      { path: 'explorar/temas/:themeId', element: <ThemePage /> },
      { path: 'explorar/profissoes', element: <ProfessionsPage /> },
      { path: 'explorar/curiosidades', element: <CuriositiesPage /> },
      { path: 'explorar/versiculos', element: <VersesPage /> },
      { path: 'explorar/acontecimentos', element: <EventsPage /> },
      { path: 'explorar/acontecimentos/:eventId', element: <EventPage /> },
      { path: 'explorar/genealogias', element: <GenealogiesPage /> },
      { path: 'explorar/genealogias/:genealogyId', element: <GenealogyPage />, handle: { wide: true } },
      { path: 'linha-do-tempo', element: <TimelinePage /> },
      { path: 'mapa', element: <GraphPage />, handle: { wide: true } },
      { path: 'conexoes', element: <ConnectionsPage /> },
      { path: 'conexoes/:connectionId', element: <ConnectionPage /> },
      { path: 'leitor', element: <ReaderRedirect /> },
      { path: 'leitor/:bookId/:chapter', element: <ReaderPage /> },
      { path: 'comparar', element: <ComparePage /> },
      { path: 'progresso', element: <ProgressPage />, handle: { wide: true } },
      { path: 'conquistas', element: <AchievementsPage /> },
      { path: 'mais', element: <MorePage /> },
      { path: 'baralhos', element: <DecksPage /> },
      { path: 'baralhos/:deckId', element: <DeckPage /> },
      { path: 'cartoes', element: <CardsPage /> },
      { path: 'cartoes/novo', element: <CardEditorPage /> },
      { path: 'cartoes/:cardId', element: <CardPage /> },
      { path: 'cartoes/:cardId/editar', element: <CardEditorPage /> },
      { path: 'planos', element: <PlansPage /> },
      { path: 'planos/novo', element: <NewPlanPage /> },
      { path: 'planos/:planId', element: <PlanPage /> },
      { path: 'anotacoes', element: <NotesPage /> },
      { path: 'anotacoes/:noteId', element: <NoteEditorPage /> },
      { path: 'diario', element: <JournalPage /> },
      { path: 'favoritos', element: <FavoritesPage /> },
      { path: 'aulas', element: <LessonsPage /> },
      { path: 'aulas/:lessonId', element: <LessonEditorPage /> },
      { path: 'configuracoes', element: <SettingsPage /> },
      { path: 'livros-lidos', element: <ReadBooksPage /> },
      { path: 'backup', element: <BackupPage /> },
      { path: 'sobre', element: <AboutPage /> },
      { path: 'busca', element: <SearchPage /> },
      { path: 'inicio', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL })
