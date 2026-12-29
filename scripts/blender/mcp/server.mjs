import {execFile} from 'node:child_process';
import {constants} from 'node:fs';
import {access, copyFile, lstat, mkdtemp, realpath, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = await realpath(path.resolve(here, '../../..'));
const blender = process.env.BLENDER_BIN || path.join(process.env.ProgramFiles || 'C:/Program Files', 'Blender Foundation', 'Blender 5.2', 'blender.exe');
const definitions = [
  ['blender_inspect_scene', 'Inspect the active scene, cameras and mesh geometry in a project .blend file.'],
  ['blender_render_preview', 'Render a solid-shaded PNG preview up to 960 pixels wide using the scene camera.'],
  ['blender_export_glb', 'Export the active scene to a new binary glTF file.'],
];
const tools = definitions.map(([name, description], index) => {
  const properties = {blend: {type: 'string', description: 'Project-relative .blend path.'}};
  if (index) properties.output = {type: 'string', description: 'New project-relative output path in an existing folder.'};
  return {name, description, inputSchema: {type: 'object', properties, required: Object.keys(properties), additionalProperties: false}};
});

function inside(candidate) {
  const relative = path.relative(root, candidate);
  if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
    throw new Error('Path must be inside the project.');
  }
  return candidate;
}

function projectPath(value, ext) {
  if (typeof value !== 'string' || path.isAbsolute(value) || /[:\x00-\x1f]/.test(value) || path.extname(value).toLowerCase() !== ext) {
    throw new Error('Expected a project-relative ' + ext + ' path.');
  }
  return inside(path.resolve(root, value));
}

async function call(name, args) {
  const definition = tools.find(t => t.name === name);
  if (!definition || !args || typeof args !== 'object' || Object.keys(args).some(key => !Object.hasOwn(definition.inputSchema.properties, key))) {
    throw new Error('Unknown tool or invalid arguments.');
  }
  const input = inside(await realpath(projectPath(args.blend, '.blend')));
  if (!(await lstat(input)).isFile()) throw new Error('Input must be a regular file.');
  const extension = name === 'blender_export_glb' ? '.glb' : '.png';
  let destination;
  if (name !== 'blender_inspect_scene') {
    const requested = projectPath(args.output, extension);
    destination = inside(path.join(await realpath(path.dirname(requested)), path.basename(requested)));
    try {
      await lstat(destination);
      throw new Error('Output already exists.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  await access(blender);
  const temp = await mkdtemp(path.join(tmpdir(), 'whatif-blender-'));
  const rendered = path.join(temp, 'asset' + extension);
  try {
    const {stdout} = await run(blender, ['--background', '--factory-startup', '--disable-autoexec', '--offline-mode',
      '--python-exit-code', '1', '--python', path.join(here, 'worker.py'), '--', name, input, rendered],
    {timeout: 180000, maxBuffer: 8 * 1024 * 1024, windowsHide: true});
    const line = stdout.split(/\r?\n/).findLast(record => record.startsWith('WHATIF_RESULT '));
    if (!line) throw new Error('Blender returned no result.');
    const result = JSON.parse(line.slice('WHATIF_RESULT '.length));
    if (destination) {
      await copyFile(rendered, destination, constants.COPYFILE_EXCL);
      result.output = path.relative(root, destination);
    }
    return result;
  } finally {
    await rm(temp, {recursive: true, force: true});
  }
}

const send = value => process.stdout.write(JSON.stringify(value) + '\n');
const input = createInterface({input: process.stdin, crlfDelay: Infinity});
for await (const line of input) {
  let request;
  try { request = JSON.parse(line); } catch {
    send({jsonrpc: '2.0', id: null, error: {code: -32700, message: 'Parse error'}});
    continue;
  }
  if (!request || !Object.hasOwn(request, 'id')) continue;
  const reply = {jsonrpc: '2.0', id: request.id};
  switch (request.method) {
    case 'initialize': {
      const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
      const version = request.params?.protocolVersion;
      reply.result = {protocolVersion: versions.includes(version) ? version : versions[0], capabilities: {tools: {}}, serverInfo: {name: 'whatif-blender', version: '1.0.0'}};
      break;
    }
    case 'ping': reply.result = {}; break;
    case 'tools/list': reply.result = {tools}; break;
    case 'tools/call':
      try {
        const data = await call(request.params?.name, request.params?.arguments);
        reply.result = {content: [{type: 'text', text: JSON.stringify(data)}]};
      } catch (error) {
        const message = error.stdout?.split(/\r?\n/).findLast(s => /^(RuntimeError|ValueError|OSError):/.test(s)) || error.message;
        reply.result = {isError: true, content: [{type: 'text', text: message.slice(0, 1500)}]};
      }
      break;
    default: reply.error = {code: -32601, message: 'Method not found'};
  }
  send(reply);
}
