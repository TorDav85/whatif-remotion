import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {brief, readStory, schema, targets} from './story.mjs';
import {ruleOf} from './montage.mjs';

const ollama = 'http://127.0.0.1:11434/api/';
const model = 'qwen3.5:4b';
const paths = {
  '/': 'index.html',
  '/studio.css': 'studio.css',
  '/app.mjs': 'app.mjs',
  '/story.mjs': 'story.mjs',
  '/suspense.mjs': 'suspense.mjs',
  '/histoires.mjs': 'histoires.mjs',
  '/episodes.mjs': 'episodes.mjs',
  '/montage.mjs': 'montage.mjs',
  '/duo.webp': 'duo.webp',
  '/zip.js': '../../node_modules/fflate/esm/browser.js',
  '/poppins.ttf': '../../public/blocs/polices/Poppins-Bold.ttf',
};
const types = {mjs: 'text/javascript', js: 'text/javascript', html: 'text/html', css: 'text/css', webp: 'image/webp', ttf: 'font/ttf'};

async function writeEpisode(req, res, fetcher) {
  let raw = '';
  req.setEncoding('utf8');
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 4096) throw Error('Idée trop longue.');
  }
  const {rule, seconds, twist, tone = 'classic'} = JSON.parse(raw);
  if (
    !['classic', 'suspense'].includes(tone) ||
    !(tone === 'suspense' ? [45, 80, 160] : [45, 80]).includes(seconds) ||
    typeof rule !== 'string' ||
    rule.length > 300 ||
    typeof twist !== 'string' ||
    twist.length > 500
  )
    throw Error('Paramètres invalides.');
  const settings = {rule: ruleOf(rule), seconds, twist, tone};
  const stop = new AbortController();
  res.on('close', () => stop.abort());
  const signal = AbortSignal.any([stop.signal, AbortSignal.timeout(900000)]);
  const stream = await fetcher(ollama + 'generate', {
    method: 'POST',
    signal,
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      model,
      stream: true,
      think: false,
      prompt: brief(settings),
      format: schema(seconds, tone),
      options: {temperature: 0.85, num_predict: seconds === 160 ? 4000 : 2600, num_ctx: seconds === 160 ? 6144 : 4096},
    }),
  });
  if (!stream.ok) throw Error('Qwen indisponible. Vérifie que le modèle qwen3.5:4b est installé dans Ollama.');
  let buffer = '',
    answer = '',
    previous = 0;
  for await (const data of stream.body.pipeThrough(new TextDecoderStream())) {
    buffer += data;
    const rows = buffer.split('\n');
    buffer = rows.pop();
    for (const row of rows.filter(Boolean)) {
      const message = JSON.parse(row);
      if (message.error) throw Error('Ollama a interrompu la génération.');
      answer += message.response || '';
      if (message.done) {
        if (message.done_reason === 'length') throw Error('Réponse trop longue. Essaie une consigne plus courte.');
        const parts = readStory(JSON.parse(answer), settings.rule, tone);
        res.end(JSON.stringify({parts}) + '\n');
        return;
      }
    }
    const progress = Math.min(targets[seconds].length, (answer.match(/"lignes"\s*:/g) || []).length);
    if (progress > previous) {
      res.write(JSON.stringify({progress}) + '\n');
      previous = progress;
    }
  }
  throw Error('La réponse de Qwen a été interrompue.');
}
export function studio(fetcher = fetch) {
  return createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
    res.setHeader('Cache-Control', 'no-store');
    const host = '127.0.0.1:' + req.socket.localPort;
    if (req.headers.host !== host || (req.headers.origin && req.headers.origin !== 'http://' + host)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if (req.method === 'GET' && Object.hasOwn(paths, req.url)) {
        const file = paths[req.url],
          body = await readFile(new URL(file, import.meta.url));
        res.setHeader('Content-Type', types[file.split('.').pop()]);
        res.end(body);
        return;
      }
      if (req.method === 'GET' && req.url === '/status') {
        let ready = false;
        try {
          const r = await fetcher(ollama + 'tags', {signal: AbortSignal.timeout(4000)});
          ready = (await r.json()).models.some((m) => m.name === model);
        } catch {}
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ready}));
        return;
      }
      if (req.method === 'POST' && req.url === '/generate' && req.headers['content-type'] === 'application/json') {
        res.setHeader('Content-Type', 'application/x-ndjson');
        await writeEpisode(req, res, fetcher);
        return;
      }
      res.writeHead(404).end();
    } catch (error) {
      if (res.destroyed) return;
      if (!res.headersSent) res.statusCode = 400;
      const message =
        error.name === 'TimeoutError'
          ? 'Délai dépassé. Essaie le format court.'
          : error instanceof SyntaxError
            ? 'Réponse illisible. Relance la génération.'
            : error instanceof TypeError
              ? 'Lance Ollama avec qwen3.5:4b pour écrire une idée libre.'
              : error.message;
      res.end(JSON.stringify({error: message}) + '\n');
    }
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = studio();
  const url = 'http://127.0.0.1:4317';
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error('Port occupé. Vérifie si le studio est déjà ouvert sur ' + url);
    process.exitCode = 1;
  });
  server.listen(4317, '127.0.0.1', async () => {
    console.log('Brainrot Studio → ' + url + '   (Ctrl+C pour quitter)');
    if (process.argv.includes('--open')) {
      const {spawn} = await import('node:child_process');
      spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], {windowsHide: true, stdio: 'ignore'}).unref();
    }
  });
}
