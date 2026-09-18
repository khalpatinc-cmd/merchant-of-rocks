import * as THREE from "three";

/**
 * Shared studio key light. The sparkle shader and the flare scorer both need to
 * agree with the actual directional light, so the vector lives in one place.
 */
export const KEY_LIGHT_POSITION = new THREE.Vector3(2.6, 3.4, 3.2);

/** Normalised direction pointing from the scene toward the key light. */
export const KEY_LIGHT_DIR = KEY_LIGHT_POSITION.clone().normalize();

export const KEY_LIGHT_INTENSITY = 2.1;

export const FILL_LIGHT_POSITION = new THREE.Vector3(-3.1, 0.6, 2.0);
export const RIM_LIGHT_POSITION = new THREE.Vector3(-1.2, 1.4, -3.4);
