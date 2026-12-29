import {zipSync, strToU8} from './zip.js';
import {episodes, instant} from './episodes.mjs';
import {structure, brief, readStory} from './story.mjs';
import {photo} from './suspense.mjs';
import {bus, course} from './histoires.mjs';
import {clock, compile, files, ruleOf} from './montage.mjs';

const $ = (id) => document.getElementById(id);
const paths = {
  video: 'M5 5h9q2 0 2 2v10q0 2-2 2H5q-3 0-3-3V8q0-3 3-3ZM16 10l6-4v12l-6-4Z',
  history: 'M3 11a9 9 0 1 1 2.5 7M3 4v7h6m3-4v6l4 2',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  script: 'M5 2h10l4 4v16H5Zm9 0v5h5M9 11h6m-6 4h6m-6 4h4',
  sliders: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  dice: 'M3 7 16 2q2-.7 2.7 1.3L22 16q.5 2-1.6 2.7L8 22q-2 .5-2.6-1.5L2 9Q1.5 7.5 3 7ZM7 10h.3m4.7 2h.3m4.7 2h.3',
  time: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
  clap: 'M3 10h18v11H3ZM3 10 2 5l18-3 1 5ZM7 5l3 4m3-5 3 4',
  copy: 'M9 9h12v12H9ZM5 15H3V3h12v2',
  spark: 'M10 4q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9ZM19 2v6m-3-3h6',
  close: 'M5 5l14 14M19 5 5 19',
};
function icon(parent, key) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = `<path d="${paths[key]}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
  parent.prepend(svg);
}
document.querySelectorAll('[data-icon]').forEach((node) => icon(node, node.dataset.icon));
const el = (tag, cls = '', text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};
let tab = 'script',
  draft,
  result,
  abort,
  timer;
const key = 'brainrot.studio.v1';
let drafts = [];
try {
  drafts = JSON.parse(localStorage.getItem(key) || '[]');
} catch {}
function notify(message) {
  $('toast').hidden = false;
  $('toast').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 3200);
}
function save() {
  drafts = [draft, ...drafts.filter((d) => d.id !== draft.id)].slice(0, 20);
  try {
    localStorage.setItem(key, JSON.stringify(drafts));
  } catch {
    notify('Stockage local indisponible. Exporte ton épisode.');
  }
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    notify('Copié dans le presse-papiers');
  } catch {
    notify('Copie impossible. Vérifie les permissions du navigateur.');
  }
}
const hook = (e) => e.rule ?? e.parts[0][0].split('|')[0];
const mysteries = [bus, course, photo];
const library = [...mysteries, ...episodes];
const toneOf = (e) => (mysteries.includes(e) ? 'suspense' : 'classic');
function selected() {
  const item = library.find((e) => hook(e) === ruleOfOrEmpty());
  return item && toneOf(item) === $('tone').value ? item : null;
}
function ruleOfOrEmpty() {
  try {
    return ruleOf($('rule').value);
  } catch {
    return '';
  }
}
function settings() {
  return {
    rule: ruleOf($('rule').value),
    seconds: Number($('form').elements.seconds.value),
    twist: $('twist').value.trim(),
    mode: $('mode').value,
    tone: $('tone').value,
  };
}
function syncMode() {
  const item = selected(),
    fast = Boolean(item && !$('twist').value.trim());
  $('mode').querySelector('[value=instant]').disabled = !fast;
  $('mode').value = fast ? 'instant' : 'ai';
  Array.from($('chips').children).forEach((btn, i) => {
    btn.hidden = toneOf(library[i]) !== $('tone').value;
    btn.classList.toggle('picked', library[i] === item);
  });
  $('long').hidden = $('tone').value !== 'suspense';
  if ($('long').hidden && $('form').elements.seconds.value === '160') $('form').elements.seconds.value = 80;
  $('error').textContent = '';
}
function choose(e) {
  $('tone').value = toneOf(e);
  $('rule').value = hook(e);
  $('twist').value = '';
  syncMode();
}
for (const e of library) {
  const button = el('button', '', e.label);
  button.type = 'button';
  button.onclick = () => choose(e);
  $('chips').append(button);
}
$('shuffle').onclick = () => {
  const choices = library.filter((e) => toneOf(e) === $('tone').value && e !== selected());
  choose(choices[Math.floor(Math.random() * choices.length)]);
};
$('rule').oninput = $('twist').oninput = syncMode;
$('tone').onchange = () => {
  if (!$('twist').value.trim() && library.some((e) => hook(e) === ruleOfOrEmpty()))
    choose($('tone').value === 'suspense' ? bus : episodes[0]);
  else syncMode();
};
$('writing').onclick = () => {
  try {
    copy(brief(settings()));
  } catch (e) {
    $('error').textContent = e.message;
  }
};

const tabs = document.querySelectorAll('[data-tab]');
function switchTab(name) {
  tab = name;
  $('thread').hidden = tab !== 'script' || draft.settings.tone !== 'suspense';
  for (const node of tabs) {
    const active = node.dataset.tab === name;
    node.setAttribute('aria-pressed', String(active));
    $(node.dataset.tab).hidden = !active;
  }
}
$('show-notes').onchange = () => $('script').classList.toggle('with-notes', $('show-notes').checked);
tabs.forEach((node) => (node.onclick = () => switchTab(node.dataset.tab)));
function refresh() {
  try {
    result = compile(draft.parts, draft.settings.tone);
    $('warning').textContent = '';
    $('time').textContent = '≈ ' + clock(Math.round(result.time));
    icon($('time'), 'time');
    $('words').textContent = result.count + ' mots';
    $('plans').textContent = result.plans.length + ' plans';
    $('master').textContent = result.realisation;
    result.sequences.forEach((s, i) => {
      const range = clock(s.start) + ' – ' + clock(s.end);
      $('range' + i).textContent = range;
      $('prompt' + i).textContent = s.prompt;
      $('summary' + i).textContent = range + ' · ' + s.shots.length + ' plans · Voir le prompt';
    });
  } catch (error) {
    result = null;
    $('warning').textContent = error.message;
    $('master').textContent = '';
    $('time').textContent = $('words').textContent = $('plans').textContent = '—';
    draft.parts.forEach((_, i) => {
      $('range' + i).textContent = '';
      $('prompt' + i).textContent = '';
      $('summary' + i).textContent = 'À compléter';
    });
  }
  $('copy').disabled = $('export').disabled = !result;
  document.querySelectorAll('.mini').forEach((button) => (button.disabled = !result));
}
function show(next) {
  draft = next;
  const {rule, twist, seconds, mode} = draft.settings;
  $('tone').value = draft.settings.tone ?? 'classic';
  const beats = structure(draft.settings.tone);
  $('rule').value = rule;
  $('twist').value = twist;
  $('form').elements.seconds.value = seconds;
  syncMode();
  $('mode').value = mode;
  $('script').replaceChildren();
  $('prompts').replaceChildren();
  draft.parts.forEach((part, i) => {
    for (const field of ['text', 'scene']) {
      const script = field === 'text',
        title = beats[i][1];
      const beat = el('article', 'beat'),
        row = el('div', 'row'),
        h = el('h3', '', title);
      h.prepend(el('span', 'num', String(i + 1).padStart(2, '0')));
      row.append(h);
      const area = el('textarea');
      area.value = part[field];
      area.rows = 1;
      area.maxLength = 2200;
      area.setAttribute('aria-label', (script ? 'Voix off' : 'Mise en scène') + ' · ' + title);
      area.oninput = () => {
        part[field] = area.value;
        refresh();
        save();
      };
      beat.append(row, area);
      if (script) {
        const range = el('span', 'range');
        range.id = 'range' + i;
        row.append(range);
        if (draft.settings.tone === 'suspense') {
          const label = el('label', 'intention', i === 7 ? 'Écho final' : 'Question du spectateur');
          const note = el('textarea');
          note.value = part.attente ?? '';
          note.placeholder = i === 7 ? 'Quel détail du début prend un sens nouveau ?' : 'Qu’a-t-on envie de découvrir maintenant ?';
          note.maxLength = 600;
          note.rows = 1;
          note.oninput = () => {
            part.attente = note.value;
            refresh();
            save();
          };
          label.append(note);
          beat.append(label);
        }
      } else {
        const mini = el('button', 'mini', 'Copier');
        icon(mini, 'copy');
        mini.onclick = () => copy(result.sequences[i].prompt);
        row.append(mini);
        const details = el('details'),
          summary = el('summary'),
          pre = el('pre');
        summary.id = 'summary' + i;
        pre.id = 'prompt' + i;
        details.append(summary, pre);
        beat.append(details);
      }
      $(script ? 'script' : 'prompts').append(beat);
    }
  });
  refresh();
  switchTab('script');
  save();
}
function createDraft(config, parts, alternate = false, source) {
  return {id: crypto.randomUUID(), date: new Date().toLocaleString('fr-FR'), settings: config, parts, alternate, source};
}
async function generate(config) {
  abort = new AbortController();
  $('running').hidden = false;
  $('fields').disabled = true;
  $('history').disabled = true;
  $('progress').textContent = 'Qwen écrit en local…';
  const response = await fetch('/generate', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    signal: abort.signal,
    body: JSON.stringify(config),
  });
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';
  while (true) {
    const {value, done} = await reader.read();
    if (done) throw Error('Génération interrompue.');
    buffer += value;
    const rows = buffer.split('\n');
    buffer = rows.pop();
    for (const row of rows.filter(Boolean)) {
      const message = JSON.parse(row);
      if (message.error) throw Error(message.error);
      if (message.parts) return message.parts;
      $('progress').textContent = 'Écriture · séquence ' + message.progress + ' sur 8';
    }
  }
}
$('import').onclick = () => {
  try {
    const config = settings();
    const raw = $('json')
      .value.trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    const parts = readStory(JSON.parse(raw), config.rule, config.tone);
    compile(parts, config.tone);
    show(createDraft(config, parts, false, 'Import'));
    $('json').value = '';
    notify('Épisode importé');
  } catch (error) {
    $('error').textContent = error instanceof SyntaxError ? 'Colle le JSON complet de la réponse.' : error.message;
  }
};
$('cancel').onclick = () => abort?.abort();
$('form').onsubmit = async (event) => {
  event.preventDefault();
  $('error').textContent = '';
  try {
    const config = settings();
    const alternate =
      config.mode === 'instant' &&
      draft.settings.mode === 'instant' &&
      draft.settings.rule === config.rule &&
      draft.settings.seconds === config.seconds &&
      !draft.alternate;
    const parts = config.mode === 'ai' ? await generate(config) : instant(selected(), config.seconds, alternate);
    compile(parts, config.tone);
    show(createDraft(config, parts, alternate));
    notify(config.mode === 'ai' ? 'Brouillon de Qwen à relire' : alternate ? 'Épisode avec une autre chute' : 'Épisode généré');
    if (matchMedia('(max-width:805px)').matches) document.querySelector('.result').scrollIntoView();
  } catch (e) {
    $('error').textContent = e.name === 'AbortError' ? 'Écriture annulée. Ton épisode est conservé.' : e.message;
  } finally {
    abort = null;
    $('running').hidden = true;
    $('fields').disabled = false;
    $('history').disabled = false;
  }
};
$('copy').onclick = () => copy(result[tab]);
$('export').onclick = () => {
  const data = files(result, draft.settings);
  const zip = zipSync(Object.fromEntries(Object.entries(data).map(([name, value]) => [name, strToU8(value)])));
  const link = el('a');
  link.href = URL.createObjectURL(new Blob([zip], {type: 'application/zip'}));
  link.download =
    result.recit.titre
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 88) + '.zip';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
const dialog = document.querySelector('dialog');
$('history').onclick = () => {
  $('drafts').replaceChildren();
  drafts.forEach((entry) => {
    const button = el('button', '', entry.parts[0].text.split('\n')[0] || entry.settings.rule);
    button.append(
      el(
        'small',
        '',
        entry.date + ' · ' + entry.settings.seconds + ' s · ' + (entry.source ?? (entry.settings.mode === 'ai' ? 'Qwen' : 'Studio')),
      ),
    );
    button.onclick = () => {
      dialog.close();
      show(entry);
    };
    $('drafts').append(button);
  });
  dialog.showModal();
};
$('close').onclick = () => dialog.close();
choose(bus);
show(drafts[0] ?? createDraft(settings(), instant(bus, 80)));
fetch('/status')
  .then((r) => r.json())
  .then(({ready}) => {
    $('status').classList.toggle('ready', ready);
    $('status').textContent = ready ? 'Qwen local' : 'Mode instantané';
  })
  .catch(() => {});
