// Token radar: score the sealed snapshot and lay out the entry.
//
// Reads the DefiLlama snapshot (default /input, or --input), ranks the
// pre-token protocols with the fitted model in lib/model.ts, and writes
// the board, the dashboard data, the screenshots and the dossier into
// the output directory (default /output, or MAKEFUN_OUTPUT_DIR).
// Node 22, standard library only; the dashboard it ships is static.

import { copyFileSync as copyOne, existsSync as exists, mkdirSync as mkdir, readFileSync as readText, readdirSync as listDir, statSync as stat, writeFileSync as writeText } from 'node:fs';
import { join as joinPath } from 'node:path';
import { fileURLToPath as urlToPath } from 'node:url';
import {
  boardIssue as checkBoard,
  buildRadar as scoreSnapshot,
  dataScript as renderData,
  parseSnapshot as readSnapshot,
} from './lib/model.ts';
import { buildDossier as buildSummary } from './vendor/makefun-board.ts';

const repoDir = urlToPath(new URL('.', import.meta.url));

// Caps the grader enforces on the output: the text cap shapes the
// dossier's bytes, the rest refuse outright.
const TEXT_LIMIT = 65_536;
const SHOT_LIMIT = { max: 4, max_bytes: 524_288 };
const SHOT_NAME = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/;

// Read a --flag from argv, in `--flag value` or `--flag=value` form.
function flagValue(flag: string, fallback: string): string {
  const marker = `--${flag}`;
  const slot = process.argv.indexOf(marker);
  if (slot >= 0 && slot + 1 < process.argv.length) return process.argv[slot + 1]!;
  const joined = process.argv.find((item) => item.startsWith(`${marker}=`));
  if (joined !== undefined) return joined.slice(marker.length + 1);
  return fallback;
}

function fail(message: string, code: number): never {
  process.stderr.write(message);
  process.exit(code);
}

const inputGiven = flagValue('input', '/input');
const snapshotPath = inputGiven.endsWith('.json') ? inputGiven : joinPath(inputGiven, 'snapshot.json');
if (!exists(snapshotPath)) {
  fail(`token radar: no snapshot at ${snapshotPath}: pass --input <snapshot.json|directory> or mount the sealed /input\n`, 2);
}
const outDir = flagValue('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const snapshot = readSnapshot(readText(snapshotPath, 'utf8'));
const { board, radar } = scoreSnapshot(snapshot);
const problem = checkBoard(board, snapshot);
if (problem !== null) {
  fail(`token radar: the model wrote a board the gate refuses: ${problem}\n`, 1);
}

mkdir(outDir, { recursive: true });
writeText(joinPath(outDir, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeText(joinPath(outDir, 'data.js'), renderData(radar));

// Copy a directory's regular files into `dest`, skipping dotfiles,
// and return the names copied.
function copyDir(from: string, dest: string): string[] {
  if (!exists(from)) return [];
  mkdir(dest, { recursive: true });
  const names: string[] = [];
  for (const name of listDir(from)) {
    if (name.startsWith('.')) continue;
    const source = joinPath(from, name);
    if (!stat(source).isFile()) continue;
    copyOne(source, joinPath(dest, name));
    names.push(name);
  }
  return names;
}

copyDir(joinPath(repoDir, 'dashboard'), joinPath(outDir, 'dashboard'));
const shots = copyDir(joinPath(repoDir, 'screenshots'), joinPath(outDir, 'screenshots'));
if (shots.length < 3) {
  fail(`token radar: screenshots/ holds ${shots.length} image${shots.length === 1 ? '' : 's'}: hand in 3, the board, a detail view and a filtered view\n`, 1);
}
for (const name of shots) {
  if (!SHOT_NAME.test(name)) {
    fail(`token radar: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters\n`, 1);
  }
}

// The dossier goes last: the scorer rebuilds it from this output and
// compares the bytes.
writeText(joinPath(outDir, 'dossier.json'), buildSummary(outDir, { text_max_bytes: TEXT_LIMIT, screenshots: SHOT_LIMIT, dashboard: { max_files: 400, max_bytes: 4_194_304 } }));

process.stdout.write(`token radar: ${snapshot.protocols.length} protocols, ${snapshot.watchlist.length} on the watchlist, ${board.length} rows scored (${radar.early_size} early, ${radar.live_size} live set aside)\n`);
process.stdout.write(`token radar: wrote ${joinPath(outDir, 'board.json')}, ${joinPath(outDir, 'data.js')}, ${joinPath(outDir, 'dashboard')} (3 files), ${joinPath(outDir, 'screenshots')} (${shots.length} images) and ${joinPath(outDir, 'dossier.json')}\n`);
