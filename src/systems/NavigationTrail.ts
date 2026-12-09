import * as THREE from 'three';
import { computeLevel1GroundHeight, type CollisionWorld } from '../player/Collision';
import type { MissionGuidance } from './MissionGuidance';
import { ALTAR_SCENE_SCALE, ALTAR_WORLD_POSITION, ALTAR_WORLD_YAW } from '../environment/leang-leang/SiteLayoutConfig';

interface Waypoint { id: string; position: THREE.Vector3; links: string[] }

const ALTAR_CENTER = new THREE.Vector3(...ALTAR_WORLD_POSITION);
ALTAR_CENTER.y = computeLevel1GroundHeight(ALTAR_CENTER.x, ALTAR_CENTER.z);
const altarPoint = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z)
    .multiplyScalar(ALTAR_SCENE_SCALE)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), ALTAR_WORLD_YAW)
    .add(ALTAR_CENTER);

const WAYPOINTS: Waypoint[] = [
  { id: 'gate', position: new THREE.Vector3(0, 0, 0), links: ['entry', 'security', 'visitor-cross'] },
  { id: 'entry', position: new THREE.Vector3(0, 0, 8), links: ['gate'] },
  { id: 'security', position: new THREE.Vector3(-11.5, 0, 2.5), links: ['gate', 'info'] },
  { id: 'camp-path', position: new THREE.Vector3(-13, 0, 18), links: ['entry', 'camp'] },
  { id: 'camp', position: new THREE.Vector3(-28, 0, 23), links: ['camp-path'] },
  { id: 'visitor-spine', position: new THREE.Vector3(0, 0, -18), links: ['gate', 'visitor-bola-approach', 'visitor-cross'] },
  { id: 'visitor-bola-approach', position: new THREE.Vector3(0, 0, -13), links: ['visitor-spine', 'bola-leppangeng'] },
  { id: 'bola-leppangeng', position: new THREE.Vector3(7.4, 0, -13), links: ['visitor-bola-approach'] },
  { id: 'visitor-cross', position: new THREE.Vector3(0, 0, -32.5), links: ['visitor-spine', 'visitor-east', 'visitor-spine-middle'] },
  { id: 'visitor-west', position: new THREE.Vector3(-36, 0, -32.5), links: ['visitor-west-edge', 'visitor-loop-west'] },
  { id: 'visitor-west-edge', position: new THREE.Vector3(-12, 0, -32.5), links: ['visitor-west', 'altar-mark', 'visitor-loop-inner', 'info-approach'] },
  { id: 'altar-mark', position: new THREE.Vector3(-48, 0, -27), links: ['visitor-west'] },
  { id: 'visitor-loop-west', position: new THREE.Vector3(-36, 0, -54.5), links: ['visitor-west', 'visitor-garden-mouth', 'visitor-loop-south', 'altar-approach'] },
  { id: 'visitor-garden-mouth', position: new THREE.Vector3(-32, 0, -57), links: ['visitor-loop-west', 'garden'] },
  { id: 'visitor-loop-south', position: new THREE.Vector3(-13.5, 0, -54.5), links: ['visitor-loop-west', 'visitor-tree-detour-west', 'visitor-service'] },
  { id: 'visitor-loop-inner', position: new THREE.Vector3(-13.5, 0, -32.5), links: ['visitor-west-edge', 'visitor-loop-south', 'info-approach'] },
  { id: 'visitor-service', position: new THREE.Vector3(-15, 0, -39), links: ['visitor-loop-south', 'facility'] },
  { id: 'info-approach', position: new THREE.Vector3(-12.5, 0, -26), links: ['visitor-west-edge', 'visitor-loop-inner', 'info'] },
  { id: 'info', position: new THREE.Vector3(-22, 0, -26), links: ['security', 'info-approach'] },
  { id: 'facility', position: new THREE.Vector3(-22, 0, -44), links: ['visitor-service'] },
  { id: 'visitor-spine-middle', position: new THREE.Vector3(0, 0, -46), links: ['visitor-cross', 'visitor-spine-south'] },
  { id: 'visitor-tree-detour-west', position: new THREE.Vector3(-13.5, 0, -57), links: ['visitor-loop-south', 'visitor-tree-detour-east'] },
  { id: 'visitor-tree-detour-east', position: new THREE.Vector3(4.5, 0, -57), links: ['visitor-tree-detour-west', 'visitor-spine-south'] },
  { id: 'visitor-spine-south', position: new THREE.Vector3(4.5, 0, -54.5), links: ['visitor-spine-middle', 'visitor-tree-detour-east', 'visitor-east-south', 'bridge-west'] },
  { id: 'visitor-east', position: new THREE.Vector3(8, 0, -32.5), links: ['visitor-cross', 'visitor-east-south'] },
  { id: 'visitor-east-south', position: new THREE.Vector3(8, 0, -54.5), links: ['visitor-east', 'visitor-spine-south'] },
  { id: 'bridge-west', position: new THREE.Vector3(4.5, 0, -75), links: ['visitor-spine-south', 'bridge'] },
  { id: 'garden', position: new THREE.Vector3(-18, 0, -77), links: ['visitor-garden-mouth', 'bridge'] },
  { id: 'bridge', position: new THREE.Vector3(10.5, 0.5, -75), links: ['bridge-west', 'bridge-east', 'garden'] },
  { id: 'bridge-east', position: new THREE.Vector3(16.5, 0, -75), links: ['bridge', 'pettae-eastbank', 'toana-path'] },
  { id: 'pettae-eastbank', position: new THREE.Vector3(20, 0, -75), links: ['bridge-east', 'pettae-approach'] },
  { id: 'pettae-approach', position: new THREE.Vector3(32, 0, -42), links: ['pettae-eastbank', 'pettae-entry'] },
  { id: 'pettae-entry', position: new THREE.Vector3(38.5, 0, -40), links: ['pettae-approach'] },
  { id: 'toana-path', position: new THREE.Vector3(24, 0, -75), links: ['bridge-east', 'pettakere-west', 'toana-approach'] },
  { id: 'toana-approach', position: new THREE.Vector3(26.5, 0, -100), links: ['toana-path', 'bola-toana'] },
  { id: 'pettakere-west', position: new THREE.Vector3(24, 0, -91), links: ['toana-path', 'pettakere-approach'] },
  { id: 'pettakere-approach', position: new THREE.Vector3(40, 0, -91), links: ['pettakere-west', 'pettakere-entry'] },
  { id: 'pettakere-entry', position: new THREE.Vector3(40, 0, -84), links: ['pettakere-approach', 'river-interior'] },
  { id: 'river-interior', position: new THREE.Vector3(41, 0, -91), links: ['pettakere-entry'] },
  { id: 'altar-approach', position: altarPoint(0, 0, 36), links: ['visitor-loop-west', 'altar'] },
  { id: 'altar', position: altarPoint(0, 0, 0), links: ['altar-approach'] },
  { id: 'bola-toana', position: new THREE.Vector3(26.5, 0, -104), links: ['toana-approach'] },
];

