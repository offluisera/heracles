import React, { useState } from 'react';
import {
  Dumbbell,
  Plus,
  Search,
  Trash2,
  Copy,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react';
import ConfirmDialog from './components/ConfirmDialog';
import ExerciseAnimation from '../../components/motion/ExerciseAnimation';
import { MUSCLE_GROUPS, normalizeExerciseName } from '../../lib/exerciseCatalog';
import { missingCatalogItems } from '../../context/HeraclesContext';


export default function CatalogPage({
  exercises = [],
  templates = [],
  academies = [],
  onAddExercise,
  onRemoveExercise,
  onDuplicateTemplate,
  onCompleteCatalog,
}) {
  const missingCount = missingCatalogItems(exercises || []).length;
  const [completing, setCompleting] = useState(false);
  const complete = async () => {
    setCompleting(true);
    try {
      await onCompleteCatalog();
    } finally {
      setCompleting(false);
    }
  };
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseMuscle, setNewExerciseMuscle] = useState(MUSCLE_GROUPS[0]);
  const [exerciseToDelete, setExerciseToDelete] = useState(null);
  const [preview, setPreview] = useState(null);

  // Modal para clonar template para academia
  const [showCloneModal, setShowCloneModal] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState(
    templates[0]?.id || ''
  );
  const [targetAcademyId, setTargetAcademyId] = useState(
    academies[0]?.id || ''
  );

  const filteredExercises = (exercises || []).filter((ex) => {
    const matchesMuscle =
      muscleFilter === 'all' || ex.muscle_group === muscleFilter;
    const matchesSearch =
      !search.trim() ||
      normalizeExerciseName(ex.name).includes(normalizeExerciseName(search));
    return matchesMuscle && matchesSearch;
  });

  const handleCreateExercise = async (e) => {
    e.preventDefault();
    if (!newExerciseName.trim()) return;
    await onAddExercise({
      name: newExerciseName.trim(),
      muscle_group: newExerciseMuscle,
    });
    setNewExerciseName('');
  };

  const handleCloneTemplate = async (e) => {
    e.preventDefault();
    if (!selectedTemplateId || !targetAcademyId) return;
    await onDuplicateTemplate(selectedTemplateId, targetAcademyId);
    setShowCloneModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Topo: Template Global para Unidades */}
      <section className="bg-[#161616] border border-white/[0.08] p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#CCFF00]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Templates Globais de Ficha ({(templates || []).length})
            </h2>
          </div>
          <p className="text-xs text-[#8E8E93] mt-1">
            Distribua protocolos biomecânicos validados para as unidades parceiras do SaaS.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCloneModal(true)}
          className="btn-tactile px-3.5 py-2 bg-[#1F1F1F] hover:bg-white/10 text-white border border-white/[0.08] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
        >
          <Copy className="w-4 h-4 text-[#CCFF00]" />
          <span>Distribuir Template para Unidade</span>
        </button>
      </section>

      {/* Catálogo de Exercícios */}
      <section className="bg-[#161616] border border-white/[0.08] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
              Biblioteca Biomecânica Global ({(exercises || []).length} movimentos)
            </h2>
            <p className="text-xs text-[#8E8E93] mt-0.5">
              Exercícios sincronizados com todas as academias da rede.
            </p>
            {onCompleteCatalog && missingCount > 0 && (
              <button
                type="button"
                onClick={complete}
                disabled={completing}
                className="mt-2 px-3 py-1.5 bg-[#CCFF00]/10 border border-[#CCFF00]/40 text-[#CCFF00] hover:bg-[#CCFF00]/20 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {completing ? 'Adicionando…' : `Completar com a biblioteca padrão (+${missingCount} exercícios)`}
              </button>
            )}
          </div>

          {/* Form inline para adicionar novo movimento */}
          <form
            onSubmit={handleCreateExercise}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              required
              value={newExerciseName}
              onChange={(e) => setNewExerciseName(e.target.value)}
              placeholder="Nome do novo exercício..."
              className="bg-[#101010] border border-white/[0.1] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#CCFF00] w-64"
            />
            <select
              value={newExerciseMuscle}
              onChange={(e) => setNewExerciseMuscle(e.target.value)}
              className="bg-[#101010] border border-white/[0.1] px-2.5 py-1.5 text-xs text-white focus:outline-none"
            >
              {MUSCLE_GROUPS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#CCFF00] hover:bg-[#B8E600] text-[#101010] text-xs font-extrabold uppercase tracking-wider"
            >
              Adicionar
            </button>
          </form>
        </div>

        {/* Filtros por Grupo Muscular & Busca */}
        <div className="flex flex-col-reverse lg:flex-row items-stretch lg:items-start justify-between gap-3 pt-3 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMuscleFilter('all')}
              className={`px-3 py-1 text-xs font-semibold whitespace-nowrap border ${
                muscleFilter === 'all'
                  ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]'
                  : 'bg-[#101010] text-[#8E8E93] border-white/[0.08] hover:text-white'
              }`}
            >
              Todos ({(exercises || []).length})
            </button>
            {MUSCLE_GROUPS.map((group) => {
              const count = (exercises || []).filter((e) => e.muscle_group === group).length;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setMuscleFilter(group)}
                  className={`px-3 py-1 text-xs font-semibold whitespace-nowrap border ${
                    muscleFilter === group
                      ? 'bg-[#CCFF00] text-[#101010] border-[#CCFF00]'
                      : 'bg-[#101010] text-[#8E8E93] border-white/[0.08] hover:text-white'
                  }`}
                >
                  {group} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-56 shrink-0">
            <Search className="w-3.5 h-3.5 text-[#8E8E93] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar exercício..."
              className="w-full bg-[#101010] border border-white/[0.1] pl-8 pr-3 py-1 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
            />
          </div>
        </div>

        {/* Grid de Exercícios */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 pt-2">
          {filteredExercises.length === 0 ? (
            <div className="col-span-full py-8 text-center text-xs text-[#8E8E93]">
              Nenhum exercício encontrado para este filtro.
            </div>
          ) : (
            filteredExercises.map((ex) => (
              <CatalogCard key={ex.id} ex={ex} onOpen={() => setPreview(ex)} onDelete={() => setExerciseToDelete(ex)} />
            ))          )}
        </div>
      </section>

      {/* Modal Distribuir Template */}
      {showCloneModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-[#161616] border border-white/[0.12] p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Copy className="w-5 h-5 text-[#CCFF00]" />
                <h3 className="font-bold text-white text-base">
                  Distribuir Template Global
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCloneModal(false)}
                className="p-1 text-[#8E8E93] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCloneTemplate} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-white/80">
                  Template de Ficha de Origem
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.sheet_name || tpl.title || tpl.id} ({tpl.goal || 'Geral'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-white/80">
                  Academia Destino
                </label>
                <select
                  value={targetAcademyId}
                  onChange={(e) => setTargetAcademyId(e.target.value)}
                  className="w-full bg-[#101010] border border-white/[0.15] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                >
                  {academies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.city_state})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setShowCloneModal(false)}
                  className="px-4 py-2 font-bold uppercase tracking-wider text-white/80 hover:text-white bg-[#1F1F1F] border border-white/[0.08]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-extrabold uppercase tracking-wider bg-[#CCFF00] text-[#101010] hover:bg-[#B8E600]"
                >
                  Clonar para Unidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Prévia grande da animação */}
      {preview && (
        <div role="dialog" aria-modal="true" aria-label={preview.name} className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setPreview(null)}>
          <div className="w-full max-w-md bg-[#161616] border border-white/[0.12] rounded-3xl p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-white text-base leading-snug">{preview.name}</h3>
                <p className="text-[11px] text-[#8E8E93] uppercase font-mono mt-0.5">{preview.muscle_group}</p>
              </div>
              <button type="button" onClick={() => setPreview(null)} aria-label="Fechar" className="p-1 text-[#8E8E93] hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <ExerciseAnimation name={preview.name} muscleGroup={preview.muscle_group} />
          </div>
        </div>
      )}

      {/* Confirmação de Remoção de Exercício */}
      <ConfirmDialog
        isOpen={Boolean(exerciseToDelete)}
        onClose={() => setExerciseToDelete(null)}
        onConfirm={() => {
          if (exerciseToDelete) onRemoveExercise(exerciseToDelete.id);
        }}
        title={`Remover ${exerciseToDelete?.name}?`}
        description="Esta ação removerá este movimento da biblioteca padrão do sistema."
        confirmButtonText="Remover Exercício"
        isDanger={true}
      />
    </div>
  );
}


