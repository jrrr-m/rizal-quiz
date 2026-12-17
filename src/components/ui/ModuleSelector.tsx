// Dynamic segmented module selector supporting All, single module, or multi-module combinations.
'use client';

import React from 'react';
import { MODULES, TOTAL_ITEM_COUNT } from '@/data/modules';
import { isModuleSelected, type ModuleScope, toggleModuleInScope } from '@/lib/scope';
import { ANIMATION_CONFIG } from '@/lib/animation';
import { StaggerItem } from '@/components/ui/MotionPrimitives';

export interface ModuleSelectorProps {
  scope: ModuleScope;
  onChange: (nextScope: ModuleScope) => void;
  label?: string;
  helperText?: string;
}

export function ModuleSelector({
  scope,
  onChange,
  label = 'Module scope',
  helperText = 'Tap one or combine multiple modules',
}: ModuleSelectorProps) {
  const isAll = scope === 'all';

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
        <span className="block text-[12px] leading-4 text-ink-muted">{label}</span>
        <span className="text-[12px] leading-4 text-ink-muted">{helperText}</span>
      </div>
      <div
        className="inline-flex flex-wrap gap-1 p-1 rounded-md bg-surface-raised border border-line max-w-full"
        role="group"
        aria-label={label}
      >
        <button
          type="button"
          onClick={() => onChange('all')}
          aria-pressed={isAll}
          className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-sm border text-[14px] font-medium transition-colors duration-150 ${
            isAll
              ? 'bg-surface text-ink border-line shadow-card btn-primary-highlight'
              : 'bg-transparent text-ink-secondary border-transparent hover:text-ink'
          }`}
        >
          <span>All modules</span>
          <span className="font-mono text-[12px] text-ink-muted tabular">
            {TOTAL_ITEM_COUNT}
          </span>
        </button>

        {MODULES.map((mod, idx) => {
          const active = isModuleSelected(scope, mod.id);
          return (
            <StaggerItem key={mod.id} index={idx} step={ANIMATION_CONFIG.stagger.fast}>
              <button
                type="button"
                onClick={() => onChange(toggleModuleInScope(scope, mod.id))}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 min-h-[44px] sm:min-h-[38px] px-3 py-2 rounded-sm border text-[14px] font-medium transition-[background-color,color,border-color,transform] duration-150 ease-ink active:scale-[0.98] ${
                  active
                    ? 'bg-surface text-ink border-line shadow-card btn-primary-highlight'
                    : 'bg-transparent text-ink-secondary border-transparent hover:text-ink'
                }`}
              >
                <span className="font-mono text-[12px] text-accent">{mod.code}</span>
                <span>{mod.shortTitle}</span>
                <span className="font-mono text-[12px] text-ink-muted tabular">
                  {mod.items.length}
                </span>
              </button>
            </StaggerItem>
          );
        })}
      </div>
    </div>
  );
}
