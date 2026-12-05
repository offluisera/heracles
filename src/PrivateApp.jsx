import { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { HeraclesProvider } from './context/HeraclesContext';
import TopCommandBar from './components/layout/TopCommandBar';
import ImpersonationBar from './components/layout/ImpersonationBar';
import SystemStatusBanner from './components/layout/SystemStatusBanner';
import TermsGate from './components/auth/TermsGate';
import ProtectedRoute from './components/auth/ProtectedRoute';
import GuestOnlyRoute from './components/auth/GuestOnlyRoute';
import { KpiStripSkeleton, TableRowsSkeleton } from './components/ui/Skeleton';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const StudentAppPage = lazy(() => import('./pages/StudentAppPage'));
const MasterAdminPage = lazy(() => import('./pages/MasterAdminPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const StudentDemoPage = lazy(() => import('./pages/StudentDemoPage'));
const StatusPage = lazy(() => import('./pages/StatusPage'));
const LegalPage = lazy(() => import('./pages/LegalPage'));
const AuthActionPage = lazy(() => import('./pages/AuthActionPage'));
const MotionLabPage = import.meta.env.DEV ? lazy(() => import('./pages/MotionLabPage')) : null;

// Módulos do Novo Painel da Academia V28 (Dashboard V28)
const GymLayout = lazy(() => import('./pages/gym/GymLayout'));
const GymOverviewPage = lazy(() => import('./pages/gym/OverviewPage'));
const GymStudentsPage = lazy(() => import('./pages/gym/StudentsPage'));
const GymPaymentsPage = lazy(() => import('./pages/gym/PaymentsPage'));
const GymCashflowPage = lazy(() => import('./pages/gym/CashflowPage'));
const GymPlansPage = lazy(() => import('./pages/gym/PlansPage'));
const GymReportsPage = lazy(() => import('./pages/gym/ReportsPage'));
const GymWorkoutsPage = lazy(() => import('./pages/gym/WorkoutsPage'));
const GymCheckinPage = lazy(() => import('./pages/gym/CheckinPage'));
const GymClassesPage = lazy(() => import('./pages/gym/ClassesPage'));
const GymCounterPage = lazy(() => import('./pages/gym/CounterPage'));
const GymCouponsPage = lazy(() => import('./pages/gym/CouponsPage'));
const GymAssessmentPage = lazy(() => import('./pages/gym/AssessmentReportPage'));

function RouteSkeletonFallback() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 pt-8 space-y-6">
      <KpiStripSkeleton />
      <TableRowsSkeleton rows={5} />
    </div>
  );
}

function AppContent() {
  const location = useLocation();
  // Painel da academia e App do Aluno têm moldura própria (frame neon + sidebar)
  const hideTopBar =
    location.pathname.startsWith('/gym') ||
    location.pathname.startsWith('/app') ||
    location.pathname.startsWith('/demo');

  return (
    <div className="min-h-screen bg-[#101010] text-white flex flex-col">
      {!location.pathname.startsWith('/status') && <SystemStatusBanner />}
      <ImpersonationBar />
      <TermsGate />
      {!hideTopBar && <TopCommandBar />}
      <div className="flex-1">
        <Suspense fallback={<RouteSkeletonFallback />}>
          <Routes>
            {/* Rota Pública */}
            <Route path="/" element={<LandingPage />} />

            {/* Página pública de status */}
            <Route path="/status" element={<StatusPage />} />
            {MotionLabPage && <Route path="/motion-lab" element={<MotionLabPage />} />}
            <Route path="/termos" element={<LegalPage kind="termos" />} />
            <Route path="/privacidade" element={<LegalPage kind="privacidade" />} />
            {/* links dos e-mails do Firebase (senha nova, confirmar e-mail) */}
            <Route path="/auth/acao" element={<AuthActionPage />} />

            {/* Demo pública do App do Aluno (roda no iframe do celular da landing) */}
            <Route path="/demo/aluno" element={<StudentDemoPage />} />

            {/* Apenas Visitantes (redireciona para home do perfil se logado) */}
            <Route
              path="/login"
              element={
                <GuestOnlyRoute>
                  <LoginPage />
                </GuestOnlyRoute>
              }
            />

            {/* Painel da Academia V28 com Rotas Aninhadas e Guards */}
            <Route
              path="/gym"
              element={
                <ProtectedRoute roles={['gym_admin', 'instructor', 'super_admin']}>
                  <GymLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="painel" replace />} />
              <Route path="painel" element={<GymOverviewPage />} />
              <Route path="alunos" element={<GymStudentsPage />} />
              <Route path="treinos" element={<GymWorkoutsPage />} />
              <Route
                path="mensalidades"
                element={
                  <ProtectedRoute roles={['gym_admin', 'super_admin']}>
                    <GymPaymentsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="caixa"
                element={
                  <ProtectedRoute roles={['gym_admin', 'super_admin']}>
                    <GymCashflowPage />
                  </ProtectedRoute>
                }
              />
              <Route path="planos" element={<GymPlansPage />} />
              <Route path="recepcao" element={<GymCheckinPage />} />
              <Route path="aulas" element={<GymClassesPage />} />
              <Route path="balcao" element={<GymCounterPage />} />
              <Route path="avaliacao/:studentId" element={<GymAssessmentPage />} />
              <Route
                path="cupons"
                element={
                  <ProtectedRoute roles={['gym_admin', 'super_admin']}>
                    <GymCouponsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="relatorios"
                element={
                  <ProtectedRoute roles={['gym_admin', 'super_admin']}>
                    <GymReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="painel" replace />} />
            </Route>

            {/* App do Aluno / Modo Preview */}
            <Route
              path="/app"
              element={
                <ProtectedRoute roles={['student', 'instructor', 'gym_admin', 'super_admin']}>
                  <StudentAppPage />
                </ProtectedRoute>
              }
            />

            {/* Painel Master SaaS (Super Admin) */}
            <Route
              path="/master/*"
              element={
                <ProtectedRoute roles={['super_admin']}>
                  <MasterAdminPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
    </div>
  );
}

// App completo (com Firebase): painel, app do aluno, login, master e páginas públicas além da landing.
export default function PrivateApp() {
  return (
    <HeraclesProvider>
      <AppContent />
    </HeraclesProvider>
  );
}
