// QR de entrada do aluno: a recepção lê e vê na hora se está em dia (funciona sem internet)
import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { checkinPayload } from '../../utils/growth';

export default function CheckinQr({ student, blocked }) {
  const [src, setSrc] = useState('');
  const payload = checkinPayload(student);

  useEffect(() => {
    let alive = true;
    if (!payload) return undefined;
    QRCode.toDataURL(payload, { margin: 1, width: 560, errorCorrectionLevel: 'M', color: { dark: '#101010', light: '#FFFFFF' } })
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setSrc(''));
    return () => {
      alive = false;
    };
  }, [payload]);

  return (
    <div className="space-y-3 text-center">
      <div className="mx-auto w-full max-w-[280px] aspect-square rounded-2xl bg-white p-3 grid place-items-center">
        {src ? <img src={src} alt={`QR de entrada de ${student.name}`} className="w-full h-full" /> : <span className="text-xs text-black/50">Gerando…</span>}
      </div>
      <p className="text-sm font-extrabold text-white">{student.name}</p>
      <p className="text-xs text-[var(--g-mut)]">Mostre na recepção ao chegar. Aumente o brilho da tela se a leitura demorar.</p>
      {blocked && <p className="text-xs font-semibold text-[#EF4444]">Sua mensalidade está vencida: a recepção vai pedir a regularização.</p>}
    </div>
  );
}
