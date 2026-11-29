'use client';

import { useEffect, useEffectEvent, useRef, type MouseEvent } from 'react';
import {
  GRID, HIGHLIGHT, NO_DATA, OUTLINE, atView, cameraView, graticule, mapCountries, smoothView,
  type MapRendererProps, type View,
} from './geometry';

type CountryShape = { code?: string; path: Path2D };

export default function Map2D(props: MapRendererProps) {
  const { colors, focus, selected, comparison, reduceMotion, camera, onPick, onHover } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const shapes = useRef<CountryShape[]>([]);
  const current = useRef<View | null>(null);
  const gridShape = useRef<Path2D>(null);
  const refresh = useRef<(() => void) | null>(null);
  const viewTarget = useEffectEvent((width: number, height: number) => cameraView(width, height, focus, camera));
  const drawSettings = useEffectEvent(() => ({ colors, selected, comparison, immediate: reduceMotion || camera.direct }));

  useEffect(() => {
    const element = canvas.current;
    const ctx = element?.getContext('2d');
    if (!element || !ctx) return;

    if (!shapes.current.length) {
      shapes.current = mapCountries.map(({ code, polygons }) => {
        const path = new Path2D();
        for (const polygon of polygons) {
          for (const ring of polygon) {
            if (ring.length === 0) continue;
            path.moveTo(...ring[0]);
            for (const point of ring.slice(1)) path.lineTo(...point);
            path.closePath();
          }
        }
        return { code, path };
      });
    }

    const grid = gridShape.current ?? new Path2D();
    if (!gridShape.current) {
      for (const line of graticule) {
        grid.moveTo(...line[0]);
        for (const point of line.slice(1)) grid.lineTo(...point);
      }
      gridShape.current = grid;
    }

    let frame = 0;
    let previousTime = performance.now();
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let target: View;

    function draw(time: number) {
      if (!ctx || !element) return;
      const { colors, selected, comparison, immediate } = drawSettings();
      const before = current.current ?? target;
      const moving = !immediate && !atView(before, target);
      const view = moving ? smoothView(before, target, Math.min((time - previousTime) / 1000, 0.05)) : target;
      current.current = view;
      previousTime = time;

      ctx.resetTransform();
      ctx.clearRect(0, 0, element.width, element.height);
      const scale = view.scale * pixelRatio;
      ctx.setTransform(scale, 0, 0, -scale,
        width * pixelRatio / 2 - view.x * scale, height * pixelRatio / 2 + view.y * scale);
      ctx.lineWidth = 0.6 / view.scale;
      ctx.strokeStyle = GRID;
      ctx.stroke(grid);

      for (const { code, path } of shapes.current) {
        ctx.fillStyle = (code && colors[code]) || NO_DATA;
        ctx.fill(path, 'evenodd');
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 0.5 / view.scale;
        ctx.stroke(path);
      }

      for (const { code, path } of shapes.current) {
        if (code !== selected && code !== comparison) continue;
        ctx.strokeStyle = HIGHLIGHT;
        ctx.lineWidth = 1.35 / view.scale;
        ctx.stroke(path);
      }

      if (moving) frame = requestAnimationFrame(draw);
    }

    function resize() {
      if (!element) return;
      width = element.clientWidth;
      height = element.clientHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 1.7);
      const nextWidth = Math.round(width * pixelRatio);
      const nextHeight = Math.round(height * pixelRatio);
      if (element.width !== nextWidth) element.width = nextWidth;
      if (element.height !== nextHeight) element.height = nextHeight;
      refreshFrame();
    }

    function refreshFrame() {
      target = viewTarget(width, height);
      cancelAnimationFrame(frame);
      previousTime = performance.now();
      frame = requestAnimationFrame(draw);
    }

    refresh.current = refreshFrame;
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      refresh.current = null;
    };
  }, []);

  useEffect(() => { refresh.current?.(); }, [colors, focus, selected, comparison, reduceMotion, camera]);

  function codeAt(event: MouseEvent<HTMLCanvasElement>) {
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const ctx = target.getContext('2d');
    if (!ctx || rect.width === 0 || rect.height === 0) return null;
    const x = (event.clientX - rect.left) * target.width / rect.width;
    const y = (event.clientY - rect.top) * target.height / rect.height;
    for (const { code, path } of shapes.current) {
      if (code && ctx.isPointInPath(path, x, y, 'evenodd')) return code;
    }
    return null;
  }

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      onPointerMove={event => onHover(codeAt(event))}
      onPointerLeave={() => onHover(null)}
      onClick={event => {
        const code = codeAt(event);
        if (code) onPick(code);
      }}
    />
  );
}
