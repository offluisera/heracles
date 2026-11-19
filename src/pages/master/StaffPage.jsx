import React, { useMemo, useState } from 'react';
import { multiUnitError } from '../../lib/license';
import {
  Users,
  Plus,
  Shield,
  Search,
  LogIn,
  Trash2,
  KeyRound,
  CheckCircle2,
  X,
  Pencil,
  Power,
  Copy,
} from 'lucide-react';
import ConfirmDialog from './components/ConfirmDialog';

const ROLE_LABELS = {
  super_admin: { label: 'Master', color: 'bg-[#CCFF00]/10 text-[#CCFF00] border-[#CCFF00]/30' },
  gym_admin: { label: 'Diretor', color: 'bg-[#3B82F6]/10 text-[#93C5FD] border-[#3B82F6]/30' },
  instructor: { label: 'Professor', color: 'bg-[#22C55E]/10 text-[#4ADE80] border-[#22C55E]/30' },
  // perfis antigos (sem rota no sistema): aparecem, mas não são mais criados
  coach: { label: 'Professor (antigo)', color: 'bg-white/10 text-white/80 border-white/20' },
  receptionist: { label: 'Recepção (sem acesso)', color: 'bg-white/10 text-white/80 border-white/20' },
};

// perfis que o sistema realmente aceita nas rotas
const ROLE_OPTIONS = [
  { value: 'gym_admin', label: 'Diretor · tudo da academia, incluindo caixa e mensalidades' },
  { value: 'instructor', label: 'Professor · alunos e fichas de treino' },
  { value: 'super_admin', label: 'Master · todo o painel master' },
];

// senha provisória forte (mostrada uma vez para repassar)
const genPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const arr = new Uint32Array(12);
  (window.crypto || window.msCrypto).getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
};