function routeBetween(startId: string, targetId: string): Waypoint[] {
  const byId = new Map(WAYPOINTS.map((node) => [node.id, node]));
  const distance = new Map<string, number>([[startId, 0]]);
  const previous = new Map<string, string>();
  const open = new Set(WAYPOINTS.map((node) => node.id));
  while (open.size) {
    let current: string | undefined;
    let best = Infinity;
    for (const id of open) {
      const cost = distance.get(id) ?? Infinity;
      if (cost < best) { current = id; best = cost; }
    }
    if (!current || best === Infinity || current === targetId) break;
    open.delete(current);
    const node = byId.get(current);
    if (!node) continue;
    for (const nextId of node.links) {
      const next = byId.get(nextId);
      if (!next || !open.has(nextId)) continue;
      const cost = best + node.position.distanceTo(next.position);
      if (cost < (distance.get(nextId) ?? Infinity)) { distance.set(nextId, cost); previous.set(nextId, current); }
    }
  }
  const path: Waypoint[] = [];
  let cursor: string | undefined = targetId;
  while (cursor) {
    const node = byId.get(cursor);
    if (node) path.unshift(node);
    if (cursor === startId) break;
    cursor = previous.get(cursor);
  }
  return path;
}

export class NavigationTrailSystem {
  public readonly root = new THREE.Group();
  private readonly trailMaterial = new THREE.LineDashedMaterial({ color: 0x36e0d0, dashSize: 1.1, gapSize: 0.55, transparent: true, opacity: 0.9, depthTest: true });
  private readonly targetMaterial = new THREE.MeshStandardMaterial({ color: 0x9cfaf0, emissive: 0x16cdbd, emissiveIntensity: 1.8, roughness: 0.32 });
  private readonly markers: THREE.Mesh[] = [];
  private readonly markerBaseY = new WeakMap<THREE.Mesh, number>();
  private line: THREE.Line | null = null;
  private elapsed = 0;
  private refresh = 0;
  private signature = '';
  private routeLength = 0;
  private routeBearing = 0;

