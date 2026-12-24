import type { Map as MLMap } from 'maplibre-gl';

/** The parts of MapLibre's camera that this fix needs. They are not in its public types. */
export interface CameraInternals {
  transform: { elevation: number };
  _requestedCameraState?: { setElevation: (metres: number) => void };
  _updateElevation: (k: number) => void;
  _elevationFreeze: boolean;
}

/**
 * Keep the camera above the ground during and after flights over 3D terrain.
 *
 * MapLibre (seen in 4.7.1 and 5.24.2) works out the ground height on each frame of flyTo and easeTo, then
 * overwrites it with the height from the start of the flight. It also leaves height updates off after landing.
 * The camera then treats the ground as sea level: at Medeu Dam it stopped 90 m above the slope, not about 2 km.
 */
export function keepCameraAboveGround(map: MLMap): void {
  const camera = map as unknown as CameraInternals;
  if (typeof camera._updateElevation !== 'function') return;
  const update = camera._updateElevation;
  camera._updateElevation = function (k) {
    update.call(map, k);
    camera._requestedCameraState?.setElevation(camera.transform.elevation);
  };
  map.on('moveend', () => { camera._elevationFreeze = false; });
}
