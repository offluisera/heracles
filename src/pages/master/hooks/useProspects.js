// Prospecção: escuta `prospects` e `prospect_settings/templates` só enquanto a página está aberta
// (não pesa no carregamento do painel). Só o master lê e grava (firestore.rules).
// Sem Firebase (modo demo) guarda no navegador.
import { useCallback, useEffect, useState } from 'react';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { REAL_AUTH } from '../../../lib/realAuth';

const LOCAL_KEY = 'heracles-prospects-demo';
const live = () => Boolean(REAL_AUTH && db);
const now = () => new Date().toISOString();

const readLocal = () => {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  } catch {
    return [];
  }
};

export function useProspects(session) {
  const [items, setItems] = useState(() => (live() ? [] : readLocal()));
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(live());
  const [error, setError] = useState('');
  const me = session?.name || 'Master';

  useEffect(() => {
    if (!live()) return undefined;
    const offList = onSnapshot(
      collection(db, 'prospects'),
      (snap) => {
        setItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (err) => {
        setError(err?.code === 'permission-denied' ? 'Sem permissão para ler a prospecção (regras do Firestore).' : 'Não foi possível carregar a lista.');
        setLoading(false);
      }
    );
    const offSet = onSnapshot(doc(db, 'prospect_settings', 'templates'), (d) => setSettings(d.data() || {}), () => {});
    return () => {
      offList();
      offSet();
    };
  }, []);

  const saveLocal = useCallback((updater) => {
    setItems((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      } catch {
        // modo privado / quota cheia
      }
      return next;
    });
  }, []);

  const update = useCallback(
    async (id, patch) => {
      const clean = { ...patch, atualizado_em: now(), atualizado_por: me };
      if (!live()) return saveLocal((prev) => prev.map((p) => (p.id === id ? { ...p, ...clean } : p)));
      setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...clean } : p)));
      try {
        await updateDoc(doc(db, 'prospects', id), clean);
      } catch {
        setError('Não foi possível salvar a alteração.');
      }
    },
    [me, saveLocal]
  );

  // marca como contatado por mim (botão do WhatsApp)
  const markContacted = (p, template) =>
    update(p.id, {
      status: p.status && p.status !== 'novo' ? p.status : 'contatado',
      contatado_em: now(),
      contatado_por: me,
      responsavel: p.responsavel || me,
      contatos: (Number(p.contatos) || 0) + 1,
      ultimo_modelo: template,
    });

  const remove = async (id) => {
    if (!live()) return saveLocal((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteDoc(doc(db, 'prospects', id));
    } catch {
      setError('Não foi possível remover a academia.');
    }
  };

  // importa a lista (só cria o que ainda não existe; não mexe no que já foi trabalhado)
  const importMany = async (rows) => {
    const existing = new Set(items.map((p) => p.id));
    const fresh = rows.filter((r) => !existing.has(r.id));
    const docs = fresh.map(({ _contatado, _notas, ...p }) => ({
      ...p,
      status: _contatado ? 'contatado' : 'novo',
      notas: _notas || '',
      responsavel: '',
      criado_em: now(),
      criado_por: me,
    }));
    if (!live()) {
      saveLocal((prev) => [...prev, ...docs]);
      return { added: docs.length, skipped: rows.length - docs.length };
    }
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db);
      docs.slice(i, i + 400).forEach((d) => batch.set(doc(db, 'prospects', d.id), d));
      await batch.commit();
    }
    return { added: docs.length, skipped: rows.length - docs.length };
  };

  const add = async (p) => {
    const d = { ...p, status: 'novo', notas: '', responsavel: me, criado_em: now(), criado_por: me };
    if (!live()) return saveLocal((prev) => [...prev, d]);
    try {
      await setDoc(doc(db, 'prospects', d.id), d);
    } catch {
      setError('Não foi possível adicionar a academia.');
    }
  };

  const saveSettings = async (patch) => {
    const next = { ...settings, ...patch, atualizado_em: now(), atualizado_por: me };
    setSettings(next);
    if (live()) {
      try {
        await setDoc(doc(db, 'prospect_settings', 'templates'), next);
      } catch {
        setError('Não foi possível salvar a mensagem.');
      }
    }
  };

  return { items, settings, loading, error, me, update, markContacted, remove, importMany, add, saveSettings };
}