  constructor(scene: THREE.Scene) {
    this.root.name = 'MissionNavigationTrail';
    scene.add(this.root);
  }

  public get distanceMeters(): number { return this.routeLength; }
  public get bearingDegrees(): number { return this.routeBearing; }

  public update(dt: number, elapsed: number, player: THREE.Vector3, guidance: MissionGuidance | null, world: CollisionWorld, enabled: boolean): void {
    this.elapsed += dt;
    this.refresh -= dt;
    if (!guidance) { this.root.visible = false; return; }
    this.root.visible = enabled;
    const nearest = WAYPOINTS.reduce((best, node) => player.distanceTo(node.position) < player.distanceTo(best.position) ? node : best, WAYPOINTS[0]);
    const targetNode = WAYPOINTS.reduce((best, node) => guidance.target.distanceTo(node.position) < guidance.target.distanceTo(best.position) ? node : best, WAYPOINTS[0]);
    const nextSignature = `${guidance.objectiveId}|${nearest.id}|${targetNode.id}`;
    if (nextSignature !== this.signature || this.refresh <= 0) {
      this.signature = nextSignature;
      this.refresh = 0.65;
      this.rebuild(player, guidance.target, routeBetween(nearest.id, targetNode.id), world);
    }
    this.trailMaterial.dashOffset = -(elapsed * 1.4 % 1.65);
    for (let i = 0; i < this.markers.length; i++) {
      const marker = this.markers[i];
      marker.position.y = (this.markerBaseY.get(marker) ?? marker.position.y) + Math.sin(this.elapsed * 2.3 + i * 0.7) * 0.09;
      marker.scale.setScalar(0.85 + Math.sin(this.elapsed * 2.8 + i) * 0.08);
    }
  }

  private rebuild(player: THREE.Vector3, target: THREE.Vector3, graphPath: Waypoint[], world: CollisionWorld): void {
    if (this.line) { this.root.remove(this.line); this.line.geometry.dispose(); }
    for (const marker of this.markers) { this.root.remove(marker); marker.geometry.dispose(); }
    this.markers.length = 0;
    const points = [new THREE.Vector3(player.x, player.y + 0.12, player.z)];
    // If a target is not connected to the authored waypoint graph, stop at the
    // reachable graph endpoint instead of drawing a misleading straight line.
    const reachable = graphPath.length > 0;
    for (const node of graphPath) {
      if (points.at(-1)!.distanceTo(node.position) > 0.8) points.push(node.position.clone());
    }
    if (reachable && points.at(-1)!.distanceTo(target) > 0.35) points.push(target.clone());
    const firstStep = points[1] ?? points[0];
    this.routeBearing = (THREE.MathUtils.radToDeg(Math.atan2(firstStep.x - player.x, -(firstStep.z - player.z))) + 360) % 360;
    const sampled: THREE.Vector3[] = [];
    this.routeLength = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const from = points[i]; const to = points[i + 1];
      const steps = Math.max(2, Math.ceil(from.distanceTo(to) / 1.6));
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        const x = THREE.MathUtils.lerp(from.x, to.x, t);
        const z = THREE.MathUtils.lerp(from.z, to.z, t);
        const groundY = world.getGroundHeight(x, z, player.y);
        const point = new THREE.Vector3(x, Math.max(groundY, 0) + 0.11, z);
        if (sampled.length) this.routeLength += sampled.at(-1)!.distanceTo(point);
        sampled.push(point);
      }
    }
    if (reachable) sampled.push(new THREE.Vector3(target.x, Math.max(world.getGroundHeight(target.x, target.z, target.y), target.y) + 0.12, target.z));
    this.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(sampled), this.trailMaterial);
    this.line.computeLineDistances();
    this.line.renderOrder = 2;
    this.root.add(this.line);
    for (let i = 1; i < points.length - 1; i++) this.addMarker(points[i], 0.09);
    if (reachable) this.addMarker(target, 0.23);
  }

  private addMarker(position: THREE.Vector3, radius: number): void {
    const marker = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 8), this.targetMaterial);
    marker.position.copy(position);
    marker.position.y += 0.2;
    this.markerBaseY.set(marker, marker.position.y);
    marker.castShadow = false;
    marker.userData.disposeMaterial = false;
    this.markers.push(marker);
    this.root.add(marker);
  }

  public dispose(): void {
    if (this.line) this.line.geometry.dispose();
    for (const marker of this.markers) marker.geometry.dispose();
    this.trailMaterial.dispose();
    this.targetMaterial.dispose();
    this.root.removeFromParent();
  }
}
