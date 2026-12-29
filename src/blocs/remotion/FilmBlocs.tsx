// Film « blocs » complet : modèles préchargés, image 3D, sous-titres au mot et bande-son mixée.
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Engine} from '../moteur/Engine';
import type {SousTitre} from '../montage';

const POLICE = 'BlocsPoppins';
const chargerPolice = async () => {
  const f = await new FontFace(POLICE, `url(${staticFile('blocs/polices/Poppins-Bold.ttf')})`).load();
  (document.fonts as unknown as {add: (x: FontFace) => void}).add(f);
};

export type FilmBlocsProps = {programme: string; options?: Record<string, unknown>; precharger: () => Promise<unknown>; sousTitres?: SousTitre[]; bande?: string; echelle?: number};

const Image3D: React.FC<{programme: string; options?: Record<string, unknown>; echelle: number}> = ({programme, options, echelle}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const sortie = useRef<HTMLCanvasElement>(null);
  const moteur = useRef<{e: Engine; c: HTMLCanvasElement} | null>(null);
  useLayoutEffect(() => {
    const attente = delayRender(`image ${frame}`, {timeoutInMilliseconds: 120000});
    try {
      if (!moteur.current) {
        const c = document.createElement('canvas');
        moteur.current = {c, e: new Engine(c, width, height, programme, options, echelle)};
        console.log('[blocs] ' + moteur.current.e.info.renderer);
      }
      const {e, c} = moteur.current, g = sortie.current!.getContext('2d')!, n = e.samples(frame);
      g.imageSmoothingQuality = 'high';
      for (let j = 0; j < n; j++) { // flou de mouvement : moyenne de n instants
        e.renderFrame(n === 1 ? frame : frame - 1 + (j + 1) / n);
        g.globalAlpha = 1 / (j + 1);
        g.drawImage(c, 0, 0, width, height);
      }
      g.globalAlpha = 1;
      continueRender(attente);
    } catch (x) { cancelRender(x); }
  }, [frame, width, height, programme, options, echelle]);
  useEffect(() => () => { moteur.current?.e.dispose(); moteur.current = null; }, []);
  return <canvas ref={sortie} width={width} height={height} style={{width, height}} />;
};

const SousTitres: React.FC<{liste: SousTitre[]}> = ({liste}) => {
  const {fps, width, height} = useVideoConfig(), t = useCurrentFrame() / fps + 1e-4;
  const s = liste.find((x) => x.d <= t && t < x.f);
  if (!s) return null;
  const k = height / 1920, taille = Math.min(104 * k, width * .86 / (s.t.length * .56)), age = Math.min(1, (t - s.d) / .09);
  return (
    <div style={{position: 'absolute', left: 0, width, top: 1290 * k, textAlign: 'center', whiteSpace: 'nowrap', fontFamily: POLICE, fontWeight: 700, fontSize: taille, lineHeight: 1.2, color: '#fff',
      WebkitTextStroke: `${17 * k}px #15131a`, paintOrder: 'stroke fill', textShadow: `0 ${6 * k}px 0 #15131a`, transform: `scale(${.9 + .1 * age * (2 - age)})`}}>{s.t}</div>
  );
};

export const FilmBlocs: React.FC<FilmBlocsProps> = ({programme, options, precharger, sousTitres = [], bande, echelle = 1}) => {
  const [pret, setPret] = useState(false);
  const [attente] = useState(() => delayRender('modèles et police', {timeoutInMilliseconds: 120000}));
  useEffect(() => { Promise.all([precharger(), chargerPolice()]).then(() => setPret(true), cancelRender); }, [precharger]);
  useEffect(() => { if (pret) continueRender(attente); }, [pret, attente]);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {pret ? <Image3D programme={programme} options={options} echelle={echelle} /> : null}
      {pret ? <SousTitres liste={sousTitres} /> : null}
      {bande ? <Audio src={staticFile(bande)} /> : null}
    </AbsoluteFill>
  );
};