// cartão do exercício: miniatura parada; anima com o mouse em cima (ou foco); clique abre a prévia grande
function CatalogCard({ ex, onOpen, onDelete }) {
  const [live, setLive] = useState(false);
  return (
    <div
      className="group relative bg-[#101010] border border-white/[0.06] hover:border-[#CCFF00]/40 rounded-2xl overflow-hidden transition-colors [content-visibility:auto] [contain-intrinsic-size:220px]"
      onMouseEnter={() => setLive(true)}
      onMouseLeave={() => setLive(false)}
    >
      <button type="button" onClick={onOpen} onFocus={() => setLive(true)} onBlur={() => setLive(false)} className="block w-full text-left" aria-label={`Ver animação: ${ex.name}`}>
        <ExerciseAnimation name={ex.name} muscleGroup={ex.muscle_group} compact autoPlay={live} freezeAt={live ? undefined : 0.45} className="!rounded-none !border-0" />
        <div className="p-2.5">
          <div className="font-semibold text-white text-xs leading-snug line-clamp-2">{ex.name}</div>
          <div className="text-[10px] text-[#8E8E93] uppercase font-mono mt-0.5">{ex.muscle_group}</div>
        </div>
      </button>
      <button
        type="button"
        onClick={onDelete}
        className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-black/60 text-[#8E8E93] hover:text-[#EF4444] sm:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
        title="Remover exercício do catálogo"
        aria-label={`Remover ${ex.name}`}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
