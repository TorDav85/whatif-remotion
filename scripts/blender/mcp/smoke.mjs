import assert from 'node:assert/strict';
import {execFile, spawn} from 'node:child_process';
import {mkdir, mkdtemp, readFile} from 'node:fs/promises';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const parent = path.join(root, 'out/horizon');
await mkdir(parent, {recursive: true});
const folder = await mkdtemp(path.join(parent, 'blender-mcp-'));
const blend = path.relative(root, path.join(folder, 'cube.blend'));
const blender = process.env.BLENDER_BIN || path.join(process.env.ProgramFiles || 'C:/Program Files', 'Blender Foundation', 'Blender 5.2', 'blender.exe');
await promisify(execFile)(blender, ['--background', '--factory-startup', '--disable-autoexec',
  '--python-exit-code', '1', '--python-expr', 'import bpy,sys; bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])',
  '--', path.join(root, blend)], {windowsHide: true});
const child = spawn(process.execPath, [fileURLToPath(new URL('server.mjs', import.meta.url))], {stdio: ['pipe', 'pipe', 'inherit'], windowsHide: true});
const reader = createInterface({input: child.stdout})[Symbol.asyncIterator]();
let sequence = 0;
async function rpc(method, params) {
  const id = ++sequence;
  child.stdin.write(JSON.stringify({jsonrpc: '2.0', id, method, params}) + '\n');
  const reply = JSON.parse((await reader.next()).value);
  assert.equal(reply.id, id);
  assert.ok(reply.result, JSON.stringify(reply));
  return reply.result;
}
const call = (name, args) => rpc('tools/call', {name, arguments: args});
try {
  assert.equal((await rpc('initialize', {protocolVersion: '2025-03-26'})).protocolVersion, '2025-03-26');
  child.stdin.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  assert.equal((await rpc('tools/list', {})).tools.length, 3);
  const inspection = await call('blender_inspect_scene', {blend});
  assert.ok(!inspection.isError, inspection.content[0].text);
  const scene = JSON.parse(inspection.content[0].text);
  assert.equal(scene.vertices, 8);
  assert.equal(scene.faces, 6);
  assert.equal(scene.activeCamera, 'Camera');
  for (const [tool, filename, magic] of [
    ['blender_render_preview', 'cube.png', '89504e470d0a1a0a'],
    ['blender_export_glb', 'cube.glb', '676c5446'],
  ]) {
    const output = path.relative(root, path.join(folder, filename));
    const result = await call(tool, {blend, output});
    assert.ok(!result.isError, result.content[0].text);
    const buffer = await readFile(path.join(root, output));
    assert.equal(buffer.subarray(0, magic.length / 2).toString('hex'), magic);
    assert.equal((await call(tool, {blend, output})).isError, true);
  }
  assert.equal((await call('blender_inspect_scene', {blend: '../outside.blend'})).isError, true);
  console.log('MCP smoke test passed:', folder);
} finally {
  child.stdin.end();
}
