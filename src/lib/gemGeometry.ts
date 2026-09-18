import * as THREE from "three";

/**
 * Round-brilliant approximation with 8-fold symmetry.
 * Flat shaded (non-indexed, face normals) so every facet catches the key light
 * independently — that is what sells the sparkle at 1–2 px on screen.
 *
 * Budget: 8 (table) + 16 (crown) + 8 (pavilion) = 32 triangles.
 * Table faces +Y; the girdle sits at y = 0 so instances can be pushed along a
 * surface normal without the stone floating.
 */
export function createGemGeometry(radius = 1): THREE.BufferGeometry {
  const SEG = 8;
  const girdleR = radius;
  const tableR = radius * 0.56;
  const crownH = radius * 0.42;
  const pavilionH = radius * 0.95;

  const girdle: THREE.Vector3[] = [];
  const table: THREE.Vector3[] = [];
  for (let i = 0; i < SEG; i++) {
    const a = (i / SEG) * Math.PI * 2;
    girdle.push(new THREE.Vector3(Math.cos(a) * girdleR, 0, Math.sin(a) * girdleR));
    // Table octagon is rotated half a step: gives the classic kite facets.
    const b = a + Math.PI / SEG;
    table.push(new THREE.Vector3(Math.cos(b) * tableR, crownH, Math.sin(b) * tableR));
  }
  const culet = new THREE.Vector3(0, -pavilionH, 0);
  const tableCenter = new THREE.Vector3(0, crownH, 0);

  const positions: number[] = [];
  const push = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  for (let i = 0; i < SEG; i++) {
    const g0 = girdle[i]!;
    const g1 = girdle[(i + 1) % SEG]!;
    const t0 = table[i]!;
    const t1 = table[(i + 1) % SEG]!;

    // Table fan
    push(tableCenter, t0, t1);
    // Crown: kite + upper girdle facet
    push(g0, t0, t1);
    push(g0, t1, g1);
    // Pavilion
    push(g1, culet, g0);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals(); // non-indexed => flat per-facet normals
  geometry.computeBoundingSphere();
  return geometry;
}
