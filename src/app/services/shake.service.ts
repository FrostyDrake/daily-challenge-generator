import { Injectable } from '@angular/core';

export interface ShakeOptions {
  threshold?: number;
  cooldownMs?: number;
}

@Injectable({
  providedIn: 'root',
})
export class ShakeService {
  private readonly defaultThreshold = 16;
  private readonly defaultCooldown = 1200;
  private lastShakeAt = 0;
  private listener: ((event: DeviceMotionEvent) => void) | null = null;

  async start(onShake: () => void, options?: ShakeOptions): Promise<void> {
    if (this.listener) {
      return;
    }

    // On iOS, the browser may require explicit permission for motion sensors.
    await this.requestPermissionIfNeeded();

    const threshold = options?.threshold ?? this.defaultThreshold;
    const cooldownMs = options?.cooldownMs ?? this.defaultCooldown;

    this.listener = (event: DeviceMotionEvent) => {
      const accel = event.accelerationIncludingGravity;
      if (!accel) {
        return;
      }

      const x = accel.x ?? 0;
      const y = accel.y ?? 0;
      const z = accel.z ?? 0;
      const magnitude = Math.sqrt(x * x + y * y + z * z);
      const now = Date.now();

      if (magnitude > threshold && now - this.lastShakeAt > cooldownMs) {
        this.lastShakeAt = now;
        onShake();
      }
    };

    // Listen for motion events and trigger the callback on shake.
    window.addEventListener('devicemotion', this.listener, { passive: true });
  }

  stop(): void {
    // Remove the listener to avoid leaks when leaving the view.
    if (!this.listener) {
      return;
    }

    window.removeEventListener('devicemotion', this.listener);
    this.listener = null;
  }

  private async requestPermissionIfNeeded(): Promise<void> {
    const deviceMotionEvent = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof deviceMotionEvent.requestPermission !== 'function') {
      return;
    }

    try {
      await deviceMotionEvent.requestPermission();
    } catch {
      // Permission request can fail silently; devicemotion events just won't fire.
    }
  }
}
