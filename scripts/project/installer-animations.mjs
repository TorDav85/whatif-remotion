// Prépare .claude/kit (skills d'animation de artemnovitckii/claude-animation-skills) pour ce projet sous Windows.
//   npm run animations:installer
// Rien n'est installé hors du projet : FFmpeg vient du .venv, FFprobe de Remotion.
import {spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const kit = path.join(root, '.claude/kit');
const win = process.platform === 'win32';
const run = (cmd, args, cwd = kit) => {
  const r = spawnSync(cmd, args, {cwd, stdio: 'inherit', shell: win});
  if (r.status) throw new Error(`${cmd} ${args.join(' ')} : code ${r.status}`);
};

if (win) {
  const bin = path.join(kit, 'bin');
  mkdirSync(bin, {recursive: true});
  const ff = path.join(root, '.venv/Lib/site-packages/imageio_ffmpeg/binaries');
  const exe = existsSync(ff) && readdirSync(ff).find((f) => /^ffmpeg.*\.exe$/.test(f));
  if (!exe) throw new Error('FFmpeg absent du .venv (paquet imageio-ffmpeg).');
  copyFileSync(path.join(ff, exe), path.join(bin, 'ffmpeg.exe'));
  // FFprobe de Remotion charge ses DLL depuis son propre dossier : on copie l'ensemble.
  const remotion = path.join(root, 'node_modules/@remotion/compositor-win32-x64-msvc');
  for (const f of readdirSync(remotion)) if (f === 'ffprobe.exe' || f.endsWith('.dll')) copyFileSync(path.join(remotion, f), path.join(bin, f));
}
if (!existsSync(path.join(kit, 'node_modules/three'))) run('npm', ['install', '--no-audit', '--no-fund']);
const gsap = path.join(kit, 'vendor/gsap.min.js');
if (!existsSync(gsap)) {
  const res = await fetch('https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js');
  if (!res.ok) throw new Error(`GSAP : HTTP ${res.status}`);
  mkdirSync(path.dirname(gsap), {recursive: true});
  writeFileSync(gsap, Buffer.from(await res.arrayBuffer()));
}
run('npx', ['--yes', 'hyperframes@0.8.34', '--version']);
console.log('Skills d’animation prêts.');
