// Monta as ações na mesma ordem do HeraclesContext e confere que nada sumiu nem colide.
import { describe, it, expect, vi } from 'vitest';
import { createAccountActions } from './accounts';
import { createStudentActions } from './student';
import { createAcademyActions } from './academy';
import { createFrontdeskActions } from './frontdesk';
import { createCounterActions } from './counter';
import { createEnrollmentActions } from './enrollment';
import { createWorkoutActions } from './workouts';
import { createMasterActions } from './master';
import { createSaasActions } from './saas';
import { createMasterDataActions } from './masterData';

const FACTORIES = [
  createAccountActions,
  createStudentActions,
  createAcademyActions,
  createFrontdeskActions,
  createCounterActions,
  createEnrollmentActions,
  createWorkoutActions,
  createMasterActions,
  createSaasActions,
  createMasterDataActions,
];

function buildContext(session = { role: 'gym_admin', academyId: 'acad_1', name: 'Teste' }) {
  const c = {
    store: { students: [], academies: [], plans: [], payments: [], users: [], cms_settings: {}, cms_gallery: [], exercises_catalog: [], workout_sheets: [] },
    setStore: vi.fn(),
    session,
    setSession: vi.fn(),
    me: null,
    firebaseConnected: false,
    showToast: vi.fn(),
    logAction: vi.fn(),
    syncFailed: vi.fn(),
    commitInChunks: vi.fn(),
    writeSampleData: vi.fn(),
    seedCatalogIfEmpty: vi.fn(),
    getStudentWorkoutSheet: vi.fn(),
    toList: (x) => x,
  };
  const seen = new Map();
  for (const make of FACTORIES) {
    const actions = make(c);
    for (const name of Object.keys(actions)) {
      if (seen.has(name)) throw new Error(`${name} existe em ${seen.get(name)} e ${make.name}`);
      seen.set(name, make.name);
    }
    Object.assign(c, actions);
  }
  return c;
}

describe('ações do contexto', () => {
  it('montam na ordem sem nomes repetidos', () => {
    expect(buildContext).not.toThrow();
  });

  it('expõem as ações de cada área', () => {
    const c = buildContext();
    const expected = [
      'savePlan', 'confirmStudentPayment', 'registerExpense', 'staffOnly',
      'checkInStudent', 'bookClass', 'instructorList',
      'registerSale', 'saveCoupon',
      'createStudent', 'importStudents',
      'submitLead', 'saveAnnouncement', 'updateCmsSettings',
      'createSaasAcademy', 'renewSaasAcademyLicense', 'deleteSaasAcademy',
      'loadSampleData', 'completeCatalog', 'exportSystemBackupJSON', 'resetDemoData',
    ];
    for (const name of expected) expect(typeof c[name], name).not.toBe('undefined');
  });

  it('balcão usa o staffOnly da academia', async () => {
    const c = buildContext(null);
    await expect(c.registerSale({ items: [{ qty: 1 }] })).rejects.toThrow('Só a equipe');
  });
});