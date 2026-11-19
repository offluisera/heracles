// Laboratório (só em desenvolvimento): todos os padrões de movimento lado a lado, para conferir.
import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { PATTERNS } from '../lib/motion/patterns';
import ExerciseAnimation from '../components/motion/ExerciseAnimation';
import { patternIdFor } from '../lib/motion/match';
import { buildExerciseCatalog } from '../lib/exerciseCatalog';

// exemplo de nome do catálogo para cada padrão
const SAMPLE_NAME = (() => {
  const out = {};
  buildExerciseCatalog().forEach((e) => {
    const id = patternIdFor(e.name, e.muscle_group);
    if (!out[id]) out[id] = e;
  });
  return out;
})();

export default function MotionLabPage() {
  const [params] = useSearchParams();
  const only = params.get('p');
  const t = params.get('t');
  const ids = Object.keys(PATTERNS).filter((id) => !only || only.split(',').includes(id));
  return (
    <main className="p-4 bg-black min-h-screen">
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {ids.map((id) => {
          const ex = SAMPLE_NAME[id];
          return (
            <div key={id} data-pattern={id} className="space-y-1">
              <ExerciseAnimation name={ex?.name || id} muscleGroup={ex?.muscle_group} compact forcePattern={id} freezeAt={t === null ? undefined : Number(t)} />
              <p className="text-[10px] text-white/70 font-mono">{id}{ex ? '' : ' (sem exercício)'}</p>
            </div>
          );
        })}
      </div>
    </main>
  );
}
