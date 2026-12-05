// Provider leve da landing: mesmo contexto do app, sem Firebase no carregamento.
// Textos e preços do site vêm pela API REST (cms/settings); o SDK só baixa se o visitante pedir demonstração.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { HeraclesContext } from './heraclesStore';
import { IS_DEMO } from '../lib/env';
import { buildBaseConfig } from '../lib/baseConfig';
import { readPublicDocs } from '../lib/publicFirestore';
import { isFirebaseConfigured } from '../lib/firebaseConfig';
import { STORAGE_KEY, LEAD_FIELDS } from './shared';
import { newId } from '../utils/ids';

// cópia do site da última visita: a próxima abre já com os preços certos
export const CMS_CACHE_KEY = 'heracles_public_cms';
const WAIT_MS = 1500;

function readCached() {
  try {
    if (IS_DEMO) return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')?.cms_settings || null;
    return JSON.parse(localStorage.getItem(CMS_CACHE_KEY) || 'null');
  } catch {
    return null;
  }
}

export function PublicProvider({ children }) {
  const [cached] = useState(readCached);
  const [cms, setCms] = useState(() => ({ ...buildBaseConfig().cms_settings, ...(cached || {}) }));
  const [status, setStatus] = useState({ level: 'ok', message: '' });
  // sem cópia salva, segura o topo um instante para não piscar preço padrão
  const [isLoading, setIsLoading] = useState(() => !cached && !IS_DEMO && isFirebaseConfigured);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (IS_DEMO || !isFirebaseConfigured) return undefined;
    const ctrl = new AbortController();
    const done = setTimeout(() => setIsLoading(false), WAIT_MS);
    readPublicDocs(['cms/settings', 'cms/status'], { signal: ctrl.signal })
      .then((docs) => {
        if (docs['cms/status']) setStatus(docs['cms/status']);
        const data = docs['cms/settings'];
        if (!data) return;
        setCms((prev) => ({ ...prev, ...data }));
        try {
          localStorage.setItem(CMS_CACHE_KEY, JSON.stringify(data));
        } catch {
          /* sem espaço: só não guarda a cópia */
        }
      })
      .catch((err) => err?.name !== 'AbortError' && console.warn('Site: usando textos padrão.', err?.message))
      .finally(() => setIsLoading(false));
    return () => {
      ctrl.abort();
      clearTimeout(done);
    };
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message, type = 'success') => setToast({ id: Date.now(), message, type }), []);

  // pedido de demonstração: só aqui o SDK do Firestore é baixado
  const submitLead = useCallback(async (form) => {
    const clean = Object.fromEntries(LEAD_FIELDS.map((k) => [k, String(form?.[k] || '').trim().slice(0, k === 'phone' ? 20 : 80)]));
    const lead = { id: newId('lead'), ...clean, status: 'new', created_at: new Date().toISOString() };
    if (IS_DEMO || !isFirebaseConfigured) {
      // demonstração: guarda no store local (o painel master lê de lá)
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (saved) localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saved, leads: [lead, ...(saved.leads || [])] }));
      } catch {
        /* ignore */
      }
      return;
    }
    const { writeLead } = await import('../lib/leadWriter');
    await writeLead(lead);
  }, []);

  const value = useMemo(
    () => ({
      store: { cms_settings: cms, system_status: status, academies: [], students: [] },
      session: null,
      isLoading,
      firebaseConnected: false,
      toast,
      showToast,
      submitLead,
      logout: () => {},
      selectActiveAcademy: () => {},
    }),
    [cms, status, isLoading, toast, showToast, submitLead]
  );

  return <HeraclesContext.Provider value={value}>{children}</HeraclesContext.Provider>;
}
