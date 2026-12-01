import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { cameraView, countryAtPoint, focusMagnification, initialCamera, mapView, maximumZoom, minimumZoom, worldTourCamera } from './geometry';

type Point = { x: number; y: number };

export default function useMapGestures(element: RefObject<HTMLDivElement | null>, focus: string, revision: number, clearHover: () => void, reset: () => void, touring: boolean, pauseTour: () => void) {
  const points = useRef(new Map<number, Point>());
  const origin = useRef<Point>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState({ focus, revision, camera: initialCamera, tourCountry: null as string | null });
  const tourClock = useRef({ revision, seconds: 0 });
  const lastTourCamera = useRef(initialCamera);
  const isCurrentView = state.focus === focus && state.revision === revision;
  const camera = isCurrentView ? state.camera : initialCamera;
  const tourCountry = touring && isCurrentView ? state.tourCountry : null;

  useEffect(() => {
    if (!touring || focus !== 'WO') return;
    const surface = element.current;
    if (!surface) return;
    if (tourClock.current.revision !== revision) {
      tourClock.current = { revision, seconds: 0 };
      lastTourCamera.current = initialCamera;
    }

    let frame = 0;
    let last = performance.now();
    const start = last;
    const before = lastTourCamera.current;
    const hitTestContext = document.createElement('canvas').getContext('2d');
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      if (now - last < 32) return;
      tourClock.current.seconds += Math.min(now - last, 65) / 1000;
      last = now;
      const { clientWidth: width, clientHeight: height } = surface!;
      const target = worldTourCamera(tourClock.current.seconds, width, height);
      const t = Math.min(1, (now - start) / 950);
      const mix = t * t * (3 - 2 * t);
      const next = {
        x: before.x + (target.x - before.x) * mix,
        y: before.y + (target.y - before.y) * mix,
        zoom: before.zoom + (target.zoom - before.zoom) * mix,
        direct: true,
      };
      const center = cameraView(width, height, focus, next);
      const country = hitTestContext ? countryAtPoint(hitTestContext, center.x, center.y) : null;
      lastTourCamera.current = next;
      setState(previous => previous.focus === focus && previous.revision === revision
        && previous.camera.x === next.x && previous.camera.y === next.y && previous.camera.zoom === next.zoom
        && previous.tourCountry === country
        ? previous : { focus, revision, camera: next, tourCountry: country });
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [element, focus, revision, touring]);

  const magnification = focusMagnification(focus);
  const updateCamera = useCallback((rect: DOMRect, dx: number, dy: number, factor = 1, anchor?: Point, direct = true) => {
    if (!rect.width || !rect.height) return;
    pauseTour();
    setState(previous => {
      const current = previous.focus === focus && previous.revision === revision ? previous.camera : initialCamera;
      const before = cameraView(rect.width, rect.height, focus, current);
      const zoom = Math.min(maximumZoom / magnification, Math.max(minimumZoom / magnification, current.zoom * factor));
      const next = mapView(rect.width, rect.height, focus, zoom);
      const localX = anchor ? anchor.x - rect.left - rect.width / 2 : 0;
      const localY = anchor ? rect.top + rect.height / 2 - anchor.y : 0;
      const shift = 1 / before.scale - 1 / next.scale;
      const x = Math.max(-179, Math.min(179, before.x - dx / next.scale + localX * shift));
      const y = Math.max(-105, Math.min(88, before.y + dy / next.scale + localY * shift));
      return { focus, revision, camera: { zoom, x: x - next.x, y: y - next.y, direct }, tourCountry: null };
    });
  }, [focus, magnification, revision, pauseTour]);

  useEffect(() => {
    if (!touring) lastTourCamera.current = camera;
  }, [camera, touring]);

  function move(dx: number, dy: number, factor = 1, anchor?: Point, direct = true) {
    const rect = element.current?.getBoundingClientRect();
    if (rect) updateCamera(rect, dx, dy, factor, anchor, direct);
  }

  useEffect(() => {
    const surface = element.current;
    if (!surface) return;
    function wheel(event: WheelEvent) {
      if (event.altKey) return;
      event.preventDefault();
      clearHover();
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 140 : 1;
      if (event.ctrlKey || event.metaKey || (event.deltaMode === 1 && !event.deltaX)) {
        updateCamera(surface!.getBoundingClientRect(), 0, 0, Math.exp(-event.deltaY * multiplier * .009), { x: event.clientX, y: event.clientY });
      } else {
        updateCamera(surface!.getBoundingClientRect(), -event.deltaX * multiplier, -event.deltaY * multiplier);
      }
    }
    // Safari delivers separate native trackpad pinch events.
    let safariScale = 1;
    function start(event: Event) {
      event.preventDefault();
      safariScale = 1;
    }
    function pinch(raw: Event) {
      const event = raw as Event & { scale?: number; clientX?: number; clientY?: number };
      event.preventDefault();
      if (!event.scale) return;
      const anchor = event.clientX === undefined || event.clientY === undefined ? undefined : { x: event.clientX, y: event.clientY };
      updateCamera(surface!.getBoundingClientRect(), 0, 0, event.scale / safariScale, anchor);
      safariScale = event.scale;
    }
    surface.addEventListener('wheel', wheel, { passive: false });
    surface.addEventListener('gesturestart', start, { passive: false });
    surface.addEventListener('gesturechange', pinch, { passive: false });
    return () => {
      surface.removeEventListener('wheel', wheel);
      surface.removeEventListener('gesturestart', start);
      surface.removeEventListener('gesturechange', pinch);
    };
  }, [element, clearHover, updateCamera]);

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    pauseTour();
    const point = { x: event.clientX, y: event.clientY };
    if (!points.current.size) {
      dragged.current = false;
      origin.current = point;
    }
    points.current.set(event.pointerId, point);
    if (points.current.size > 1) {
      dragged.current = true;
      clearHover();
      setDragging(true);
    }
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const before = points.current.get(event.pointerId);
    if (!before) return;
    const after = { x: event.clientX, y: event.clientY };
    points.current.set(event.pointerId, after);
    const partner = [...points.current].find(([id]) => id !== event.pointerId)?.[1];
    const first = origin.current ?? before;
    if (!dragged.current && Math.hypot(first.x - after.x, first.y - after.y) < 5) return;
    if (!dragged.current) {
      dragged.current = true;
      clearHover();
      setDragging(true);
    }
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
    const dx = after.x - before.x;
    const dy = after.y - before.y;
    if (!partner) {
      move(dx, dy);
      return;
    }
    const distance = Math.hypot(before.x - partner.x, before.y - partner.y);
    const scale = distance > 1 ? Math.hypot(after.x - partner.x, after.y - partner.y) / distance : 1;
    move(dx / 2, dy / 2, scale, { x: (before.x + partner.x) / 2, y: (before.y + partner.y) / 2 });
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    points.current.delete(event.pointerId);
    if (!points.current.size) setDragging(false);
  }

  function click(event: MouseEvent<HTMLDivElement>) {
    if (!dragged.current) return;
    event.stopPropagation();
    event.preventDefault();
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    const direction: Record<string, [number, number]> = {
      ArrowLeft: [45, 0], ArrowRight: [-45, 0], ArrowUp: [0, 45], ArrowDown: [0, -45],
    };
    if (event.key === '+' || event.key === '=') move(0, 0, 1.3, undefined, false);
    else if (event.key === '-') move(0, 0, 1 / 1.3, undefined, false);
    else if (event.key === 'Home') reset();
    else if (direction[event.key]) move(...direction[event.key]);
    else return;
    event.preventDefault();
  }

  return { camera, tourCountry, magnification, dragging, move, pointerDown, pointerMove, end, click, keyboard };
}
