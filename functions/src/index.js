// HERACLES · Cloud Functions (Firebase, região southamerica-east1)
// Contas e login real · tarefas diárias · cobrança automática das academias.
import { setGlobalOptions } from 'firebase-functions/v2';

setGlobalOptions({ region: 'southamerica-east1', maxInstances: 5 });

export { createStaffUser, updateStaffUser, deleteStaffUser, studentLogin } from './accounts.js';
export { licenseDailySweep, studentsDailySweep, auditCleanup } from './jobs.js';
export { billingDailyRun, billingWebhook, createChargeNow } from './billing.js';
