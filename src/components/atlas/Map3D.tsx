'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import { BufferGeometry, Float32BufferAttribute, OrthographicCamera, Path, Shape, ShapeGeometry } from 'three';
import {
  GRID, HIGHLIGHT, NO_DATA, OUTLINE, atView, cameraView, graticule, mapCountries, smoothView,
  type MapCountry, type MapRendererProps, type View,
} from './geometry';

const cameraOptions = { position: [0, 0, 220] as [number, number, number], far: 400 };

function cameraPosition(camera: OrthographicCamera, view: View) {
  camera.position.set(view.x, view.y, 220);
  camera.zoom = view.scale;
  camera.updateProjectionMatrix();
}

function CameraRig({ focus, camera: position, reduceMotion }: Pick<MapRendererProps, 'focus' | 'camera' | 'reduceMotion'>) {
  const { camera, size, invalidate } = useThree();
  const current = useRef<View | null>(null);
  const target = cameraView(size.width, size.height, focus, position);

  useFrame((_, delta) => {
    if (!(camera instanceof OrthographicCamera)) return;
    const before = current.current ?? target;
    const moving = !reduceMotion && !position.direct && !atView(before, target);
    const view = moving ? smoothView(before, target, Math.min(delta, 0.05)) : target;
    current.current = view;
    cameraPosition(camera, view);
    if (moving) invalidate();
  });

  return null;
}

function createLines(lines: Array<Array<[number, number]>>) {
  const vertices: number[] = [];
  for (const line of lines) {
    for (let index = 1; index < line.length; index += 1) {
      vertices.push(...line[index - 1], 0, ...line[index], 0);
    }
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3));
}

function createArea(country: MapCountry) {
  const shapes = country.polygons.flatMap(([outline, ...holes]) => {
    if (!outline || outline.length < 4) return [];
    const shape = new Shape();
    shape.moveTo(...outline[0]);
    for (const point of outline.slice(1)) shape.lineTo(...point);
    for (const ring of holes) {
      if (ring.length < 4) continue;
      const hole = new Path();
      hole.moveTo(...ring[0]);
      for (const point of ring.slice(1)) hole.lineTo(...point);
      shape.holes.push(hole);
    }
    return [shape];
  });
  return new ShapeGeometry(shapes);
}

function Scene({ onLost, ...props }: MapRendererProps & { onLost: () => void }) {
  const { gl } = useThree();
  const geometry = useMemo(() => {
    const land = mapCountries.map(country => ({ country, shape: createArea(country) }));
    const grid = createLines(graticule);
    const boundaries = createLines(mapCountries.flatMap(country => country.polygons.flat()));
    return { land, grid, boundaries };
  }, []);
  const { focus, colors, comparison, selected, onPick, onHover, camera, reduceMotion } = props;
  const selection = useMemo(() => createLines(mapCountries.flatMap(country => (
    country.code === selected || country.code === comparison ? country.polygons.flat() : []
  ))), [selected, comparison]);

  useEffect(() => {
    gl.domElement.addEventListener('webglcontextlost', onLost);
    return () => gl.domElement.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);

  useEffect(() => () => selection.dispose(), [selection]);
  useEffect(() => () => {
    for (const { shape } of geometry.land) shape.dispose();
    geometry.grid.dispose();
    geometry.boundaries.dispose();
  }, [geometry]);

  return (
    <>
      <CameraRig focus={focus} camera={camera} reduceMotion={reduceMotion} />
      <lineSegments geometry={geometry.grid} position={[0, 0, -2]}>
        <lineBasicMaterial color={GRID} />
      </lineSegments>
      {geometry.land.map(({ shape, country: { code, id } }) => (
        <mesh
          key={id}
          geometry={shape}
          onClick={code ? event => { event.stopPropagation(); onPick(code); } : undefined}
          onPointerOver={code ? event => { event.stopPropagation(); onHover(code); } : undefined}
          onPointerOut={code ? () => onHover(null) : undefined}
        >
          <meshBasicMaterial color={(code && colors[code]) || NO_DATA} />
        </mesh>
      ))}
      <lineSegments geometry={geometry.boundaries} position={[0, 0, 1]}>
        <lineBasicMaterial color={OUTLINE} />
      </lineSegments>
      <lineSegments geometry={selection} position={[0, 0, 2]}>
        <lineBasicMaterial color={HIGHLIGHT} />
      </lineSegments>
    </>
  );
}

function Map3D({ onReady, onLost, ...props }: MapRendererProps & {
  onReady: () => void;
  onLost: () => void;
}) {
  return (
    <Canvas
      aria-hidden="true"
      orthographic
      flat
      frameloop="demand"
      camera={cameraOptions}
      dpr={[1, 1.5]}
      gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
      onCreated={onReady}
      fallback={null}
    >
      <Scene {...props} onLost={onLost} />
    </Canvas>
  );
}

export default memo(Map3D);
