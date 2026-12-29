import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {episodes, instant} from './episodes.mjs';
import {compile, files, ruleOf, words} from './montage.mjs';
import {beats, brief, readStory, schema} from './story.mjs';
import {photo, tension} from './suspense.mjs';
import {bus, course} from './histoires.mjs';
import {studio} from './server.mjs';

const settings = {rule: 'Dans cette ville, les bus rêvent.', seconds: 45, twist: 'Le chauffeur est un pigeon.'};
const answer = Object.fromEntries(beats.map(([key]) => [key, {lignes: ['Première phrase.', 'Et la suite.'], scene: 'Un bus jaune.'}]));

test('Suspense conserve le secret, le décompte et la fin dans les trois formats', () => {
  assert.equal(ruleOf('Dans ce monde, le temps file.'), 'Dans ce monde, le temps file.');
  for (const seconds of [45, 80, 160])
    for (const alt of [false, true]) {
      const parts = instant(photo, seconds, alt);
      const result = compile(parts, 'suspense');
      assert.ok(Math.abs(result.time - seconds) < 8);
      assert.match(result.script, /Trois\.[\s\S]+Deux\.[\s\S]+Un\./);
      assert.match(result.script, alt ? /démontait demain/ : /demandé son prénom/);
      const pack = files(result, {rule: result.recit.lignes[0].texte, tone: 'suspense', seconds});
      assert.match(pack['prompt-ecriture.txt'], /dernière image/);
      assert.match(pack['realisation.md'], /dernier regard/);
      assert.doesNotMatch(pack['realisation.md'], /La boulette/);
    }
});

test('Les mystères gardent une accroche libre et leurs indices dans tous les montages', () => {
  for (const episode of [bus, course])
    for (const seconds of [45, 80, 160])
      for (const alternate of [true, false]) {
        const parts = instant(episode, seconds, alternate);
        const result = compile(parts, 'suspense');
        assert.ok(Math.abs(result.time - seconds) < 9, episode.label + ' ' + result.time);
        assert.ok(result.recit.lignes[0].texte.split(' ').length <= 10);
        assert.ok(result.script.includes(episode.rule));
        assert.doesNotMatch(result.script, /[|{}\[\]]/);
        assert.match(result.plans[0].cadrage, /gros plan/);
        assert.equal(result.sequences.length, 8);
        for (const [i, part] of parts.entries()) {
          assert.ok(part.attente);
          assert.ok(result.sequences[i].prompt.includes(part.attente));
          assert.ok(result.realisation.includes(part.attente));
          assert.ok(!result.script.includes(part.attente));
        }
        if (episode === bus) {
          assert.match(result.script, /bouche[\s\S]+son rêve[\s\S]+téléphone[\s\S]+rire/);
          assert.match(result.script, alternate ? /sourire\.$/ : /dans sa poche\.$/);
        } else {
          assert.match(result.script, /rouges[\s\S]+prénoms[\s\S]+File-moi les tiens[\s\S]+derniers/);
          assert.match(result.script, alternate ? /poignée de sa chambre\.$/ : /traverser la rue\.$/);
        }
      }
});

test('Le lecteur de suspense garde la première réplique et sépare les attentes de la narration', () => {
  const data = Object.fromEntries(
    tension.map(([id]) => [id, {lignes: ['Le bus est vide.'], scene: 'Marc attend.', attente: 'Pourquoi ?'}]),
  );
  const result = readStory(data, settings.rule, 'suspense');
  assert.equal(result[0].text, 'Le bus est vide.');
  assert.equal(result[0].attente, 'Pourquoi ?');
  assert.ok(schema(80, 'suspense').properties.regle.required.includes('attente'));
  assert.ok(!schema(80, 'classic').properties.regle.required.includes('attente'));
});

test('Le schéma et l’import de suspense ne réintroduisent pas la présentation comique', () => {
  const keys = tension.map(([id]) => id);
  assert.deepEqual(schema(160, 'suspense').required, keys);
  const data = Object.fromEntries(keys.map((id) => [id, answer.regle]));
  const parts = readStory(data, settings.rule, 'suspense');
  assert.equal(parts[1].text, 'Première phrase.\nEt la suite.');
});

