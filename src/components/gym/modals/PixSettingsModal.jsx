// Chave PIX da academia: usada no PIX copia e cola das mensalidades e nos avisos de vencimento
import React, { useEffect, useState } from 'react';
import { X, QrCode } from 'lucide-react';
import { useHeracles } from '../../../context/HeraclesContext';
import { buildPixPayload, normalizePixKey, PIX_KEY_LABEL } from '../../../utils/pix';

export default function PixSettingsModal({ isOpen, onClose, academy }) {
  const { updateAcademySettings, showToast } = useHeracles();
  const [form, setForm] = useState({ pix_key: '', pix_name: '', pix_city: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    setForm({
      pix_key: academy?.pix_key || '',
      pix_name: academy?.pix_name || academy?.name || '',
      pix_city: academy?.pix_city || academy?.city || '',
    });
    setError('');
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, academy, onClose]);

  if (!isOpen) return null;
  const { type } = normalizePixKey(form.pix_key);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!type) return setError('Chave inválida. Use e-mail, CPF, CNPJ, telefone ou chave aleatória.');
    if (!form.pix_name.trim()) return setError('Informe o nome de quem recebe (como está no banco).');
    if (!form.pix_city.trim()) return setError('Informe a cidade.');
    try {
      buildPixPayload({ key: form.pix_key, name: form.pix_name, city: form.pix_city, amount: 1 });
    } catch (err) {
      return setError(err.message);
    }
    setBusy(true);
    try {
      await updateAcademySettings({
        pix_key: normalizePixKey(form.pix_key).key,
        pix_name: form.pix_name.trim(),
        pix_city: form.pix_city.trim(),
      });
      showToast?.('Chave PIX salva.');
      onClose();
    } catch (err) {
      setError(err?.message || 'Não foi possível salvar.');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full h-11 px-3 rounded-xl bg-[#101010] border border-white/10 text-white focus:border-[#CCFF00] outline-none';

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="pix-title" className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-[#161616] border border-white/10 p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between">
          <h3 id="pix-title" className="text-lg font-bold text-white inline-flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#CCFF00]" /> Chave PIX da academia
          </h3>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1.5 rounded-xl text-[var(--g-mut)] hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-[var(--g-mut)]">
          Gera o PIX copia e cola com o valor da mensalidade em cada aviso. O dinheiro cai direto na conta da academia.
        </p>

        <label className="block space-y-1.5">
          <span className="font-semibold text-white">Chave PIX</span>
          <input value={form.pix_key} onChange={(e) => setForm({ ...form, pix_key: e.target.value })} placeholder="e-mail, CPF, CNPJ, telefone ou aleatória" autoFocus required className={input} />
          <span className="block text-[11px] text-[var(--g-mut)]">{type ? `Tipo: ${PIX_KEY_LABEL[type]}` : ' '}</span>
        </label>

        <label className="block space-y-1.5">
          <span className="font-semibold text-white">Nome de quem recebe</span>
          <input value={form.pix_name} onChange={(e) => setForm({ ...form, pix_name: e.target.value })} maxLength={25} placeholder="Como aparece no banco" required className={input} />
        </label>

        <label className="block space-y-1.5">
          <span className="font-semibold text-white">Cidade</span>
          <input value={form.pix_city} onChange={(e) => setForm({ ...form, pix_city: e.target.value })} maxLength={15} placeholder="Rio de Janeiro" required className={input} />
        </label>

        {error && <p role="alert" className="text-[#EF4444] font-semibold">{error}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-white hover:bg-white/10 font-bold">Cancelar</button>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] font-extrabold disabled:opacity-50">
            {busy ? 'Salvando…' : 'Salvar chave'}
          </button>
        </div>
      </form>
    </div>
  );
}
