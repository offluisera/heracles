import { useCallback, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useHeracles, sampleIds } from '../context/HeraclesContext';

const SAMPLE_ACADEMY_IDS = sampleIds().academies;
import { IS_DEMO } from '../lib/env';
import { useMasterMetrics } from './master/hooks/useMasterMetrics';
import MasterLayout from './master/MasterLayout';
import OverviewPage from './master/OverviewPage';
import TenantsPage from './master/TenantsPage';
import BillingPage from './master/BillingPage';
import StaffPage from './master/StaffPage';
import CatalogPage from './master/CatalogPage';
import SitePage from './master/SitePage';
import SettingsPage from './master/SettingsPage';
import AuditPage from './master/AuditPage';
import FunnelPage from './master/FunnelPage';
import ProspectingPage from './master/ProspectingPage';
import RevenuePage from './master/RevenuePage';
import StatusAdminPage from './master/StatusAdminPage';
import AnnouncementsPage from './master/AnnouncementsPage';
import { useAcademyHealth } from './master/hooks/useAcademyHealth';
import ImpersonateDialog from './master/components/ImpersonateDialog';
import UndoBar from './master/components/UndoBar';
import { KpiStripSkeleton, TableRowsSkeleton } from '../components/ui/Skeleton';

export default function MasterAdminPage() {
  const {
    store,
    session,
    isLoading,
    firebaseConnected,
    selectActiveAcademy,
    updateCmsSettings,
    createSaasAcademy,
    updateSaasAcademy,
    updateSaasAcademyStatus,
    renewSaasAcademyLicense,
    undoLicenseRenewal,
    setPrizeBoxStatus,
    deleteSaasAcademy,
    createStaffUser,
    updateStaffUser,
    deleteStaffUser,
    impersonateStaffUser,
    addCatalogExercise,
    removeCatalogExercise,
    completeCatalog,
    duplicateGlobalTemplateToAcademy,
    exportSystemBackupJSON,
    resetDemoData,
    realAuth,
    loadSampleData,
    clearSampleData,
    updateLead,
    deleteLead,
    updateSystemStatus,
    saveAnnouncement,
    deleteAnnouncement,
  } = useHeracles();

  const navigate = useNavigate();
  const [showNewTenantModal, setShowNewTenantModal] = useState(false);
  const [impersonateTarget, setImpersonateTarget] = useState(null);
  const [undo, setUndo] = useState(null); // { academyId, invoiceId, previous, message }

  const metrics = useMasterMetrics(store);
  const health = useAcademyHealth({
    academies: store?.academies || [],
    users: store?.users || [],
    students: store?.students || [],
    realAuth,
  });

  // Abrir o painel master = sair de qualquer academia que estava sendo operada
  // (antes a faixa laranja "Você está operando…" ficava presa aqui dentro).
  useEffect(() => {
    if (session?.role === 'super_admin' && session.academyId) selectActiveAcademy(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.role]);

  const handleOperateAcademy = (academyId) => {
    selectActiveAcademy(academyId);
    navigate('/gym');
  };

  // "Entrar como" sempre passa pela confirmação (com motivo)
  const askImpersonate = (userId) => {
    const user = (store?.users || []).find((u) => u.id === userId);
    if (user) setImpersonateTarget(user);
  };

  const confirmImpersonate = (reason) => {
    const user = impersonateTarget;
    setImpersonateTarget(null);
    const newSession = impersonateStaffUser(user.id, reason);
    navigate(newSession?.role === 'super_admin' ? '/master/visao-geral' : '/gym');
  };

  // Renovar com "Desfazer"
  const handleRenew = async (academyId, days = 30) => {
    const acad = (store?.academies || []).find((a) => a.id === academyId);
    const r = await renewSaasAcademyLicense(academyId, days);
    if (r) {
      setUndo({
        academyId,
        invoiceId: r.invoiceId,
        previous: r.previous,
        message: `${acad?.name || 'Academia'} renovada (+${days} dias).`,
      });
    }
  };
  const closeUndo = useCallback(() => setUndo(null), []);

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto p-6 space-y-6">
        <KpiStripSkeleton />
        <TableRowsSkeleton rows={6} />
      </div>
    );
  }

  // Defesa em profundidade: só super_admin vê o painel master
  if (session?.role !== 'super_admin') {
    return <Navigate to="/login" replace />;
  }

  // login real: fichas modelo vêm do catálogo global (catalog_templates)
  const globalTemplates = realAuth
    ? store?.catalog_templates || []
    : (store?.workout_sheets || []).filter((sheet) => sheet.is_template);
  const impersonateAcademy = impersonateTarget
    ? (store?.academies || []).find((a) => a.id === impersonateTarget.academy_id)
    : null;

  return (
    <MasterLayout
      onOpenNewAcademy={() => {
        // o formulário vive na tela de Academias: vai para lá e abre
        navigate('/master/academias');
        setShowNewTenantModal(true);
      }}
      onExportBackup={exportSystemBackupJSON}
      onResetSeed={IS_DEMO ? resetDemoData : undefined}
      firebaseConnected={firebaseConnected}
      auditCount={(store?.audit_log || []).length}
    >
      <Routes>
        <Route index element={<Navigate to="visao-geral" replace />} />

        <Route
          path="visao-geral"
          element={
            <OverviewPage
              metrics={metrics}
              invoices={store?.saas_invoices || []}
              auditLog={store?.audit_log || []}
              onSelectAcademy={() => navigate('/master/academias')}
              onOperate={handleOperateAcademy}
              onRenew={handleRenew}
              health={health}
              onExportBackup={exportSystemBackupJSON}
            />
          }
        />

        <Route
          path="academias"
          element={
            <TenantsPage
              academies={metrics?.academies || []}
              statusCounts={metrics?.statusCounts || { all: 0, active: 0, trial: 0, overdue: 0, suspended: 0 }}
              invoices={store?.saas_invoices || []}
              operators={store?.users || []}
              onCreateAcademy={createSaasAcademy}
              onUpdateAcademy={updateSaasAcademy}
              onRenewAcademy={handleRenew}
              onToggleStatus={updateSaasAcademyStatus}
              onDeleteAcademy={deleteSaasAcademy}
              onOperateAcademy={handleOperateAcademy}
              onImpersonateUser={askImpersonate}
              onPrizeBoxStatus={setPrizeBoxStatus}
              showNewModal={showNewTenantModal}
              onCloseNewModal={() => setShowNewTenantModal(false)}
            />
          }
        />

        <Route
          path="funil"
          element={
            <FunnelPage
              academies={store?.academies || []}
              invoices={store?.saas_invoices || []}
              leads={store?.leads || []}
              onUpdateLead={updateLead}
              onDeleteLead={deleteLead}
              onOperate={handleOperateAcademy}
            />
          }
        />

        <Route path="prospeccao" element={<ProspectingPage session={session} />} />

        <Route
          path="receita"
          element={<RevenuePage academies={store?.academies || []} invoices={store?.saas_invoices || []} />}
        />

        <Route
          path="faturamento"
          element={
            <BillingPage
              metrics={metrics}
              invoices={store?.saas_invoices || []}
              academies={metrics?.academies || []}
              onRenewAcademy={handleRenew}
              cmsSettings={store?.cms_settings || {}}
              onSaveCms={updateCmsSettings}
            />
          }
        />

        <Route
          path="equipe"
          element={
            <StaffPage
              users={store?.users || []}
              academies={metrics?.academies || []}
              currentUserId={session?.userId}
              onCreateUser={createStaffUser}
              onUpdateUser={updateStaffUser}
              onDeleteUser={deleteStaffUser}
              onImpersonateUser={askImpersonate}
            />
          }
        />

        <Route
          path="catalogo"
          element={
            <CatalogPage
              exercises={store?.exercises_catalog || []}
              templates={globalTemplates || []}
              academies={metrics?.academies || []}
              onAddExercise={addCatalogExercise}
              onRemoveExercise={removeCatalogExercise}
              onCompleteCatalog={completeCatalog}
              onDuplicateTemplate={duplicateGlobalTemplateToAcademy}
            />
          }
        />

        <Route
          path="site"
          element={<SitePage cmsSettings={store?.cms_settings || {}} onSaveCms={updateCmsSettings} />}
        />

        <Route
          path="comunicados"
          element={<AnnouncementsPage announcements={store?.announcements || []} academies={store?.academies || []} onSave={saveAnnouncement} onDelete={deleteAnnouncement} />}
        />

        <Route path="status" element={<StatusAdminPage status={store?.system_status || {}} onPublish={updateSystemStatus} />} />

        <Route path="registro" element={<AuditPage logs={store?.audit_log || []} />} />

        <Route
          path="configuracoes"
          element={
            <SettingsPage
              onExportBackup={exportSystemBackupJSON}
              onResetSeed={IS_DEMO ? resetDemoData : undefined}
              onLoadSample={realAuth ? loadSampleData : undefined}
              onClearSample={realAuth ? clearSampleData : undefined}
              hasSample={(store?.academies || []).some((a) => a.sample || SAMPLE_ACADEMY_IDS.includes(a.id))}
              firebaseConnected={firebaseConnected}
              totalAcademies={(metrics?.academies || []).length}
              totalStudents={metrics?.totalStudents || 0}
              totalExercises={(store?.exercises_catalog || []).length}
            />
          }
        />

        <Route path="*" element={<Navigate to="visao-geral" replace />} />
      </Routes>

      <ImpersonateDialog
        user={impersonateTarget}
        academyName={impersonateAcademy?.name}
        onCancel={() => setImpersonateTarget(null)}
        onConfirm={confirmImpersonate}
      />

      <UndoBar
        message={undo?.message}
        onClose={closeUndo}
        onUndo={() => {
          if (undo) undoLicenseRenewal(undo.academyId, undo.invoiceId, undo.previous);
          setUndo(null);
        }}
      />
    </MasterLayout>
  );
}
