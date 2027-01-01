import { lazy, Suspense, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { trackPage } from './utils/monitoring'
import { AnimatePresence, motion } from 'framer-motion'
import { Sidebar } from './components/Sidebar'
import { PageHeader } from './components/PageHeader'
import { PageScroll } from './components/PageScroll'
import { HomePage } from './pages/HomePage'
import { setLanguage as loadLanguage } from './i18n'
import { useThemeStore } from './store/themeStore'
import { useUserStore } from './store/useUserStore'
import { AuthGate } from './components/AuthGate'
import { WelcomeTour } from './components/WelcomeTour'
import { BottomNav } from './components/BottomNav'
import { ProfileRealtimeSync } from './components/ProfileRealtimeSync'
import { BootScreen } from './components/BootScreen'
import { ErrorBoundary } from './components/ErrorBoundary'
import { getAccess } from './utils/premium'
import { loadChunk } from './utils/loadChunk'

// Sahifalar alohida JS bo'laklariga ajratiladi: konspekt va o'quv dasturi ma'lumotlari (bir necha MB) faqat
// o'sha sahifa ochilganda yuklanadi. Service worker barcha bo'laklarni oldindan keshlagani uchun offline ham ishlaydi.
const lazyPage = (load, name) => lazy(() => loadChunk(load).then((module) => ({ default: module[name] })))
const SubjectsPage = lazyPage(() => import('./pages/SubjectsPage'), 'SubjectsPage')
const FlashcardsPage = lazyPage(() => import('./pages/FlashcardsPage'), 'FlashcardsPage')
const TestDetailPage = lazyPage(() => import('./pages/TestDetailPage'), 'TestDetailPage')
const TutorPage = lazyPage(() => import('./pages/TutorPage'), 'TutorPage')
const ProfilePage = lazyPage(() => import('./pages/ProfilePage'), 'ProfilePage')
const AdminPage = lazyPage(() => import('./pages/AdminPage'), 'AdminPage')
const FeedbackPage = lazyPage(() => import('./pages/FeedbackPage'), 'FeedbackPage')
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'), 'NotFoundPage')
const ResultsPage = lazyPage(() => import('./pages/ResultsPage'), 'ResultsPage')
const LeaderboardPage = lazyPage(() => import('./pages/LeaderboardPage'), 'LeaderboardPage')
const LessonPage = lazyPage(() => import('./pages/LessonPage'), 'LessonPage')
const MockTestPage = lazyPage(() => import('./pages/MockTestPage'), 'MockTestPage')
const HistoryGradesPage = lazyPage(() => import('./pages/HistoryGradesPage'), 'HistoryGradesPage')
const HistoryGradePage = lazyPage(() => import('./pages/HistoryGradePage'), 'HistoryGradePage')
const PhysicsGradesPage = lazyPage(() => import('./pages/PhysicsPage'), 'PhysicsGradesPage')
const PhysicsGradePage = lazyPage(() => import('./pages/PhysicsPage'), 'PhysicsGradePage')
const BiologyGradesPage = lazyPage(() => import('./pages/PhysicsPage'), 'BiologyGradesPage')
const BiologyGradePage = lazyPage(() => import('./pages/PhysicsPage'), 'BiologyGradePage')
const MathGradesPage = lazyPage(() => import('./pages/MathGradesPage'), 'MathGradesPage')
const MathTrackPage = lazyPage(() => import('./pages/MathGradesPage'), 'MathTrackPage')
const LanguageLiteratureGradePage = lazyPage(() => import('./pages/LanguageLiteraturePage'), 'LanguageLiteratureGradePage')
const LanguageLiteratureGradesPage = lazyPage(() => import('./pages/LanguageLiteraturePage'), 'LanguageLiteratureGradesPage')
const MilestoneController = lazyPage(() => import('./components/MilestoneController'), 'MilestoneController')
const MistakesPage = lazyPage(() => import('./pages/MistakesPage'), 'MistakesPage')
const WeakTopicsDrillPage = lazyPage(() => import('./pages/WeakTopicsDrillPage'), 'WeakTopicsDrillPage')
const SubscriptionPage = lazyPage(() => import('./pages/SubscriptionPage'), 'SubscriptionPage')
const ChemistryLabPage = lazyPage(() => import('./pages/ChemistryLabPage'), 'ChemistryLabPage')
const ChemistryLabListPage = lazyPage(() => import('./pages/ChemistryLabListPage'), 'ChemistryLabListPage')
const PhysicsLabListPage = lazyPage(() => import('./pages/PhysicsLabListPage'), 'PhysicsLabListPage')
const PhysicsLabPage = lazyPage(() => import('./pages/PhysicsLabPage'), 'PhysicsLabPage')
const ChemistryGradesPage = lazyPage(() => import('./pages/PhysicsPage'), 'ChemistryGradesPage')
const ChemistryGradePage = lazyPage(() => import('./pages/PhysicsPage'), 'ChemistryGradePage')
const LawGradesPage = lazyPage(() => import('./pages/PhysicsPage'), 'LawGradesPage')
const LawGradePage = lazyPage(() => import('./pages/PhysicsPage'), 'LawGradePage')
const EnglishPage = lazyPage(() => import('./pages/EnglishPage'), 'EnglishPage')
const EnglishUnitPage = lazyPage(() => import('./pages/EnglishPage'), 'EnglishUnitPage')
const BiologyLabListPage = lazyPage(() => import('./pages/BiologyLabListPage'), 'BiologyLabListPage')
const BiologyLabPage = lazyPage(() => import('./pages/BiologyLabPage'), 'BiologyLabPage')

const ProSubjectsPage = lazyPage(() => import('./pages/ProPage'), 'ProSubjectsPage')
const ProLawPage = lazyPage(() => import('./pages/ProPage'), 'ProLawPage')
const ProSubjectPage = lazyPage(() => import('./pages/ProPage'), 'ProSubjectPage')
const ProCoursePage = lazyPage(() => import('./pages/ProPage'), 'ProCoursePage')
const ProPracticePage = lazyPage(() => import('./pages/ProPracticePage'), 'ProPracticePage')

const AwardCelebration = lazyPage(() => import('./components/nishon/AwardCelebration'), 'AwardCelebration')

const SESSION_HINT = 'ca:had-session'

function PageFallback() {
  const { t } = useTranslation()
  return <div className="grid min-h-[40vh] place-items-center text-sm font-semibold text-slate-500">{t('ui.loading')}</div>
}

// Sinov yoki obuna muddati tugagan o'quvchiga faqat profil, natijalar, obuna (to'lov), adminga yozish va Pro darsliklarning
// 1-mavzulari va ingliz tilining A1 darajasi (qolganini server yopadi) ochiq qoladi; qolgan har qanday bo'limda tariflar va to'lov chiqadi.
const OPEN_WITHOUT_ACCESS = ['/pro', '/subjects/ingliz-tili', '/profile', '/results', '/subscription', '/feedback', '/analytics']

function AccessGuard({ location, children }) {
  const profile = useUserStore((state) => state.profile)
  const access = getAccess(profile)
  if (!access.active && !OPEN_WITHOUT_ACCESS.some((path) => location.pathname.startsWith(path))) return <SubscriptionPage locked/>
  return children
}

// Bosqich testlari faqat fan sahifalarida kerak; boshqa sahifalarda katta o'quv dasturi JSON'lari yuklanmaydi.
function SubjectMilestones() {
  const { pathname } = useLocation()
  return pathname.startsWith('/subjects/') ? <MilestoneController /> : null
}

// Ona tili va adabiyot avval alohida fan edi: eski havolalar birlashgan bo'limning o'sha sinfiga olib boradi.
function OldGradeRedirect({ section }) {
  const { gradeId } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/subjects/ona-tili-adabiyot/grade/${gradeId}/${section}${search}`} replace/>
}

// Har bir sahifa ochilishi analitikaga (yo'l faqat, query/hashsiz).
function PageViews() {
  const { pathname } = useLocation()
  useEffect(() => { trackPage(pathname) }, [pathname])
  return null
}

// Sahifa almashishi: eskisi so'nadi (80 ms), yangisi chiqadi (120 ms). Kalit faqat yo'l: ?dars=1 kabi o'zgarish sahifani qayta yuklamaydi.
// So'nayotgan sahifa o'zining eski manzilini ko'rib turishi uchun `location` ochiq beriladi. `still` — test to'liq ekranda.
function Pages({ isAdmin, still }) {
  const location = useLocation()
  const navigation = useNavigationType()
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, transition: { duration: still ? 0 : 0.08 } }}
        transition={{ duration: still ? 0 : 0.12, ease: 'easeOut' }}
      >
        <PageScroll location={location} navigation={navigation} />
        <ErrorBoundary><Suspense fallback={<PageFallback />}>{isAdmin ? <Routes location={location}>
          {/* Admin o'quvchi bo'limlarini ko'rmaydi: qolgan har qanday manzil panelga qaytaradi. */}
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes> : <AccessGuard location={location}><Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/subjects" element={<SubjectsPage />} />
          <Route path="/fanlar" element={<SubjectsPage />} />
          <Route path="/subjects/tarix" element={<HistoryGradesPage />} />
          <Route path="/subjects/tarix/grade/:gradeId" element={<HistoryGradePage />} />
          <Route path="/subjects/tarix/grade/:gradeId/:track" element={<HistoryGradePage />} />
          <Route path="/subjects/fizika" element={<PhysicsGradesPage />} />
          <Route path="/subjects/fizika/grade/:gradeId" element={<PhysicsGradePage />} />
          <Route path="/subjects/biologiya" element={<BiologyGradesPage />} />
          <Route path="/subjects/biologiya/grade/:gradeId" element={<BiologyGradePage />} />
          <Route path="/subjects/fizika/laboratoriya" element={<PhysicsLabListPage />} />
          <Route path="/subjects/fizika/laboratoriya/:topicId" element={<PhysicsLabPage />} />
          <Route path="/subjects/biologiya/laboratoriya" element={<BiologyLabListPage />} />
          <Route path="/subjects/biologiya/laboratoriya/:topicId" element={<BiologyLabPage />} />
          <Route path="/subjects/ona-tili-adabiyot" element={<LanguageLiteratureGradesPage />} />
          <Route path="/subjects/ona-tili-adabiyot/grade/:gradeId" element={<LanguageLiteratureGradePage />} />
          <Route path="/subjects/ona-tili-adabiyot/grade/:gradeId/:section" element={<LanguageLiteratureGradePage />} />
          <Route path="/subjects/ona-tili" element={<Navigate to="/subjects/ona-tili-adabiyot" replace />} />
          <Route path="/subjects/ona-tili/grade/:gradeId" element={<OldGradeRedirect section="ona-tili" />} />
          <Route path="/subjects/adabiyot" element={<Navigate to="/subjects/ona-tili-adabiyot" replace />} />
          <Route path="/subjects/adabiyot/grade/:gradeId" element={<OldGradeRedirect section="adabiyot" />} />
          <Route path="/subjects/matematika/grades" element={<MathGradesPage />} />
          <Route path="/subjects/matematika/grade/:gradeId" element={<MathTrackPage />} />
          <Route path="/subjects/matematika/grade/:gradeId/:track" element={<MathTrackPage />} />
          <Route path="/subjects/huquq" element={<LawGradesPage />} />
          <Route path="/subjects/huquq/grade/:gradeId" element={<LawGradePage />} />
          <Route path="/subjects/ingliz-tili" element={<EnglishPage />} />
          <Route path="/subjects/ingliz-tili/:level/:unit" element={<EnglishUnitPage />} />
          <Route path="/subjects/kimyo" element={<ChemistryGradesPage />} />
          <Route path="/subjects/kimyo/grade/:gradeId" element={<ChemistryGradePage />} />
          <Route path="/subjects/kimyo/laboratoriya" element={<ChemistryLabListPage />} />
          <Route path="/subjects/kimyo/laboratoriya/:expId" element={<ChemistryLabPage />} />
          <Route path="/lab" element={<Navigate to="/subjects/kimyo/laboratoriya" replace />} />
          <Route path="/subjects/:subjectId" element={<LessonPage />} />
          <Route path="/subjects/:subjectId/mock" element={<MockTestPage />} />
          <Route path="/pro" element={<ProSubjectsPage />} />
          <Route path="/pro/huquq" element={<ProLawPage />} />
          <Route path="/pro/huquq/:direction" element={<ProLawPage />} />
          <Route path="/pro/:fan" element={<ProSubjectPage />} />
          <Route path="/pro/:fan/mashq" element={<ProPracticePage />} />
          <Route path="/pro/:fan/mashq/:topicId" element={<ProPracticePage />} />
          <Route path="/pro/:fan/:kind" element={<ProCoursePage />} />
          <Route path="/flashcards" element={<FlashcardsPage />} />
          <Route path="/tests" element={<MockTestPage />} />
          <Route path="/tests/mock" element={<MockTestPage />} />
          <Route path="/tests/:id" element={<TestDetailPage />} />
          <Route path="/knowledge" element={<Navigate to="/results" replace />} />
          <Route path="/tutor" element={<TutorPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/subscription" element={<SubscriptionPage />} />
          <Route path="/admin" element={<Navigate to="/" replace />} />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/mistakes" element={<MistakesPage />} />
          <Route path="/mistakes/drill" element={<WeakTopicsDrillPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
          <Route path="/login" element={<HomePage />} />
          <Route path="/analytics" element={<ProfilePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes></AccessGuard>}</Suspense></ErrorBoundary>
      </motion.div>
    </AnimatePresence>
  )
}

function App() {
  const { darkMode, language } = useThemeStore()
  const [examFullscreen, setExamFullscreen] = useState(Boolean(document.fullscreenElement))
  const isAuthenticated = useUserStore((state) => state.isAuthenticated)
  const userRole = useUserStore((state) => state.profile.role)
  const authStatus = useUserStore((state) => state.authStatus)
  const authError = useUserStore((state) => state.authError)
  const setAuthenticatedUser = useUserStore((state) => state.setAuthenticatedUser)
  const setUnauthenticated = useUserStore((state) => state.setUnauthenticated)
  const [pendingAccount, setPendingAccount] = useState(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    // Brauzer (ayniqsa planshetlarda) sahifani o'z xohishicha qoraytirmasligi uchun tanlangan rejimni aniq bildiramiz.
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', darkMode ? 'only dark' : 'only light')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', darkMode ? '#020617' : '#F8FAFC')
  }, [darkMode])
  useEffect(() => { loadLanguage(language); document.documentElement.lang = language }, [language])
  useEffect(() => {
    if (authStatus !== 'ready') return
    if (isAuthenticated) localStorage.setItem(SESSION_HINT, '1')
    // Server vaqtincha javob bermasa, sessiya tugagan hisoblanmaydi.
    else if (authError !== 'errUnavailable') localStorage.removeItem(SESSION_HINT)
  }, [authError, authStatus, isAuthenticated])
  useEffect(() => { const syncFullscreen = () => setExamFullscreen(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', syncFullscreen); return () => document.removeEventListener('fullscreenchange', syncFullscreen) }, [])
  useEffect(() => {
    let active = true
    fetch('/api/auth/me', { credentials: 'same-origin', headers: { Accept: 'application/json' }, cache: 'no-store' })
      .then(async (response) => {
        if (!active || useUserStore.getState().authStatus !== 'checking') return
        if (response.status === 401) {
          setUnauthenticated()
          return
        }
        if (!response.ok) throw new Error('auth_service_unavailable')
        const { user } = await response.json()
        if (!active) return
        // Onboarding savollariga javob bermagan o'quvchi ilovaga kirmaydi, avval savollarni tugatadi.
        if (user.onboarded === false && user.role !== 'admin') {
          setPendingAccount(user)
          setUnauthenticated()
          return
        }
        setAuthenticatedUser(user)
      })
      .catch(() => {
        if (active && useUserStore.getState().authStatus === 'checking') setUnauthenticated('errUnavailable')
      })
    return () => { active = false }
  }, [setAuthenticatedUser, setUnauthenticated])

  if (!isAuthenticated) {
    // Avval kirmagan mehmon landing'ni darhol ko'radi, sessiya fonda tekshiriladi.
    // has-session belgisini theme-init.js qo'yadi (avval kirgan yoki Telegram ichida ochilgan).
    if (authStatus === 'checking' && document.documentElement.classList.contains('has-session')) return <BootScreen />
    return <AuthGate key={pendingAccount?.id || 'guest'} initialAccount={pendingAccount} />
  }

  return (
    <BrowserRouter>
      <PageViews />
      <div data-snow-root className="winter-bg relative min-h-screen bg-[#F8FAFC] text-slate-950 transition-colors dark:bg-slate-950 dark:text-slate-100">
        <div className={`mx-auto flex min-h-screen max-w-[1600px] ${examFullscreen ? 'p-0' : 'p-3 sm:p-5 lg:gap-6 lg:p-8'}`}>
          {!examFullscreen && <Sidebar />}

          {/* Pastki menyu ostida kontent qolib ketmasligi uchun mobil ekranda pastdan joy qoldiriladi. */}
          <main className={`min-w-0 flex-1 ${examFullscreen ? '' : 'pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0'}`}>
            {!examFullscreen && <PageHeader />}

            <Pages isAdmin={userRole === 'admin'} still={examFullscreen} />
            <ProfileRealtimeSync />
            {userRole !== 'admin' && <ErrorBoundary fallback={null}><Suspense fallback={null}><AwardCelebration /></Suspense></ErrorBoundary>}
            <ErrorBoundary fallback={null}><Suspense fallback={null}><SubjectMilestones /></Suspense></ErrorBoundary>
            <WelcomeTour />
          </main>
          {!examFullscreen && <BottomNav />}
        </div>
      </div>
    </BrowserRouter>
  )
}

export default App
