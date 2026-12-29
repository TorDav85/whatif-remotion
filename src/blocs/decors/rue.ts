// Une rangée de portes d'entrée, à l'échelle des figurines : trottoir, marches, fenêtres et lanternes.
import * as THREE from 'three';
import {add, ball, block, group, paint, plastic, rng, tube} from '../figurine/kit';

export type Maison = {mur: string; porte: string; numero: string; enseigne?: {texte: string; fond: string; encre: string}; drapeau?: boolean; store?: string};
export const PAS = 10;

const plaque = (texte: string, fond: string, encre: string, l: number, h: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({roughness: .6, map: paint(Math.round(l * 128), Math.round(h * 128), (g, w, k) => {
    g.fillStyle = fond; g.fillRect(0, 0, w, k); g.strokeStyle = encre; g.lineWidth = k * .05; g.strokeRect(k * .08, k * .08, w - k * .16, k * .84);
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.min(k * .56, w / texte.length * 1.35)}px Montserrat, Poppins, Arial, sans-serif`; g.fillText(texte, w / 2, k * .54);
  })}));
  m.receiveShadow = true;
  return m;
};

export const creerRue = (maisons: Maison[]) => {
  const racine = new THREE.Group(), n = maisons.length, l = n * PAS, vitres: THREE.MeshStandardMaterial[] = [], r = rng(9);
  const lanterne = new THREE.MeshStandardMaterial({color: '#fff0c8', emissive: '#ffbe62', roughness: .4});
  const portes = maisons.map((m, i) => {
    const g = group(racine, (i - (n - 1) / 2) * PAS, 0, 0);
    // mur percé autour de la porte et de la fenêtre
    add(g, block(PAS, 6.6, 1, {r: .03, shade: .1}), m.mur, 0, 11.5, -.5);
    add(g, block(1.7, 8.2, 1, {r: .03, shade: .1}), m.mur, -4.15, 4.1, -.5);
    add(g, block(1.3, 8.2, 1, {r: .03, shade: .1}), m.mur, 1.35, 4.1, -.5);
    add(g, block(3.05, 2.6, 1, {r: .03, shade: .1}), m.mur, 3.48, 1.3, -.5);
    for (const y of [2.5, 5.2]) add(g, block(1.72, .1, .06, {r: .02, shade: 0}), '#e9dfcb', -4.15, y, .02);
    add(g, block(PAS + .1, .5, .5, {r: .1}), '#f4ecdc', 0, 8.6, .15);
    // encadrement, porte sur gonds et couloir éclairé
    for (const s of [-1, 1]) add(g, block(.42, 7.6, .5, {r: .1}), '#f4ecdc', -1.3 + s * 2.05, 3.8, .1);
    add(g, block(4.5, .5, .6, {r: .1}), '#f4ecdc', -1.3, 7.75, .12);
    const fond = new THREE.MeshStandardMaterial({color: '#f0c88e', side: THREE.BackSide, roughness: .9}), vide = new THREE.MeshBasicMaterial({visible: false});
    const couloir = new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.6, 7), [fond, fond, fond, fond, vide, fond]); // ouvert côté rue
    couloir.position.set(-1.3, 3.8, -4.4); couloir.receiveShadow = true; g.add(couloir);
    const gond = group(g, -3.12, .35, -.12);
    add(gond, block(3.62, 7.1, .3, {r: .08}), m.porte, 1.81, 3.55, 0);
    for (const y of [1.75, 5]) for (const x of [1, 2.62]) add(gond, block(1.2, 2.3, .12, {r: .05}), m.porte, x, y, .15);
    for (const f of [-1, 1]) add(gond, ball(.16), plastic('#ffd667', {rough: .3}), 3.2, 3.45, f * .3);
    add(gond, tube(.24, .08, {seg: 24}), plastic('#ffd667', {rough: .3}), 1.81, 5.05, .24, 90);
    // marche
    add(g, block(5, .35, 2.1, {r: .1}), '#d9d2c4', -1.3, .17, 1);
    // fenêtre et jardinière
    const v = new THREE.MeshStandardMaterial({color: '#6d87a0', emissive: '#ffb45a', emissiveIntensity: 0, roughness: .25});
    v.userData.allumee = r() > .35; vitres.push(v);
    const vitre = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5), v); vitre.position.set(3.4, 5.4, -.55); g.add(vitre);
    for (const [w, h, x, y] of [[.22, 5.6, 2, 5.4], [.22, 5.6, 4.8, 5.4], [3, .24, 3.4, 2.7], [3, .24, 3.4, 8.1], [.12, 5.4, 3.4, 5.4], [2.8, .12, 3.4, 6.2]]) add(g, block(w, h, .24, {r: .05}), '#ffffff', x, y, -.36);
    if (!m.enseigne) {
      add(g, block(2.9, .5, .7, {r: .1}), '#8a5a3c', 3.4, 2.5, .42);
      for (let k = 0; k < 7; k++) { add(g, ball(.26), '#4f9a4a', 2.2 + k * .4, 2.86, .4 + r() * .16); add(g, ball(.13), ['#ff5a6e', '#ffc928', '#ff8fb0'][k % 3], 2.2 + k * .4, 3.08, .56); }
    }
    // numéro et lanterne
    const num = plaque(m.numero, '#23418f', '#ffffff', .95, .7); num.position.set(1.4, 6.5, .03); g.add(num);
    add(g, block(.12, .12, .7, {r: .04}), '#2a2a30', 1.4, 7.8, .3); add(g, block(.5, .1, .5, {r: .04}), '#2a2a30', 1.4, 7.72, .68);
    const lan = new THREE.Mesh(block(.36, .56, .36, {r: .08, shade: 0}), lanterne); lan.position.set(1.4, 7.38, .68); g.add(lan);
    if (m.enseigne) { const e = plaque(m.enseigne.texte, m.enseigne.fond, m.enseigne.encre, 7.6, 1.35); e.position.set(0, 9.75, .12); add(g, block(7.8, 1.55, .3, {r: .06}), '#ffffff', 0, 9.75, -.06); g.add(e); }
    if (m.store) for (let k = 0; k < 9; k++) add(g, block(1.04, .1, 2.3, {r: .04, shade: 0}), k % 2 ? '#ffffff' : m.store, -4.15 + k * 1.04, 8.45, 1.05, 22);
    if (m.drapeau) for (const [k, c] of ['#2b57c8', '#ffffff', '#e23b3b'].entries()) { add(g, block(.62, 1.5, .06, {r: .02}), c, 3 + k * .62, 11.4, .7); if (!k) add(g, tube(.06, 2.4), '#d8b04a', 2.7, 11.1, .7); }
    return {
      g, x: g.position.x - 1.3,
      /** 0 fermée, 1 grande ouverte vers l'intérieur */
      ouvrir: (k: number) => { gond.rotation.y = k * 1.75; },
    };
  });
  // trottoir, bordure, chaussée
  add(racine, block(l + 60, .3, 7, {r: .05, shade: 0}), '#c4bcae', 0, -.15, 3.5);
  for (let i = -n * 3; i <= n * 3; i++) add(racine, block(.05, .02, 7, {r: .005, shade: 0}), '#a59c8d', i * 3.3, .005, 3.5);
  add(racine, block(l + 60, .42, .5, {r: .1, shade: 0}), '#e3dccf', 0, -.2, 7.2);
  add(racine, block(l + 60, .3, 14, {r: .05, shade: 0}), '#5f6068', 0, -.5, 14.4);
  return {
    racine, portes,
    nuit: (k: number) => { lanterne.emissiveIntensity = 2.4 * k; for (const v of vitres) { v.emissiveIntensity = v.userData.allumee ? 1.25 * k : 0; v.color.set('#6d87a0').lerp(new THREE.Color('#27335c'), k); } },
  };
};
