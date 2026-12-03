import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildLeangLeangEnvironment } from '../environment/leang-leang/LeangLeangEnvironment.js';
import {
  FINAL_PORTAL,
  GUARDIAN_NPCS,
  KNOWLEDGE_OBJECTS,
  PLAYER_SPAWN,
  TITLE_CAMERA_TOUR,
  groundHeightAt,
} from '../environment/leang-leang/SiteLayoutConfig.js';
import { clampPlayerPosition, getZoneAtPosition } from './gameState';

// Scratch vectors di level modul untuk menghindari alokasi objek di dalam render loop
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _smoothCamPos = new THREE.Vector3();
const _smoothLookAt = new THREE.Vector3();
const _camRayDir = new THREE.Vector3();
const _camRaycaster = new THREE.Raycaster();

function detectSoftwareGl() {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ThreeGameEngine {
  constructor(mountElement, callbacks) {
    this.mountEl = mountElement;
    this.callbacks = callbacks; // { onNearestChange, onZoneChange, onBarrierBump, onInteract, onPositionSave }
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    const skyColor = 0x2a3147; // Senja maros
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(skyColor, 0.0115);

    const width = mountElement.clientWidth || window.innerWidth;
    const height = mountElement.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(56, width / height, 0.15, 320);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'leang-leang-canvas');
    mountElement.appendChild(this.renderer.domElement);

    // Studio/IBL environment reflection agar material metalness/glass tetap hidup
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this._setupLighting();
    this.env = buildLeangLeangEnvironment(this.scene);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Status permainan internal mesin 3D
    this.mode = 'title'; // 'title' | 'playing' | 'modal'
    this.progress = null;
    this.playerPos = { ...PLAYER_SPAWN.position };
    this.playerYaw = PLAYER_SPAWN.yaw;
    this.walkCycle = 0;

    // Kamera orbit di sekitar pemain
    this.camYaw = -Math.PI / 2 - 0.14;
    this.camPitch = 0.34;
    this.camDist = 7.4;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;

    _smoothCamPos.set(-38, 6, 0);
    _smoothLookAt.set(-25, 1.5, 0);

    this.keys = new Set();
    this.nearestTargetId = null;
    this.currentZoneId = 'zona_1';
    this.barrierHintCooldown = 0;
    this.savePosTimer = 0;
    this.elapsed = 0;
    this.lastFrameTime = performance.now();
    this.frameId = 0;
    this.disposed = false;

    this._bindEvents();
    this._tick();
  }

  _setupLighting() {
    // Cahaya langit senja biru keunguan & pantulan tanah hangat
    const hemi = new THREE.HemisphereLight(0x9ab4e8, 0x4b3f36, 0.72);
    this.scene.add(hemi);

    // Matahari senja hangat dari arah barat
    const sun = new THREE.DirectionalLight(0xffb570, 1.65);
    sun.position.set(-45, 36, 28);
    sun.target.position.set(18, 2, -4);
    this.scene.add(sun.target);

    if (!this.isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 160;
      sun.shadow.camera.left = -65;
      sun.shadow.camera.right = 65;
      sun.shadow.camera.top = 35;
      sun.shadow.camera.bottom = -35;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
    }
    this.scene.add(sun);
  }

  _bindEvents() {
    this._onResize = () => {
      if (this.disposed) return;
      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this._onKeyDown = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.mode === 'playing') {
          e.preventDefault();
        }
      }
      if (this.mode === 'playing' && e.code === 'KeyE' && !e.repeat) {
        if (this.nearestTarget) {
          this.callbacks.onInteract?.(this.nearestTarget);
        }
        return;
      }
      this.keys.add(e.code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
      this.isDragging = false;
    };

    const canvas = this.renderer.domElement;
    this._onPointerDown = (e) => {
      if (this.mode !== 'playing') return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };

    this._onPointerMove = (e) => {
      if (!this.isDragging || this.mode !== 'playing') return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.camYaw -= dx * 0.0065;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.005, 0.16, 1.05);
    };

    this._onPointerUp = () => {
      this.isDragging = false;
    };

    this._onWheel = (e) => {
      if (this.mode !== 'playing') return;
      this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.006, 5.2, 16.5);
    };

    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    canvas.addEventListener('wheel', this._onWheel, { passive: true });
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'playing') {
      this.keys.clear();
      this.isDragging = false;
    }
    if (mode === 'playing') {
      _smoothCamPos.set(
        this.playerPos.x - Math.cos(this.camYaw) * this.camDist,
        this.playerPos.y + 4.2,
        this.playerPos.z - Math.sin(this.camYaw) * this.camDist,
      );
      _smoothLookAt.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);
    }
  }

  syncProgress(progressState, teleportPlayer = false) {
    this.progress = progressState;
    if (teleportPlayer && progressState?.playerPos) {
      this.playerPos = {
        x: progressState.playerPos.x,
        y: groundHeightAt(progressState.playerPos.x, progressState.playerPos.z),
        z: progressState.playerPos.z,
      };
      this.env.playerObj.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    }

    // Perbarui penghalang zona
    for (const [unlockZoneStr, bMesh] of Object.entries(this.env.barrierMeshes)) {
      const unlockZoneNum = Number(unlockZoneStr);
      bMesh.visible = progressState.unlockedZone < unlockZoneNum;
    }

    // Perbarui status visual objek pengetahuan (sudah dibaca -> hijau tenang)
    const discoveredSet = new Set(progressState.discoveredKnowledge || []);
    for (const [kId, kObj] of Object.entries(this.env.knowledgeMeshes)) {
      const done = discoveredSet.has(kId);
      kObj.crystalMat.color.setHex(done ? 0x34d399 : 0xfbbf24);
      kObj.crystalMat.emissive.setHex(done ? 0x059669 : 0xd97706);
      kObj.crystalMat.emissiveIntensity = done ? 0.45 : 0.95;
      kObj.ringMat?.color.setHex(done ? 0x34d399 : 0xfbbf24);
    }

    // Perbarui portal cahaya akhir
    const portalReady = (progressState.serpihanCollected?.length || 0) >= 4;
    this.env.portalObj.outerRingMat.color.setHex(portalReady ? 0xfbbf24 : 0x64748b);
    this.env.portalObj.outerRingMat.emissive.setHex(portalReady ? 0xd97706 : 0x1e293b);
    this.env.portalObj.outerRingMat.emissiveIntensity = portalReady ? 0.9 : 0.3;
    this.env.portalObj.innerCoreMat.color.setHex(portalReady ? 0x67e8f9 : 0x38bdf8);
    this.env.portalObj.innerCoreMat.opacity = portalReady ? 0.68 : 0.2;
  }

  _updateMovement(dt) {
    const moveForward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const moveRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    let speed = 0;
    if (moveForward !== 0 || moveRight !== 0) {
      // Arah kamera di bidang XZ
      _forward.set(Math.sin(this.camYaw), 0, Math.cos(this.camYaw)).negate().normalize();
      _right.set(-_forward.z, 0, _forward.x).normalize();

      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_forward, moveForward);
      _moveDir.addScaledVector(_right, moveRight);
      if (_moveDir.lengthSq() > 0.0001) {
        _moveDir.normalize();
        const walkSpeed = 8.4;
        const nextX = this.playerPos.x + _moveDir.x * walkSpeed * dt;
        const nextZ = this.playerPos.z + _moveDir.z * walkSpeed * dt;

        const unlocked = this.progress?.unlockedZone ?? 1;
        const clamped = clampPlayerPosition(
          this.playerPos.x,
          this.playerPos.z,
          nextX,
          nextZ,
          unlocked,
        );

        if (clamped.blockedByBarrier && this.barrierHintCooldown <= 0) {
          this.barrierHintCooldown = 1.6;
          this.callbacks.onBarrierBump?.(clamped.blockedByBarrier);
        }

        const dx = clamped.x - this.playerPos.x;
        const dz = clamped.z - this.playerPos.z;
        const movedDist = Math.hypot(dx, dz);
        speed = movedDist / Math.max(dt, 0.001);

        this.playerPos.x = clamped.x;
        this.playerPos.y = clamped.y;
        this.playerPos.z = clamped.z;

        const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-12 * dt));
        this.walkCycle += movedDist * 2.8;
      }
    }

    // Terapkan ke model pemain
    const p = this.env.playerObj;
    p.group.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    p.group.rotation.y = this.playerYaw;

    const swing = speed > 0.4 ? Math.sin(this.walkCycle) * 0.48 : 0;
    const damp = 1 - Math.exp(-14 * dt);
    p.leftLeg.rotation.x += (swing - p.leftLeg.rotation.x) * damp;
    p.rightLeg.rotation.x += (-swing - p.rightLeg.rotation.x) * damp;
    p.leftArm.rotation.x += (-swing * 0.75 - p.leftArm.rotation.x) * damp;
    p.rightArm.rotation.x += (swing * 0.75 - p.rightArm.rotation.x) * damp;
    p.bodyRoot.position.y = speed > 0.4 ? Math.abs(Math.sin(this.walkCycle)) * 0.07 : 0;

    // Cek perpindahan zona
    const zone = getZoneAtPosition(this.playerPos.x);
    if (zone.id !== this.currentZoneId) {
      this.currentZoneId = zone.id;
      this.callbacks.onZoneChange?.(zone);
    }

    // Simpan koordinat berkala
    this.savePosTimer += dt;
    if (this.savePosTimer >= 1.5) {
      this.savePosTimer = 0;
      this.callbacks.onPositionSave?.({ ...this.playerPos });
    }
  }

  _updateNearestInteractable() {
    let best = null;
    let bestDist = Infinity;

    for (const k of KNOWLEDGE_OBJECTS) {
      const d = Math.hypot(
        this.playerPos.x - k.position.x,
        this.playerPos.z - k.position.z,
      );
      if (d < 2.85 && Math.abs(this.playerPos.y - k.position.y) < 2.2 && d < bestDist) {
        bestDist = d;
        best = { type: 'knowledge', id: k.id, zoneId: k.zoneId, label: `Baca: ${k.label}` };
      }
    }

    for (const npc of GUARDIAN_NPCS) {
      const d = Math.hypot(
        this.playerPos.x - npc.position.x,
        this.playerPos.z - npc.position.z,
      );
      if (d < 3.1 && Math.abs(this.playerPos.y - npc.position.y) < 2.2 && d < bestDist) {
        bestDist = d;
        best = { type: 'npc', id: npc.id, zoneId: npc.zoneId, label: `Bicara: ${npc.name}` };
      }
    }

    const dp = Math.hypot(
      this.playerPos.x - FINAL_PORTAL.position.x,
      this.playerPos.z - FINAL_PORTAL.position.z,
    );
    if (dp < 3.2 && Math.abs(this.playerPos.y - FINAL_PORTAL.position.y) < 2.5 && dp < bestDist) {
      best = {
        type: 'portal',
        id: FINAL_PORTAL.id,
        zoneId: FINAL_PORTAL.zoneId,
        label: 'Masuk Portal Cahaya Gua Akhir',
      };
    }

    this.nearestTarget = best;
    const nextId = best?.id ?? null;
    if (nextId !== this.nearestTargetId) {
      this.nearestTargetId = nextId;
      this.callbacks.onNearestChange?.(best);
    }
  }

  _updateAmbientWorld(dt) {
    this.elapsed += dt;
    // Animasi mengambang kristal objek pengetahuan
    for (const kObj of Object.values(this.env.knowledgeMeshes)) {
      kObj.beacon.rotation.y += dt * 1.4;
      kObj.beacon.position.y = 2.15 + Math.sin(this.elapsed * 2.2 + kObj.group.position.x) * 0.1;
    }
    // Animasi roh penjaga
    for (const npcObj of Object.values(this.env.npcMeshes)) {
      npcObj.halo.rotation.z += dt * 1.1;
      npcObj.group.position.y =
        groundHeightAt(npcObj.group.position.x, npcObj.group.position.z) +
        Math.sin(this.elapsed * 1.8 + npcObj.group.position.x) * 0.12;
    }
    // Animasi portal gua akhir
    this.env.portalObj.outerRing.rotation.z += dt * 0.65;
    // Partikel spiritual di gua
    const posAttr = this.env.spiritualParticles.points.geometry.attributes.position;
    for (let i = 0; i < this.env.spiritualParticles.count; i += 1) {
      let y = posAttr.getY(i) + dt * 0.32;
      const maxY = i >= 45 ? 9.5 : 5.0;
      const minY = i >= 45 ? 5.0 : 0.6;
      if (y > maxY) y = minY;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  _updateCamera(dt) {
    if (this.mode === 'title') {
      const ang = 1.15 + this.elapsed * 0.12;
      const tx = TITLE_CAMERA_TOUR.center.x + Math.cos(ang) * TITLE_CAMERA_TOUR.radiusX;
      const tz = TITLE_CAMERA_TOUR.center.z + Math.sin(ang) * TITLE_CAMERA_TOUR.radiusZ;
      this.camera.position.set(tx, TITLE_CAMERA_TOUR.height, tz);
      this.camera.lookAt(TITLE_CAMERA_TOUR.center.x, 2.5, TITLE_CAMERA_TOUR.center.z);
      return;
    }

    const horizontalDist = Math.cos(this.camPitch) * this.camDist;
    const verticalDist = Math.sin(this.camPitch) * this.camDist;
    _desiredCamPos.set(
      this.playerPos.x + Math.sin(this.camYaw) * horizontalDist,
      this.playerPos.y + 1.5 + verticalDist,
      this.playerPos.z + Math.cos(this.camYaw) * horizontalDist,
    );
    // Jaga agar kamera tidak menembus lantai
    const camGround = groundHeightAt(_desiredCamPos.x, _desiredCamPos.z) + 0.9;
    if (_desiredCamPos.y < camGround) _desiredCamPos.y = camGround;

    _desiredLookAt.set(this.playerPos.x, this.playerPos.y + 1.45, this.playerPos.z);

    // Tarik kamera mendekat jika terhalang gerbang, bangunan, tebing, atau atap gua
    _camRayDir.subVectors(_desiredCamPos, _desiredLookAt);
    const fullDist = _camRayDir.length();
    if (fullDist > 0.01 && this.env.cameraOccluders?.length) {
      _camRayDir.divideScalar(fullDist);
      _camRaycaster.set(_desiredLookAt, _camRayDir);
      _camRaycaster.near = 0.2;
      _camRaycaster.far = fullDist;
      const hits = _camRaycaster.intersectObjects(this.env.cameraOccluders, true);
      if (hits.length > 0) {
        const pullDist = Math.max(1.8, hits[0].distance - 0.55);
        _desiredCamPos.copy(_desiredLookAt).addScaledVector(_camRayDir, pullDist);
      }
    }

    const k = 1 - Math.exp(-10 * dt);
    _smoothCamPos.lerp(_desiredCamPos, k);
    _smoothLookAt.lerp(_desiredLookAt, k);

    this.camera.position.copy(_smoothCamPos);
    this.camera.lookAt(_smoothLookAt);
  }

  _afterDraw(cb) {
    const gl = this.renderer.getContext();
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  _tick = () => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastFrameTime) / 1000;
    this.lastFrameTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (this.barrierHintCooldown > 0) {
      this.barrierHintCooldown = Math.max(0, this.barrierHintCooldown - dt);
    }

    if (this.mode === 'playing') {
      this._updateMovement(dt);
      this._updateNearestInteractable();
    }
    this._updateAmbientWorld(dt);
    this._updateCamera(dt);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this._afterDraw(this._tick);
    } else {
      this.frameId = window.requestAnimationFrame(this._tick);
    }
  };

  dispose() {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    canvas.removeEventListener('wheel', this._onWheel);

    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.renderer.dispose();
    if (canvas.parentElement === this.mountEl) {
      this.mountEl.removeChild(canvas);
    }
  }
}
