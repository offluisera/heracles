import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackEvent, trackPageview } from '../lib/analytics';

const WHATSAPP_LINK = 'a[href^="https://wa.me/"]';

// Um pageview por troca de rota e um evento por clique em link de WhatsApp.
export default function AnalyticsTracker() {
  const { pathname } = useLocation();

  useEffect(() => {
    trackPageview(pathname);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (e.target.closest?.(WHATSAPP_LINK)) trackEvent('cta-whatsapp');
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
