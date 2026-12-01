// Painel master: funil de vendas, comunicados, página de status e site (CMS e galeria).
// Recebe o contexto (estado + ações já montadas) e devolve as ações desta área.
import { doc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { REAL_AUTH } from '../../lib/realAuth';
import { newId } from '../../utils/ids';

export function createMasterActions(c) {
  const { store, setStore, session, firebaseConnected, showToast, logAction, syncFailed } = c;

  // ==========================================================
  // CAMADA 1: MASTER ADMIN SAAS & CMS
  // ==========================================================
  // ---------- Funil de vendas: pedidos de demonstração do site ----------
  const LEAD_FIELDS = ['name', 'gym_name', 'city_state', 'students_count', 'phone', 'plan_interest'];
  const submitLead = async (form) => {
    const clean = Object.fromEntries(LEAD_FIELDS.map((k) => [k, String(form?.[k] || '').trim().slice(0, k === 'phone' ? 20 : 80)]));
    const lead = { id: newId('lead'), ...clean, status: 'new', created_at: new Date().toISOString() };
    if (REAL_AUTH && db) {
      // visitante sem login: só cria (as regras validam os campos); não lê nada
      await setDoc(doc(db, 'leads', lead.id), lead).catch((err) => console.warn('Lead não salvo:', err?.code));
      return;
    }
    setStore((prev) => ({ ...prev, leads: [lead, ...(prev.leads || [])] }));
  };
  const LEAD_STATUSES = ['new', 'contacted', 'trial', 'won', 'lost'];
  const updateLead = async (leadId, patch) => {
    if (session?.role !== 'super_admin') return;
    const clean = {};
    if (patch.status && LEAD_STATUSES.includes(patch.status)) clean.status = patch.status;
    if ('notes' in patch) clean.notes = String(patch.notes || '').slice(0, 500);
    if ('lost_reason' in patch) clean.lost_reason = String(patch.lost_reason || '').slice(0, 120);
    clean.updated_at = new Date().toISOString();
    setStore((prev) => ({ ...prev, leads: (prev.leads || []).map((l) => (l.id === leadId ? { ...l, ...clean } : l)) }));
    if (REAL_AUTH && db) await updateDoc(doc(db, 'leads', leadId), clean).catch(syncFailed);
  };
  const deleteLead = async (leadId) => {
    if (session?.role !== 'super_admin') return;
    setStore((prev) => ({ ...prev, leads: (prev.leads || []).filter((l) => l.id !== leadId) }));
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'leads', leadId)).catch(syncFailed);
  };

  // ---------- Comunicados do master para as academias ----------
  const ANN_LEVELS = ['novidade', 'manutencao', 'importante', 'info'];
  const saveAnnouncement = async (a) => {
    if (session?.role !== 'super_admin' || session?.impersonation) throw new Error('Só o master publica comunicados.');
    const title = String(a.title || '').trim().slice(0, 80);
    if (!title) throw new Error('Dê um título ao comunicado.');
    const audience = Array.isArray(a.audience) && a.audience.length ? a.audience.slice(0, 200) : 'all';
    const item = {
      id: a.id || newId('ann'),
      title,
      body: String(a.body || '').trim().slice(0, 600),
      level: ANN_LEVELS.includes(a.level) ? a.level : 'info',
      audience,
      active: a.active !== false,
      created_at: a.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      expires_at: a.expires_at || null,
      by: session.name || 'Master',
    };
    setStore((prev) => ({ ...prev, announcements: [item, ...(prev.announcements || []).filter((x) => x.id !== item.id)] }));
    if (REAL_AUTH && db) await setDoc(doc(db, 'announcements', item.id), item);
    logAction('announcement_save', { target_name: item.title, active: item.active }, session);
    showToast(item.active ? 'Comunicado publicado para as academias.' : 'Comunicado salvo (desligado).');
    return item;
  };
  const deleteAnnouncement = async (id) => {
    if (session?.role !== 'super_admin') return;
    setStore((prev) => ({ ...prev, announcements: (prev.announcements || []).filter((x) => x.id !== id) }));
    if (REAL_AUTH && db) await deleteDoc(doc(db, 'announcements', id)).catch(syncFailed);
  };

  // ---------- Página de status: aviso quando algo estiver fora do ar ----------
  const STATUS_LEVELS = ['ok', 'degraded', 'down', 'maintenance'];
  const updateSystemStatus = async ({ level, message }) => {
    if (session?.role !== 'super_admin') return;
    const next = {
      level: STATUS_LEVELS.includes(level) ? level : 'ok',
      message: String(message || '').trim().slice(0, 280),
      updated_at: new Date().toISOString(),
      updated_by: session.name || 'Master',
    };
    const history = [{ ...next }, ...((store.system_status?.history || []).slice(0, 19))];
    const doc_ = { ...next, history };
    setStore((prev) => ({ ...prev, system_status: doc_ }));
    if (REAL_AUTH && db) await setDoc(doc(db, 'cms', 'status'), doc_);
    logAction('status_update', { level: next.level, message: next.message }, session);
    showToast(next.level === 'ok' ? 'Status: tudo funcionando.' : 'Aviso publicado para os clientes.');
  };

  const updateCmsSettings = async (partialSettings, syncContracts = false) => {
    const updated = {
      ...store.cms_settings,
      ...partialSettings,
      updated_at: new Date().toISOString(),
    };
    const feeMap = {
      spartan: Number(updated.price_spartan || 149),
      titan: Number(updated.price_titan || 249),
      olympus: Number(updated.price_olympus || 399),
    };

    setStore((prev) => ({
      ...prev,
      cms_settings: updated,
      academies: syncContracts
        ? prev.academies.map((a) => ({
            ...a,
            monthly_fee: feeMap[a.saas_plan] || a.monthly_fee,
          }))
        : prev.academies,
    }));

    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'cms', 'settings'), updated, { merge: true });
      } catch (err) {
        syncFailed(err);
      }
    }
    logAction('cms_publish', { sync_contracts: Boolean(syncContracts) }, session);
    showToast(syncContracts ? 'Site e contratos atualizados.' : 'Site atualizado.');
  };

  const addCmsGalleryItem = async ({ title, category, image_url }) => {
    const newItem = {
      id: newId('gal'),
      title,
      category,
      image_url,
      display_order: (store?.cms_gallery || []).length + 1,
    };
    setStore((prev) => ({
      ...prev,
      cms_gallery: [...prev.cms_gallery, newItem],
    }));
    if (firebaseConnected && db) {
      try {
        await setDoc(doc(db, 'cms_gallery', newItem.id), newItem);
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast('Fotografia adicionada à Galeria Olímpica.');
  };

  const removeCmsGalleryItem = async (photoId) => {
    setStore((prev) => ({
      ...prev,
      cms_gallery: prev.cms_gallery.filter((g) => g.id !== photoId),
    }));
    if (firebaseConnected && db) {
      try {
        await deleteDoc(doc(db, 'cms_gallery', photoId));
      } catch (err) {
        syncFailed(err);
      }
    }
    showToast('Fotografia removida da vitrine.');
  };

  const moveCmsGalleryItem = (photoId, direction = 'up') => {
    setStore((prev) => {
      const list = [...prev.cms_gallery];
      const idx = list.findIndex((g) => g.id === photoId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      const temp = list[idx];
      list[idx] = list[targetIdx];
      list[targetIdx] = temp;
      const reordered = list.map((item, i) => ({ ...item, display_order: i + 1 }));
      return { ...prev, cms_gallery: reordered };
    });
    showToast('Ordem da Galeria Olímpica atualizada.');
  };

  return {
    LEAD_FIELDS,
    submitLead,
    LEAD_STATUSES,
    updateLead,
    deleteLead,
    ANN_LEVELS,
    saveAnnouncement,
    deleteAnnouncement,
    STATUS_LEVELS,
    updateSystemStatus,
    updateCmsSettings,
    addCmsGalleryItem,
    removeCmsGalleryItem,
    moveCmsGalleryItem,
  };
}
