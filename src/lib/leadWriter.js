// Grava o pedido de demonstração do site. Carregado sob demanda pela landing (traz o SDK do Firestore).
import { doc, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function writeLead(lead) {
  if (!db) return;
  try {
    await setDoc(doc(db, 'leads', lead.id), lead);
  } catch (err) {
    console.warn('Lead não salvo:', err?.code);
    throw err; // o formulário precisa saber: sem WhatsApp, o pedido gravado é o único contato
  }
}
