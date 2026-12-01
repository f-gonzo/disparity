import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';

const areas = {
  translations: {
    paths: /^(?:src\/(?:app\/|components\/.*\.tsx$|lib\/(?:messages\/|.*(?:locale|label|translat|artwork).*\.ts$))|tests\/translations\.test\.ts$)/,
    inputBytes: 12_000,
    check: 'node --test tests/translations.test.ts',
    review: 'Read changed strings with their English and Italian reference, including placeholders and rendering context. Check meaning, numbers, register and direction. For an inventory change, sample the affected locales and name those reviewed.',
  },
  calculations: {
    paths: /^(?:src\/(?:lib\/(?:wealth-data|fortunes|billionaire-directory|billionaires|share-.*)\.ts$|app\/api\/(?:billionaires|share)\/)|data\/(?:wealth\/|billionaires\/gapminder-)|scripts\/(?:update-(?:wid|equivalence)|wid_percentiles|test_update_wid)\.py$|tests\/(?:contracts|calculation-qa|share-motion)\.test\.ts$)/,
    inputBytes: 16_000,
    check: 'node --test tests/calculation-qa.test.ts && python3 -m unittest discover -s scripts -p test_update_wid.py',
    review: 'Trace the changed formula from inputs and units to the displayed value. Derive a small reference case independently and check sign, boundary, rounding and pinned revision as relevant.',
  },
  sources: {
    paths: /^(?:data\/|docs\/sources\.md$|scripts\/(?:import-|find-|update-|test_source_data|wid_percentiles)|src\/(?:lib\/(?:wealth-data|company-control|billionaire-directory|billionaires|sec.*)\.ts$|app\/api\/filings\/)|tests\/sec-form4\.test\.ts$|\.github\/workflows\/update-wid\.yml$)/,
    inputBytes: 12_000,
    check: 'python3 -m unittest discover -s scripts',
    review: 'Compare a targeted sample with a primary source. Record URL, version or observation date, series or record, units and comparison results. If the source is inaccessible, say which claims remain unverified.',
  },
  ui: {
    paths: /^(?:src\/(?:app\/|components\/)|public\/(?:fonts|portraits)\/|tests\/e2e\/|(?:playwright|next)\.config\.ts$)/,
    inputBytes: 12_000,
    check: 'pnpm test:e2e tests/e2e/usability.spec.ts',
    review: 'Test the changed flow on desktop and on a touch viewport. Check layout, legibility, keyboard focus, reduced motion and errors. Inspect one screenshot per affected viewport and keep screenshots as artifacts.',
  },
};

const shared = /^(?:package\.json|pnpm-lock\.yaml|\.github\/workflows\/ci\.yml)$/;
const bulk = /^(?:data\/|public\/|src\/lib\/messages\/|pnpm-lock\.yaml$)/;
const maxPaths = 12;

function git(args, maxBuffer = 1024 * 1024) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer }).trimEnd();
}

function getBase(requested) {
  if (requested) return git(['rev-parse', '--verify', '--end-of-options', `${requested}^{commit}`]);
  try {
    return git(['merge-base', 'HEAD', 'origin/main']);
  } catch {
    return git(['rev-parse', 'HEAD']);
  }
}

function changedPaths(base) {
  const files = [
    ...git(['diff', '--no-renames', '--name-only', '-z', base, '--']).split('\0'),
    ...git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
  ];
  return [...new Set(files.filter(Boolean))].sort();
}

function matches(area, path) {
  if (area.paths.test(path) || shared.test(path)) return true;
  return path.startsWith('src/lib/') && !Object.values(areas).some(other => other.paths.test(path));
}

function shortenPath(path) {
  return Buffer.byteLength(JSON.stringify(path)) > 200 ? `${path.slice(0, 30)}...` : path;
}

function addPatches(brief, base) {
  brief.patches = [];
  brief.pathsWithoutPatch = [...brief.paths];
  for (const path of brief.paths) {
    if (bulk.test(path) || path.endsWith('...')) continue;
    const available = brief.inputBytes - Buffer.byteLength(JSON.stringify(brief)) - 1;
    if (available <= 0) break;
    let patch;
    try {
      patch = git(['--literal-pathspecs', 'diff', '--no-ext-diff', '--no-textconv', '--unified=2', base, '--', path], available);
    } catch (error) {
      if (error.code === 'ENOBUFS') continue;
      throw error;
    }
    if (!patch) continue;
    brief.patches.push({ path, patch });
    if (Buffer.byteLength(JSON.stringify(brief)) + 1 > brief.inputBytes) {
      brief.patches.pop();
    } else {
      brief.pathsWithoutPatch = brief.pathsWithoutPatch.filter(item => item !== path);
    }
  }
}

try {
  const { values } = parseArgs({ options: {
    base: { type: 'string' },
    area: { type: 'string' },
    all: { type: 'boolean' },
    brief: { type: 'boolean' },
    help: { type: 'boolean' },
  } });

  if (values.help) {
    console.log('Usage: pnpm qa:plan [--base <git ref>] [--area translations|calculations|sources|ui] [--all] [--brief]');
    process.exit(0);
  }
  if (values.area && !Object.hasOwn(areas, values.area)) throw new Error(`Unknown QA area: ${values.area}`);
  if (values.brief && !values.area) throw new Error('--brief requires --area');

  const base = getBase(values.base);
  const files = changedPaths(base);
  const reviews = Object.entries(areas).flatMap(([name, area]) => {
    if (values.area && values.area !== name) return [];
    const paths = files.filter(path => matches(area, path));
    if (!paths.length && !values.all) return [];
    return [{
      area: name,
      scope: values.all ? 'baseline audit' : 'changed files',
      paths: paths.slice(0, maxPaths).map(shortenPath),
      omittedPaths: Math.max(0, paths.length - maxPaths),
      check: area.check,
      review: area.review,
      inputBytes: area.inputBytes,
      reportWords: 180,
      maxFindings: 3,
    }];
  });

  if (values.brief && reviews.length) {
    const brief = { base, ...reviews[0] };
    addPatches(brief, base);
    console.log(JSON.stringify(brief));
  } else {
    console.log(JSON.stringify({ base, changedFiles: files.length, reviews }, null, 2));
  }
} catch (error) {
  const detail = error.stderr?.trim() || error.message;
  console.error(`QA plan: ${detail}`);
  process.exitCode = 1;
}
