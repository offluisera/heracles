import { initializeApp, getApps } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

import { firebaseConfig, isFirebaseConfigured } from './firebaseConfig';

let app = null;
let db = null;
let auth = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    // App Check (proteção contra robôs). Liga quando houver a chave do reCAPTCHA Enterprise no .env
    // (o reCAPTCHA clássico/v3 não é mais aceito pelo Firebase). Grátis até 10 mil verificações/mês.
    // Em desenvolvimento usa token de depuração: o navegador mostra no console um token
    // para cadastrar em Console Firebase > App Check > Apps > Gerenciar tokens de depuração.
    const recaptchaKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
    if (recaptchaKey && typeof window !== 'undefined') {
      if (import.meta.env.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
      initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(recaptchaKey),
        isTokenAutoRefreshEnabled: true,
      });
    }
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      db = getFirestore(app);
    }
    auth = getAuth(app);
  } catch (err) {
    console.warn('Falha ao inicializar Firebase SDK, operando em modo Local Persistence:', err);
  }
}

export { app, db, auth, firebaseConfig, isFirebaseConfigured };

