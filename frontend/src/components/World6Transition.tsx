import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import GuideCharacter, { type GuideStep } from './GuideCharacter';
import { WORLD6_FINALE_TEXT } from '../data/voiceLines';
import './World6Transition.css';

const GENETIX_URL = 'https://genetix-ai-website-builder.vercel.app/';
type Scene = 'quake' | 'blackout' | 'story' | 'portal' | 'tour' | 'handoff';

const storySteps: GuideStep[] = [
  { text: WORLD6_FINALE_TEXT[0], pose: 'scared', place: 'center' },
  { text: WORLD6_FINALE_TEXT[1], pose: 'cheer', place: 'center' }
];

const targets = [
  { x: 617, y: 803, width: 530, height: 119 }, // prompt box
  { x: 1159, y: 803, width: 130, height: 40 }, // Launch
  { x: 835, y: 508, width: 237, height: 38 } // Browse Templates
];

export default function World6Transition({ viewerName }: { viewerName: string }) {
  const [scene, setScene] = useState<Scene>('quake');
  const [tourStep, setTourStep] = useState(0);
  const [shotLoaded, setShotLoaded] = useState(false);
  const [viewport, setViewport] = useState({ width: innerWidth, height: innerHeight });
  const shotRef = useRef<HTMLImageElement>(null);
  const tourSteps = useMemo<GuideStep[]>(() => WORLD6_FINALE_TEXT.slice(2).map((text, index) => ({
    text,
    pose: index === 2 ? 'cheer' : 'showing',
    spotlight: '[data-world6-tour-target]',
    action: () => setTourStep(index)
  })), []);

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timers = [
      window.setTimeout(() => setScene('blackout'), reduced ? 80 : 1950),
      window.setTimeout(() => setScene('story'), reduced ? 250 : 3050)
    ];
    const resize = () => setViewport({ width: innerWidth, height: innerHeight });
    window.addEventListener('resize', resize);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (scene !== 'portal' && scene !== 'handoff') return;
    const timer = window.setTimeout(() => {
      if (scene === 'portal') setScene('tour');
      else window.location.assign(GENETIX_URL);
    }, scene === 'portal' ? 1550 : 1500);
    return () => clearTimeout(timer);
  }, [scene]);

  const imgWidth = shotRef.current?.naturalWidth || 1901;
  const imgHeight = shotRef.current?.naturalHeight || 926;
  const scale = Math.min(viewport.width / imgWidth, viewport.height / imgHeight);
  const left = (viewport.width - imgWidth * scale) / 2;
  const top = (viewport.height - imgHeight * scale) / 2;
  const target = targets[tourStep];
  const spotlight = {
    left: left + target.x / 1901 * imgWidth * scale,
    top: top + target.y / 926 * imgHeight * scale,
    width: target.width / 1901 * imgWidth * scale,
    height: target.height / 926 * imgHeight * scale
  };
  const photoRect = (x: number, y: number, width: number, height: number) => ({
    left: left + x * scale, top: top + y * scale, width: width * scale, height: height * scale
  });

  return createPortal((
    <div className={`world6-transition world6-transition--${scene}`} role="dialog" aria-modal="true" aria-label="World 6 finale">
      <div className="world6-impact" aria-hidden="true" />
      <div className="world6-blackout" aria-hidden="true" />

      {(scene === 'tour' || scene === 'handoff') && (
        <div className="world6-live-stage">
          <iframe src={GENETIX_URL} title="Genetix live website" tabIndex={-1} aria-hidden="true" />
          <img ref={shotRef} className={`world6-shot ${shotLoaded ? '' : 'world6-shot--missing'}`}
            src="/genetix.png" alt="" onLoad={() => setShotLoaded(true)} onError={() => setShotLoaded(false)} />
          {shotLoaded && <>
            <span className="world6-photo-name world6-photo-name--welcome" style={photoRect(762, 70, 383, 40)}>WELCOME, {viewerName.toUpperCase()}</span>
            <span className="world6-photo-name world6-photo-name--nav" style={photoRect(1222, 18, 145, 29)}>{viewerName.toUpperCase()}</span>
            <span className="world6-photo-avatar" style={photoRect(1190, 16, 32, 32)} aria-hidden="true">✦</span>
          </>}
          {scene === 'tour' && <div data-world6-tour-target className="world6-tour-target" style={spotlight} aria-hidden="true" />}
        </div>
      )}

      {scene === 'story' && <GuideCharacter steps={storySteps} onFinish={() => setScene('portal')} />}
      {scene === 'tour' && <GuideCharacter steps={tourSteps} onFinish={() => setScene('handoff')} />}
      {scene === 'portal' && <div className="world6-destination"><span>WORLD 6 · THE CREATOR PORTAL</span><strong>GENETIX</strong><p>Your next world is yours to create.</p></div>}
      {(scene === 'quake' || scene === 'blackout' || scene === 'portal') && <a className="world6-skip" href={GENETIX_URL}>Skip to Genetix →</a>}
    </div>
  ), document.body);
}
