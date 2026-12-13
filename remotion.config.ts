import {Config} from '@remotion/cli/config';

// Optimisations pour GTX 1660 Ti (6GB VRAM)
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as 'angle' | 'swangle' | 'egl' | undefined) ?? 'angle');
Config.setVideoImageFormat('jpeg'); // Moins de RAM que PNG
Config.setOverwriteOutput(true);
Config.setConcurrency(2); // 2 threads max pour éviter OOM sur 1660 Ti
Config.setTimeout(120000); // 2min timeout
Config.setPixelFormat('yuv420p'); // Compatible tous lecteurs
