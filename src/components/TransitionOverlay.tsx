import { useEffect, useRef } from 'react';
import { listen, emit } from '@tauri-apps/api/event';
import { convertFileSrc } from '@tauri-apps/api/core';
import { logFrontend } from '../lib/tauri';
import {
  TransitionRenderer,
  RANDOM_EFFECTS,
  STUDIO_DURATIONS_MS,
} from '../transitions/renderer';
import { ShuffleBag } from '../lib/styleLayouts';

interface PreparePayload {
  old: string;
}

interface PlayPayload {
  new: string;
  effect: string;
  durationMs: number;
  thumbs: string[];
}

const randomEffects = new ShuffleBag(RANDOM_EFFECTS);

function loadImage(path: string): Promise<HTMLImageElement> {
  const img = new Image();
  // The asset protocol answers with CORS headers, which WebGL needs to read the pixels
  img.crossOrigin = 'anonymous';
  img.src = `${convertFileSrc(path)}?v=${Date.now()}`;
  return img.decode().then(() => img);
}

/** Resolves after the compositor has shown at least one more frame. */
function nextFrames(count = 2): Promise<void> {
  return new Promise((resolve) => {
    const step = (left: number) => (left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));
    step(count);
  });
}

export default function TransitionOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    document.body.style.background = 'transparent';
    const canvas = canvasRef.current!;
    let renderer: TransitionRenderer;
    try {
      renderer = new TransitionRenderer(canvas);
    } catch (e) {
      logFrontend('ERROR', `[Transition] ${e}`);
      return;
    }
    renderer.resize();
    renderer.clear();
    renderer.loadStudioEnvironment('/transitions/studio-environment.bin').catch((e) =>
      logFrontend('WARN', `[Transition] Studio environment failed to load: ${e}`)
    );

    const unlistenPrepare = listen<PreparePayload>('transition-prepare', async ({ payload }) => {
      try {
        renderer.resize();
        renderer.setOld(await loadImage(payload.old));
        renderer.draw('crossfade', 0);
        await nextFrames();
      } catch (e) {
        logFrontend('ERROR', `[Transition] Prepare failed: ${e}`);
      }
      emit('transition-ready');
    });

    const unlistenPlay = listen<PlayPayload>('transition-play', async ({ payload }) => {
      const effect = payload.effect === 'random' ? randomEffects.draw() : payload.effect;
      try {
        renderer.setNew(await loadImage(payload.new));
        if (effect in STUDIO_DURATIONS_MS) await renderer.loadStudioEnvironment('/transitions/studio-environment.bin');
        if (effect === 'mosaic-tumble') {
          const thumbs = await Promise.allSettled(payload.thumbs.map(loadImage));
          renderer.setThumbs(
            thumbs.flatMap((t) => (t.status === 'fulfilled' ? [t.value] : []))
          );
        }
        renderer.prepare(effect);
        const duration = STUDIO_DURATIONS_MS[effect] ?? payload.durationMs;
        logFrontend('INFO', `[Transition] Playing '${effect}' for ${duration}ms`);

        let frames = 0;
        const started = performance.now();
        await new Promise<void>((resolve) => {
          const frame = (now: number) => {
            const progress = Math.min(Math.max(now - started, 0) / duration, 1);
            renderer.draw(effect, progress);
            frames++;
            if (progress < 1) requestAnimationFrame(frame);
            else resolve();
          };
          requestAnimationFrame(frame);
        });
        const elapsed = performance.now() - started;
        logFrontend(
          'INFO',
          `[Transition] '${effect}' drew ${frames} frames in ${Math.round(elapsed)}ms (${Math.round((frames * 1000) / elapsed)} fps)`
        );
        renderer.draw('crossfade', 1);
      } catch (e) {
        logFrontend('ERROR', `[Transition] '${effect}' failed: ${e}`);
      }
      // The real desktop now matches the last frame, so turning transparent is invisible
      await nextFrames();
      renderer.clear();
      await nextFrames();
      emit('transition-finished');
    });

    return () => {
      unlistenPrepare.then((unlisten) => unlisten());
      unlistenPlay.then((unlisten) => unlisten());
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', display: 'block' }}
    />
  );
}
