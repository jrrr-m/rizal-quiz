// CLI script to validate all registered quiz modules before building or deploying.
import { MODULES } from '../src/data/modules';
import { validateModules } from '../src/lib/validate-data';

const result = validateModules(MODULES);

console.log('Module Data Validation Summary:');
for (const mod of result.summary.byModule) {
  console.log(`  - ${mod.code} (${mod.title}): ${mod.items} items, ${mod.figures} figures`);
}
console.log(
  `Total: ${result.summary.moduleCount} modules, ${result.summary.totalItems} items, ${result.summary.totalFigures} figures`
);

if (result.warnings.length > 0) {
  console.warn('\nWarnings:');
  for (const warning of result.warnings) {
    console.warn(`  ! ${warning}`);
  }
}

if (!result.valid) {
  console.error('\nValidation failed with errors:');
  for (const err of result.errors) {
    console.error(`  x ${err}`);
  }
  process.exit(1);
}

console.log('\nValidation passed with 0 errors.');
