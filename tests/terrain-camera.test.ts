import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { keepCameraAboveGround, type CameraInternals } from '@/lib/terrain-camera';

function fakeMap() {
  const requested = { elevation: 0, setElevation(m: number) { this.elevation = m; } };
  const listeners: Record<string, () => void> = {};
  const map = {
    transform: { elevation: 0 },
    _requestedCameraState: requested as typeof requested | undefined,
    _elevationFreeze: true,
    _updateElevation(k: number) { this.transform.elevation = 2000 * k; },
    on(name: string, fn: () => void) { listeners[name] = fn; },
  };
  return { map, requested, listeners };
}

describe('3D camera height', () => {
  it('carries the ground height into the requested camera on every frame', () => {
    const { map, requested } = fakeMap();
    keepCameraAboveGround(map as any);
    map._updateElevation(0.5);
    expect(requested.elevation).toBe(1000);
    map._updateElevation(1);
    expect(requested.elevation).toBe(2000);
  });

  it('turns height updates back on after landing', () => {
    const { map, listeners } = fakeMap();
    keepCameraAboveGround(map as any);
    listeners.moveend();
    expect(map._elevationFreeze).toBe(false);
  });

  it('does nothing harmful without a requested camera or without the internals', () => {
    const { map } = fakeMap();
    map._requestedCameraState = undefined;
    keepCameraAboveGround(map as any);
    expect(() => map._updateElevation(1)).not.toThrow();
    expect(() => keepCameraAboveGround({ on() {} } as any)).not.toThrow();
  });

  it('still matches the installed MapLibre', () => {
    // These names are internal to MapLibre. If an upgrade renames them, check the 3D flights again.
    const source = readFileSync('node_modules/maplibre-gl/src/ui/camera.ts', 'utf8');
    const names: (keyof CameraInternals)[] = ['_requestedCameraState', '_updateElevation', '_elevationFreeze'];
    names.forEach((name) => expect(source).toContain(name));
  });
});
