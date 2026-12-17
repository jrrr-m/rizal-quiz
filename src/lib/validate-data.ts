// Schema and integrity validator for registered quiz modules and items.
import type { QuizCategory, QuizModule } from '@/types/quiz';

const VALID_CATEGORIES = new Set<QuizCategory>(['term', 'person', 'law_event']);

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  summary: {
    moduleCount: number;
    totalItems: number;
    totalFigures: number;
    byModule: Array<{ code: string; title: string; items: number; figures: number }>;
  };
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

export function validateModules(modules: readonly QuizModule[]): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenModuleIds = new Set<number>();
  const seenModuleCodes = new Set<string>();
  const seenModuleSlugs = new Set<string>();
  const seenItemIds = new Set<string>();

  let totalItems = 0;
  let totalFigures = 0;
  const byModule: ValidationResult['summary']['byModule'] = [];

  if (modules.length === 0) {
    errors.push('Module registry is empty; at least one QuizModule must be registered.');
  }

  for (const mod of modules) {
    if (!Number.isInteger(mod.id) || mod.id <= 0) {
      errors.push(`Module "${mod.title || mod.code}" has invalid numeric id: ${String(mod.id)}`);
    } else if (seenModuleIds.has(mod.id)) {
      errors.push(`Duplicate module id detected: ${mod.id}`);
    } else {
      seenModuleIds.add(mod.id);
    }

    if (!isNonEmptyString(mod.code)) {
      errors.push(`Module ${mod.id} is missing a non-empty code.`);
    } else if (seenModuleCodes.has(mod.code)) {
      errors.push(`Duplicate module code detected: "${mod.code}"`);
    } else {
      seenModuleCodes.add(mod.code);
    }

    if (!isNonEmptyString(mod.slug)) {
      errors.push(`Module ${mod.id} is missing a non-empty slug.`);
    } else if (seenModuleSlugs.has(mod.slug)) {
      errors.push(`Duplicate module slug detected: "${mod.slug}"`);
    } else {
      seenModuleSlugs.add(mod.slug);
    }

    if (!isNonEmptyString(mod.shortTitle)) {
      errors.push(`Module ${mod.code || mod.id} is missing shortTitle.`);
    }
    if (!isNonEmptyString(mod.title)) {
      errors.push(`Module ${mod.code || mod.id} is missing title.`);
    }

    if (!Array.isArray(mod.items) || mod.items.length === 0) {
      errors.push(`Module ${mod.code || mod.id} has no items.`);
      continue;
    }

    let modFigures = 0;
    for (const item of mod.items) {
      totalItems++;
      if (!isNonEmptyString(item.id)) {
        errors.push(`Module ${mod.code} contains an item with an empty id.`);
      } else if (seenItemIds.has(item.id)) {
        errors.push(`Duplicate item id detected: "${item.id}"`);
      } else {
        seenItemIds.add(item.id);
      }

      if (item.moduleId !== mod.id) {
        errors.push(
          `Item "${item.id}" has moduleId=${item.moduleId} inside module ${mod.id} (${mod.code}).`
        );
      }

      if (!VALID_CATEGORIES.has(item.category)) {
        errors.push(`Item "${item.id}" has invalid category "${String(item.category)}".`);
      }

      if (typeof item.isFigure !== 'boolean') {
        errors.push(`Item "${item.id}" must define boolean isFigure.`);
      } else {
        if (item.isFigure !== (item.category === 'person')) {
          errors.push(
            `Item "${item.id}" has mismatched isFigure=${String(item.isFigure)} for category "${item.category}".`
          );
        }
        if (item.isFigure) {
          modFigures++;
          totalFigures++;
        }
      }

      const requiredStrings: ReadonlyArray<
        'label' | 'clue' | 'answer' | 'explain' | 'matchLeft' | 'matchRight'
      > = ['label', 'clue', 'answer', 'explain', 'matchLeft', 'matchRight'];
      for (const field of requiredStrings) {
        if (!isNonEmptyString(item[field])) {
          errors.push(`Item "${item.id}" is missing required non-empty field "${field}".`);
        }
      }

      if (!Array.isArray(item.aliases) || item.aliases.length === 0) {
        errors.push(`Item "${item.id}" must include at least one entry in aliases.`);
      } else {
        const aliasList: readonly unknown[] = item.aliases;
        if (aliasList.some((a) => !isNonEmptyString(a))) {
          errors.push(`Item "${item.id}" contains an empty or non-string alias.`);
        }
      }
    }

    byModule.push({
      code: mod.code,
      title: mod.title,
      items: mod.items.length,
      figures: modFigures,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    summary: {
      moduleCount: modules.length,
      totalItems,
      totalFigures,
      byModule,
    },
  };
}
