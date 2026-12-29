import React from 'react';
import {Composition, Folder} from 'remotion';
import {releaseVideos201} from './releases/v2-01/registry';
import {videos} from './videos/registry';
import {CharactersPreview, CHARACTERS_FRAMES} from './assets/CharactersPreview';
import {ASSET_DETAILS_FRAMES, AssetDetailsShowcase} from './assets/AssetDetailsShowcase';
import {SHOWCASE_FPS, SHOWCASE_FRAMES, Showcase} from './assets/Showcase';
import {INTERIOR_FRAMES, InteriorShowcase} from './assets/interior/InteriorShowcase';
import {CITY_FRAMES, CityShowcase} from './assets/city/CityShowcase';
import {CITY_PREVIEW_FRAMES, CityBasePreview} from './assets/city/CityBasePreview';
import {CITY_LAYOUT_FRAMES, CityLayoutPreview, calculateCityLayoutMetadata} from './assets/city/CityLayoutPreview';
import {CityTour, tourFrames} from './assets/city/reference/CityTour';
import {REFERENCE_DEMO_FRAMES, ReferenceDemo} from './assets/city/reference/ReferenceDemo';
import {TRANSITIONS_FRAMES, TransitionsShowcase} from './assets/TransitionsShowcase';
import {AudioFirstBridge} from './videos/audio-first-bridge/AudioFirstBridge';
import compiledAudioFirst from './videos/audio-first-bridge/compiled-timeline.json';
import {readTimeline, timelineMetadata} from './videos/audio-first-bridge/timeline/runtime.mjs';
import {Cover} from './publication/Cover';
import {HOLO_KIT_FRAMES, HoloKitShowcase} from './assets/holo/HoloKitShowcase';

const audioFirst = readTimeline(compiledAudioFirst);

// Les 41 compositions d'épisodes (dont AudioFirstBridge à part : `manual: true` dans le catalogue)
// viennent de `videos`, généré depuis src/videos/catalog.json par `npm run video:sync`.
// Restent déclarées ici : Couverture (image unique), le dossier Bibliotheque (aperçus d'assets)
// et AudioFirstBridge (defaultProps + calculateMetadata, hors registre généré).
export const Root: React.FC = () => (
  <>
    <Folder name="AudioFirst">
      <Composition id="AudioFirstBridge" component={AudioFirstBridge} defaultProps={{timeline: audioFirst}}
        {...timelineMetadata(audioFirst)} calculateMetadata={({props}) => timelineMetadata(props.timeline)} />
    </Folder>
    <Folder name="Videos">
      <Composition id="Couverture" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{slug: 'marc-geant', t: 46, title: 'Et si Marc devenait géant ?'}} />
      {videos.map((video) => <Composition key={video.id} {...video} />)}
    </Folder>
    <Folder name="Videos-2-01">
      {releaseVideos201.map((video) => <Composition key={video.id} {...video} />)}
    </Folder>
    <Folder name="Bibliotheque">
      <Composition id="HoloKit" component={HoloKitShowcase} durationInFrames={HOLO_KIT_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="Personnages" component={CharactersPreview} durationInFrames={CHARACTERS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="AssetsDetails" component={AssetDetailsShowcase} durationInFrames={ASSET_DETAILS_FRAMES} fps={SHOWCASE_FPS} width={1080} height={1920} defaultProps={{details: true}} />
      <Composition id="CityLayoutPreview" component={CityLayoutPreview} durationInFrames={CITY_LAYOUT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{layout: 'ma-ville'}} calculateMetadata={calculateCityLayoutMetadata} />
      <Composition id="VilleReferenceVisite" component={CityTour} durationInFrames={tourFrames(30)} fps={30} width={1080} height={1920} defaultProps={{lod: true}} />
      <Composition id="VilleReferenceVisiteSansLOD" component={CityTour} durationInFrames={tourFrames(30)} fps={30} width={1080} height={1920} defaultProps={{lod: false}} />
      <Composition id="Transitions" component={TransitionsShowcase} durationInFrames={TRANSITIONS_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="VilleReferenceDemo" component={ReferenceDemo} durationInFrames={REFERENCE_DEMO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="CityBasePreview"component={CityBasePreview} durationInFrames={CITY_PREVIEW_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="AssetsVille"component={CityShowcase} durationInFrames={CITY_FRAMES} fps={SHOWCASE_FPS} width={1080} height={1920} />
      <Composition id="Assets" component={Showcase} durationInFrames={SHOWCASE_FRAMES} fps={SHOWCASE_FPS} width={1080} height={1920} />
      <Composition id="AssetsInterieur" component={InteriorShowcase} durationInFrames={INTERIOR_FRAMES} fps={SHOWCASE_FPS} width={1080} height={1920} />
    </Folder>
  </>
);