export default function StaffPage({
  users = [],
  academies = [],
  currentUserId,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onImpersonateUser,
}) {
  const [editing, setEditing] = useState(null); // usuário em edição
  const [editForm, setEditForm] = useState(null);
  const [editError, setEditError] = useState('');
  const [newSecret, setNewSecret] = useState(null); // { name, password }
  const [copied, setCopied] = useState(false);

  const openEdit = (u) => {
    setEditing(u);
    setEditForm({ name: u.name, email: u.email, role: u.role, academy_id: u.academy_id || academies[0]?.id || '', academy_ids: u.academy_ids || [] });
    setEditError('');
  };
  const saveEdit = async (e) => {
    e.preventDefault();
    try {
      // outras unidades: só para diretor, sem repetir a principal, e só no plano Olympus
      const extras = editForm.role === 'gym_admin' ? (editForm.academy_ids || []).filter((id) => id && id !== editForm.academy_id) : [];
      const err = multiUnitError(academies.find((a) => a.id === editForm.academy_id), extras);
      if (err) throw new Error(err);
      await onUpdateUser(editing.id, { ...editForm, academy_ids: extras });
      setEditing(null);
    } catch (err) {
      setEditError(err?.message || 'Não foi possível salvar.');
    }
  };
  const resetPassword = async (u) => {
    const password = genPassword();
    try {
      const res = await onUpdateUser(u.id, { password_plain: password });
      // login real (Spark): vai um link por e-mail, não há senha para mostrar
      if (res?.emailSent) return;
      setNewSecret({ name: u.name, password: res?.password || password });
      setCopied(false);
    } catch (err) {
      setEditError(err?.message);
    }
  };
  const toggleActive = async (u) => {
    try {
      await onUpdateUser(u.id, { active: u.active === false });
    } catch (err) {
      window.alert(err?.message);
    }
  };
  const activeCount = useMemo(() => users.filter((u) => u.active !== false).length, [users]);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password_plain: genPassword(),
    role: 'gym_admin',
    academy_id: academies[0]?.id || 'acad_olympus',
  });
  const [error, setError] = useState('');

  const filteredUsers = (users || []).filter((u) => {
    const matchesRole = roleFilter === 'all' || u?.role === roleFilter;
    const matchesSearch =
      !search.trim() ||
      (u?.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (u?.email || '').toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim()) {
      setError('Nome e e-mail são obrigatórios.');
      return;
    }
    setError('');
    try {
      // login real: a senha provisória vem do servidor; no modo exemplo, a do formulário
      const res = await onCreateUser(form);
      setShowModal(false);
      if (!res?.emailSent) {
        setNewSecret({ name: form.name, password: res?.password || form.password_plain });
        setCopied(false);
      }
      setForm({
        name: '',
        email: '',
        password_plain: genPassword(),
        role: 'gym_admin',
        academy_id: academies[0]?.id || 'acad_olympus',
      });
    } catch (err) {
      setError(err?.message || 'Erro ao criar operador.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Topo: Ação e Filtros */}
      <div className="bg-[#161616] border border-white/[0.08] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white"
          >
            <option value="all">Todos os perfis ({(users || []).length} · {activeCount} ativos)</option>
            <option value="super_admin">Master</option>
            <option value="gym_admin">Diretores</option>
            <option value="instructor">Professores</option>
          </select>

          <div className="relative w-56">
            <Search className="w-3.5 h-3.5 text-[#8E8E93] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nome ou e-mail"
              aria-label="Buscar nome ou e-mail"
              className="w-full bg-[#101010] border border-white/[0.1] pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="btn-tactile px-3.5 py-2 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 self-end sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Novo acesso</span>
        </button>
      </div>

      {/* Tabela de Usuários / Operadores */}
      <div className="bg-[#161616] border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#101010]/60 text-[11px] font-bold uppercase tracking-wider text-[#8E8E93]">
                <th className="py-3 px-4 sm:px-6">Pessoa</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Perfil</th>
                <th className="py-3 px-4">Academia</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#8E8E93]">
                    Nenhum operador encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const roleConfig = ROLE_LABELS[user.role] || {
                    label: user.role,
                    color: 'bg-white/5 text-white border-white/10',
                  };
                  const acad = academies.find((a) => a.id === user.academy_id);

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[#1F1F1F]/50 transition-colors"
                    >
                      <td className="py-3 px-4 sm:px-6">
                        <div className="font-semibold text-white flex items-center gap-2">
                          {user.name}
                          {user.id === currentUserId && (
                            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-[#B8B8BE]">você</span>
                          )}
                          {user.active === false && (
                            <span className="rounded-full border border-[#EF4444]/30 bg-[#EF4444]/10 px-2 py-0.5 text-[10px] text-[#FCA5A5]">desativado</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-white/80">
                        {user.email}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-semibold border ${roleConfig.color}`}
                        >
                          {roleConfig.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#8E8E93]">
                        {acad ? (
                          <span className="font-medium text-white/90">
                            {acad.name}
                          </span>
                        ) : (
                          'Todas (master)'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {user.id !== currentUserId && user.active !== false && (
                            <button
                              type="button"
                              onClick={() => onImpersonateUser(user.id)}
                              className="ms-btn-ghost !h-8 !px-3 text-xs"
                              title="Ver o sistema como esta pessoa (até 30 min)"
                            >
                              <LogIn className="w-3.5 h-3.5 text-[#CCFF00]" aria-hidden="true" />
                              <span className="hidden sm:inline">Entrar como</span>
                            </button>
                          )}
                          <button type="button" onClick={() => openEdit(user)} className="ms-icon-btn" title="Editar" aria-label={`Editar ${user.name}`}>
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => resetPassword(user)} className="ms-icon-btn" title="Gerar nova senha" aria-label={`Gerar nova senha para ${user.name}`}>
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          {user.id !== currentUserId && (
                            <button
                              type="button"
                              onClick={() => toggleActive(user)}
                              className={`ms-icon-btn ${user.active === false ? 'text-[#4ADE80]' : ''}`}
                              title={user.active === false ? 'Reativar acesso' : 'Desativar acesso'}
                              aria-label={`${user.active === false ? 'Reativar' : 'Desativar'} ${user.name}`}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {user.role !== 'super_admin' && (
                            <button
                              type="button"
                              onClick={() => setUserToDelete(user)}
                              className="ms-icon-btn hover:!text-[#EF4444]"
                              title="Remover"
                              aria-label={`Remover ${user.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Criar Operador */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#CCFF00]" />
                <h3 className="font-bold text-white text-base">
                  Novo acesso
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#8E8E93] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 mb-3 bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  Nome *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex: Carlos Silva"
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  E-mail de login *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="carlos@academia.com.br"
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00] font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  Perfil
                </label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  {ROLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>

              {form.role !== 'super_admin' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">
                  Academia
                </label>
                <select
                  value={form.academy_id}
                  onChange={(e) => setForm({ ...form, academy_id: e.target.value })}
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  {academies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.city_state})
                    </option>
                  ))}
                </select>
              </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-semibold text-white/80">Senha provisória</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={form.password_plain}
                    className="flex-1 bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white font-mono"
                  />
                  <button type="button" onClick={() => setForm({ ...form, password_plain: genPassword() })} className="ms-btn-ghost !h-9 text-xs">
                    Gerar outra
                  </button>
                </div>
                <p className="text-[11px] text-[#8E8E93]">Mostrada de novo depois de criar, para você repassar.</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white bg-[#1F1F1F] border border-white/[0.08]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-extrabold uppercase tracking-wider bg-[#CCFF00] text-[#101010] hover:bg-[#B8E600]"
                >
                  Criar acesso
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmação de Exclusão de Operador */}
      <ConfirmDialog
        isOpen={Boolean(userToDelete)}
        onClose={() => setUserToDelete(null)}
        onConfirm={() => {
          if (userToDelete) Promise.resolve(onDeleteUser(userToDelete.id)).catch((err) => window.alert(err?.message));
        }}
        title={`Remover ${userToDelete?.name}?`}
        description={`${userToDelete?.email} perde o acesso ao sistema. Prefira "desativar" se quiser poder reativar depois.`}
        confirmButtonText="Remover acesso"
        isDanger={true}
      />

      {/* Editar acesso */}
      {editing && editForm && (
        <div role="dialog" aria-modal="true" aria-labelledby="edit-user-title" className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <form onSubmit={saveEdit} onClick={(e) => e.stopPropagation()} className="ms-card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="edit-user-title" className="text-lg font-bold text-white">Editar acesso</h3>
              <button type="button" onClick={() => setEditing(null)} className="ms-icon-btn" aria-label="Fechar"><X className="w-4 h-4" /></button>
            </div>
            {editError && <p role="alert" className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">{editError}</p>}
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#B8B8BE]">Nome</span>
              <input required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full bg-[#0E0E0E] border border-white/[0.12] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#CCFF00]" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#B8B8BE]">E-mail</span>
              <input required type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full bg-[#0E0E0E] border border-white/[0.12] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#CCFF00]" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#B8B8BE]">Perfil</span>
              <select value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="w-full bg-[#0E0E0E] border border-white/[0.12] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#CCFF00]">
                {ROLE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                {!ROLE_OPTIONS.some((o) => o.value === editForm.role) && <option value={editForm.role}>{ROLE_LABELS[editForm.role]?.label || editForm.role}</option>}
              </select>
            </label>
            {editForm.role !== 'super_admin' && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#B8B8BE]">Academia</span>
                <select value={editForm.academy_id || ''} onChange={(e) => setEditForm({ ...editForm, academy_id: e.target.value })} className="w-full bg-[#0E0E0E] border border-white/[0.12] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#CCFF00]">
                  {academies.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            )}
            {editForm.role === 'gym_admin' && academies.length > 1 && (
              <fieldset className="space-y-1.5">
                <legend className="text-xs font-semibold text-[#B8B8BE]">Outras unidades do mesmo dono <span className="text-[#8E8E93] font-normal">(plano Olympus)</span></legend>
                <div className="max-h-36 overflow-y-auto space-y-1 rounded-xl border border-white/[0.08] bg-[#0E0E0E] p-2">
                  {academies
                    .filter((a) => a.id !== editForm.academy_id)
                    .map((a) => {
                      const on = (editForm.academy_ids || []).includes(a.id);
                      return (
                        <label key={a.id} className="flex items-center gap-2 text-xs text-white cursor-pointer">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              setEditForm({ ...editForm, academy_ids: on ? editForm.academy_ids.filter((x) => x !== a.id) : [...(editForm.academy_ids || []), a.id] })
                            }
                            className="accent-[#CCFF00]"
                          />
                          {a.name}
                        </label>
                      );
                    })}
                </div>
                <p className="text-[11px] text-[#8E8E93]">O diretor troca de unidade pelo menu do painel, com o mesmo login.</p>
              </fieldset>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="ms-btn-ghost">Cancelar</button>
              <button type="submit" className="ms-btn-primary">Salvar</button>
            </div>
          </form>
        </div>
      )}

      {/* Senha nova: mostrada uma vez */}
      {newSecret && (
        <div role="dialog" aria-modal="true" aria-labelledby="secret-title" className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="ms-card w-full max-w-sm p-6 space-y-4">
            <h3 id="secret-title" className="text-lg font-bold text-white">Senha de {newSecret.name.split(' (')[0]}</h3>
            <p className="text-xs text-[#8E8E93]">Copie e envie para a pessoa. Por segurança ela não aparece de novo.</p>
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-[#0E0E0E] p-3">
              <code className="flex-1 text-base text-[#CCFF00] tracking-wider">{newSecret.password}</code>
              <button
                type="button"
                className="ms-btn-ghost !h-9 text-xs"
                onClick={() => {
                  navigator.clipboard?.writeText(newSecret.password);
                  setCopied(true);
                }}
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copied ? 'Copiada' : 'Copiar'}
              </button>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setNewSecret(null)} className="ms-btn-primary">Pronto</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

