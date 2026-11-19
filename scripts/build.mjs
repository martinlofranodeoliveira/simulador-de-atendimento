/** Closed, dependency-free static staging. Never runs the simulation engine. */
import {readFile, writeFile, mkdir, lstat, realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname, resolve, relative} from 'node:path';
import {createHash} from 'node:crypto';

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const args = process.argv.slice(2);
if (args.length !== 0 && !(args.length === 2 && args[0] === '--output' && args[1] === '/tmp/atendimento-dist')) {
  throw new Error('Use no arguments, or exactly --output /tmp/atendimento-dist inside the isolated check.');
}
const base = args.length === 0 ? root : await realpath('/tmp');
if (args.length !== 0 && base !== '/tmp') throw new Error('Temporary build root refused.');
const output = args.length === 0 ? resolve(root, 'dist') : '/tmp/atendimento-dist';
const paths = ['index.html', 'styles.css', 'src/app.js', 'src/engine.js', 'src/scenario.js', 'assets/favicon.svg', 'assets/Lato-Regular.ttf', 'assets/Lato-Bold.ttf', 'assets/OFL-Lato.txt', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'examples/atendimento-ficticio.json', 'examples/vazio.json'];

async function safeDirectory(path) {
  if (path !== base && (relative(base, path).startsWith('..') || !path.startsWith(`${base}/`))) throw new Error('Destination outside closed build root.');
  if (path === base) return;
  await safeDirectory(dirname(path));
  try {
    const stat = await lstat(path);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Destination directory refused.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await mkdir(path, {mode: 0o755});
  }
}

async function regular(path) {
  const stat = await lstat(path);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) throw new Error('Source or destination refused.');
}

await safeDirectory(output);
const hashes = {};
for (const name of paths) {
  const source = resolve(root, name);
  const target = resolve(output, name);
  const sourceParent = await realpath(dirname(source));
  if (sourceParent !== dirname(source)) throw new Error('Source directory symlink refused.');
  await regular(source);
  await safeDirectory(dirname(target));
  try { await regular(target); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  const bytes = await readFile(source);
  await writeFile(target, bytes, {mode: 0o644});
  hashes[name] = createHash('sha256').update(bytes).digest('hex');
}
const provenance = resolve(output, 'build-manifest.json');
try { await regular(provenance); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
await writeFile(provenance, `${JSON.stringify({schemaVersion: 1, files: hashes}, null, 2)}\n`, {mode: 0o644});
console.log(`Static build ready: ${paths.length} files, deterministic SHA-256 manifest.`);
