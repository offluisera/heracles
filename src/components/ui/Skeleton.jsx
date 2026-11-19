import React from 'react';

/**
 * Sistema de Skeletons Espelhados (Zero Layout Shift / CLS = 0)
 * Nunca utilizamos spinners circulares genéricos.
 */
export function SkeletonBlock({ className = 'h-6 w-full' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-white/[0.05] border border-white/[0.04] ${className}`}
    />
  );
}

export function KpiStripSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 border border-white/[0.08] bg-[#161616]">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="p-6 border-b md:border-b-0 md:border-r border-white/[0.08] last:border-r-0">
          <SkeletonBlock className="h-3.5 w-28 mb-3" />
          <SkeletonBlock className="h-9 w-40 mb-2" />
          <SkeletonBlock className="h-3 w-36" />
        </div>
      ))}
    </div>
  );
}

export function TableRowsSkeleton({ rows = 6 }) {
  return (
    <div className="divide-y divide-white/[0.07] bg-[#161616] border border-white/[0.08]">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <SkeletonBlock className="h-10 w-10 shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <SkeletonBlock className="h-4 w-48" />
              <SkeletonBlock className="h-3 w-32" />
            </div>
          </div>
          <SkeletonBlock className="h-6 w-24 hidden sm:block" />
          <SkeletonBlock className="h-6 w-28 hidden md:block" />
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-9 w-32" />
            <SkeletonBlock className="h-9 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

