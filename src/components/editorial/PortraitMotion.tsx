'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import styles from './editorial.module.css';

const motionQuery = '(prefers-reduced-motion: reduce)';

export default function PortraitMotion({ src }: { src: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const region = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const container = region.current;
    const context = element?.getContext('2d');
    if (!element || !container || !context) return;

    const motion = window.matchMedia(motionQuery);
    const image = new Image();
    const plate = document.createElement('canvas');
    const ink = plate.getContext('2d');
    if (!ink) return;

    let frame = 0;
    let started = 0;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let pointer = 0;
    let drift = 0;
    let ready = false;

    function draw(time: number) {
      if (!element || !context || !ready) return;
      if (!started) started = time;
      const elapsed = (time - started) / 1000;
      const moving = !motion.matches;
      const opening = moving ? Math.min(1, elapsed / 1.8) : 1;
      const scan = (1 - Math.pow(1 - opening, 3)) * 1.23 - 0.12;
      drift += (pointer - drift) * 0.12;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      context.clearRect(0, 0, width, height);

      const interrupt = opening < 1 ? (1 - opening) * 0.75 : 0;
      for (let y = 0; y < height; y += 4) {
        const position = y / height;
        const proximity = Math.max(0, 1 - Math.abs(position - scan) * 8);
        const wave = Math.sin(y * 0.024 + elapsed * 8);
        const offset = moving ? drift * (0.25 + position * 0.75) + wave * proximity * interrupt * 37 : 0;
        const sourceY = Math.floor(y * pixelRatio);
        const sourceHeight = Math.min(Math.ceil(4 * pixelRatio), plate.height - sourceY);
        if (sourceHeight <= 0) continue;
        context.globalAlpha = moving && position > scan ? 0.22 : 1;
        context.drawImage(plate, 0, sourceY, plate.width, sourceHeight, offset, y, width, 4.15);
      }
      context.globalAlpha = 1;

      for (let y = 0; y < height; y += 3) {
        context.fillStyle = y % 21 === 0 ? '#12100e64' : '#12100e4a';
        context.fillRect(0, y, width, 1);
      }
      if (opening < 1) {
        const sweep = context.createLinearGradient(0, (scan - .08) * height, 0, (scan + .013) * height);
        sweep.addColorStop(0, '#ff4d2600');
        sweep.addColorStop(.9, '#ff4d2664');
        sweep.addColorStop(1, '#ffb396bb');
        context.fillStyle = sweep;
        context.fillRect(0, (scan - .08) * height, width, .093 * height);
      }

      if (moving && (opening < 1 || Math.abs(pointer - drift) > 0.1)) {
        frame = requestAnimationFrame(draw);
      } else {
        frame = 0;
      }
    }

    function refresh() {
      if (ready && !frame) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!element || !container || !ink || !ready) return;
      width = container.clientWidth;
      height = container.clientHeight;
      if (!width || !height) return;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      element.width = plate.width = Math.round(width * pixelRatio);
      element.height = plate.height = Math.round(height * pixelRatio);
      const scale = Math.max(width / (image.width * .74), height / (image.height * .74));
      const drawnWidth = image.width * scale;
      const drawnHeight = image.height * scale;
      const left = width * .53 - drawnWidth * .43;
      const top = height * .35 - drawnHeight * .24;

      ink.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      ink.fillStyle = '#14110f';
      ink.fillRect(0, 0, width, height);
      ink.filter = 'grayscale(1) contrast(1.48) brightness(.74)';
      ink.drawImage(image, left, top, drawnWidth, drawnHeight);
      ink.filter = 'none';
      ink.globalCompositeOperation = 'multiply';
      ink.fillStyle = '#d1bbb0';
      ink.fillRect(0, 0, width, height);
      ink.globalCompositeOperation = 'source-over';
      refresh();
    }

    function move(event: PointerEvent) {
      if (motion.matches || !container) return;
      const bounds = container.getBoundingClientRect();
      pointer = ((event.clientX - bounds.left) / bounds.width - .5) * 32;
      refresh();
    }

    function reset() {
      pointer = 0;
      refresh();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    container.addEventListener('pointermove', move);
    container.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    image.onload = () => {
      ready = true;
      resize();
      element.dataset.ready = 'true';
    };
    image.src = src;

    return () => {
      image.onload = null;
      cancelAnimationFrame(frame);
      observer.disconnect();
      container.removeEventListener('pointermove', move);
      container.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
    };
  }, [src]);

  return (
    <div className={styles.portrait} ref={region} aria-hidden="true" style={{ '--portrait': `url('${src}')` } as CSSProperties}>
      <canvas ref={canvas} />
      <div className={styles.portraitShade} />
    </div>
  );
}
