// Master: chave PIX que recebe a licença das academias (vira PIX copia e cola com o valor de cada uma)
import React, { useEffect, useState } from 'react';
import { QrCode, Save } from 'lucide-react';
import { normalizePixKey, PIX_KEY_LABEL } from '../../../utils/pix';

export default function LicensePixCard({ cms = {}, onSave }) {
  const [form, setForm] = useState({ key: '', name: '', city: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setForm({ key: cms.billing_pix_key || '', name: cms.billing_pix_name || '', city: cms.billing_pix_city || '' });
  }, [cms.billing_pix_key, cms.billing_pix_name, cms.billing_pix_city]);

  const parsed = form.key.trim() ? normalizePixKey(form.key) : null;
  const changed = form.key !== (cms.billing_pix_key || '') || form.name !== (cms.billing_pix_name || '') || form.city !== (cms.billing_pix_city || '');

  const submit = async (e) => {
    e.preventDefault();
    setMsg('');
    if (form.key.trim() && !parsed?.type) return setMsg('Chave PIX inválida. Use CPF, CNPJ, e-mail, celular ou chave aleatória.');
    if (form.key.trim() && !form.name.trim()) return setMsg('Informe o nome de quem recebe (como aparece no banco).');
    setBusy(true);
    try {
      await onSave({ billing_pix_key: parsed?.key || '', billing_pix_name: form.name.trim().slice(0, 25), billing_pix_city: form.city.trim().slice(0, 15) });
      setMsg('Salvo. As academias já veem o PIX da licença no painel delas.');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full bg-[#101010] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]';
  return (
    <form onSubmit={submit} className="ms-card p-5 space-y-3">
      <div className="flex items-center gap-2">
        <QrCode className="w-4 h-4 text-[#CCFF00]" />
        <h2 className="text-sm font-bold text-white">PIX para receber as licenças</h2>
      </div>
      <p className="text-xs text-[#8E8E93]">
        Cada academia vê no painel o PIX copia e cola já com o valor da licença dela. A mensagem de cobrança pelo WhatsApp também leva o código.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <label className="space-y-1 text-[11px] font-semibold text-[#B8B8BE]">
          Chave PIX
          <input className={input} value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} placeholder="CNPJ, e-mail, celular…" />
          {parsed?.type && <span className="block text-[10px] text-[#4ADE80]">{PIX_KEY_LABEL[parsed.type]}</span>}
        </label>
        <label className="space-y-1 text-[11px] font-semibold text-[#B8B8BE]">
          Nome de quem recebe
          <input className={input} maxLength={25} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Como no banco" />
        </label>
        <label className="space-y-1 text-[11px] font-semibold text-[#B8B8BE]">
          Cidade
          <input className={input} maxLength={15} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="São Paulo" />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy || !changed} className="ms-btn-primary !h-9 !px-4 disabled:opacity-40">
          <Save className="w-4 h-4" /> {busy ? 'Salvando…' : 'Salvar PIX'}
        </button>
        {msg && <span className={`text-xs ${msg.startsWith('Salvo') ? 'text-[#4ADE80]' : 'text-[#F59E0B]'}`}>{msg}</span>}
      </div>
    </form>
  );
}
