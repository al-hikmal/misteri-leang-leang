import type * as THREE from 'three';

export class GameLoop {
  private startTimeMs = 0;
  private lastTimeMs = 0;
  private running = false;
  private frameId = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  public currentFps = 60;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private isSoftwareGl: boolean,
    private onTick: (dt: number, elapsed: number) => void,
  ) {}

  public start(): void {
    if (this.running) return;
    this.running = true;
    const now = performance.now();
    this.startTimeMs = now;
    this.lastTimeMs = now;
    this.scheduleNext(true);
  }

  public stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private scheduleNext(immediateFirst = false): void {
    if (!this.running) return;
    if (this.isSoftwareGl && !immediateFirst) {
      this.afterDraw(() => {
        if (this.running) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick = (): void => {
    if (!this.running) return;
    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastTimeMs) / 1000);
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, this.isSoftwareGl ? 0.12 : 0.05);
    const elapsed = (now - this.startTimeMs) / 1000;

    this.fpsAccum += rawDt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    this.onTick(dt, elapsed);
    this.scheduleNext();
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!this.running) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }
}
