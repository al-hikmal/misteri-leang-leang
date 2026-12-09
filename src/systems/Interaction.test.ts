import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { InteractionSystem } from './Interaction';

function createEntry(maxDistance: number) {
  const anchorWorldPos = new THREE.Vector3(0, 0, -2);
  const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  hitMesh.position.copy(anchorWorldPos);
  return { id: 'story_clue', hitMesh, anchorWorldPos, inspectCamPos: new THREE.Vector3(0, 1, 1), inspectLookAt: anchorWorldPos.clone(), maxDistance, payload: { id: 'story_clue', title: 'Petunjuk', category: 'Jurnal' as const, classification: 'Catatan Ekspedisi (Fiksi)' as const, summary: 'Clue', detail: 'Details', visualType: 'journal' as const } };
}

test('interactions respect the configured player proximity range', () => {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 20);
  camera.position.set(0, 0, 0);
  camera.lookAt(0, 0, -1);
  camera.updateMatrixWorld(true);
  const player = new THREE.Vector3(0, 0, 0);
  const interaction = new InteractionSystem();
  const nearby = createEntry(3);
  interaction.register(nearby);
  assert.equal(interaction.update(camera, player)?.id, 'story_clue');
  interaction.clear();
  interaction.register(createEntry(1));
  assert.equal(interaction.update(camera, player), null);
});