test('Les 16 variantes ont un récit exploitable et des repères valides pour blocs/montage', () => {
  for (const episode of episodes)
    for (const seconds of [45, 80]) {
      const basic = instant(episode, seconds),
        variant = instant(episode, seconds, true);
      assert.notEqual(basic.at(-1).text, variant.at(-1).text);
      for (const parts of [basic, variant]) {
        const r = compile(parts);
        assert.match(r.script, /^Dans cette ville,/);
        assert.match(r.script, /Moi, c'est Marc/);
        assert.match(parts.at(-1).text, /Momo/);
        assert.ok(Math.abs(r.time - seconds) < 7);
        const lines = r.recit.lignes;
        assert.equal(lines.at(-1).pause, 1.4);
        assert.equal(new Set(lines.map((l) => l.id)).size, lines.length);
        const tokens = words(r.script);
        assert.deepEqual(
          r.plans.flatMap((p) => words(p.voix)),
          tokens,
        );
        let offset = 0;
        for (const shot of r.plans) {
          const [id, index = 0] = shot.repere.split(':');
          const line = lines.find((l) => l.id === id);
          assert.equal(words(line.texte)[Number(index)], words(shot.voix)[0]);
          assert.ok(shot.debut >= offset);
          offset = shot.debut;
          assert.ok(shot.cadrage && shot.duree > 0);
        }
        const pack = files(r, settings);
        assert.deepEqual(JSON.parse(pack['recit.json']), r.recit);
        assert.equal(JSON.parse(pack['decoupage.json']).sequences.length, 8);
        assert.ok(pack['realisation.md'].includes(lines.at(-1).texte));
      }
    }
});
test('Les modifications se propagent aux prompts et au minutage', () => {
  const parts = instant(episodes[0], 80),
    original = compile(parts);
  parts[1].text += '\nUne nouvelle idée.';
  parts[1].scene = 'Un ballon rouge.';
  const edit = compile(parts);
  assert.match(edit.prompts, /ballon rouge/);
  assert.match(edit.realisation, /nouvelle idée/);
  assert.ok(edit.time > original.time);
  parts[1].text = '  ';
  assert.throws(() => compile(parts), /Complète/);
});
test('Le brief et le lecteur JSON préservent la règle et contrôlent les étapes', () => {
  assert.equal(ruleOf('Les bus rêvent'), settings.rule);
  assert.equal(ruleOf(settings.rule), settings.rule);
  assert.throws(() => ruleOf('Dans cette ville…'));
  assert.ok(brief(settings).includes(settings.twist));
  assert.throws(() => readStory({...answer, momo: null}, settings.rule), /momo/);
  const parts = readStory(answer, settings.rule);
  assert.ok(parts[0].text.startsWith(settings.rule));
  assert.ok(parts[1].text.startsWith("Moi, c'est Marc."));
});
test('Le serveur local limite les routes et assemble une réponse Ollama découpée', async (t) => {
  const server = studio(async (url, {body}) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/generate');
    assert.equal(JSON.parse(body).format.required.length, 8);
    const raw = JSON.stringify(answer);
    const data = [{response: raw.slice(0, 40)}, {response: raw.slice(40), done: true}].map((m) => JSON.stringify(m) + '\n').join('');
    return new Response(
      new ReadableStream({
        start(c) {
          const bytes = new TextEncoder().encode(data);
          for (let i = 0; i < bytes.length; i += 7) c.enqueue(bytes.slice(i, i + 7));
          c.close();
        },
      }),
    );
  });
  server.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const root = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(root + '/server.mjs')).status, 404);
  assert.equal((await fetch(root + '/zip.js')).status, 200);
  const post = (params, origin = root) =>
    fetch(root + '/generate', {method: 'POST', headers: {'Content-Type': 'application/json', origin}, body: JSON.stringify(params)});
  assert.equal((await post(settings, 'http://example.org')).status, 403);
  assert.equal((await post({...settings, seconds: 0})).status, 400);
  const r = await post(settings);
  const messages = (await r.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.ok(messages.some((m) => m.progress === 1));
  assert.equal(messages.at(-1).parts.length, 8);
});
