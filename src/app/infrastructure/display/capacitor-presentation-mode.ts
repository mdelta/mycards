import type { KeepAwakePlugin } from '@capacitor-community/keep-awake';

import type { PresentationMode } from '../../domain/ports/presentation-mode';

/** Android restores the user's brightness for the window when set to -1. */
const USER_BRIGHTNESS = -1;

/** The app's own native plugin (`BrightnessPlugin.kt`); only affects the app's window. */
export interface BrightnessPlugin {
  /** `brightness` from 0 to 1, or -1 for the user's brightness. */
  setBrightness(options: { brightness: number }): Promise<void>;
}

/**
 * `PresentationMode` with the app's brightness plugin and the Capacitor keep-awake plugin. Both only affect the
 * app's own window. Failures (e.g. no web implementation) are ignored so they never delay or
 * block showing the barcode.
 *
 * Calls are counted, and the last `exit()` waits one task before restoring: when swiping to the
 * next card (ADR-0021), Ionic leaves the old card page right before entering the new one, so the
 * user's brightness only returns when no card page enters in between.
 */
export class CapacitorPresentationMode implements PresentationMode {
  constructor(
    private readonly brightness: BrightnessPlugin,
    private readonly keepAwake: Pick<KeepAwakePlugin, 'keepAwake' | 'allowSleep'>,
  ) {}

  private active = 0;

  async enter(): Promise<void> {
    if (++this.active > 1) {
      return;
    }
    await Promise.allSettled([this.brightness.setBrightness({ brightness: 1 }), this.keepAwake.keepAwake()]);
  }

  async exit(): Promise<void> {
    if (this.active === 0 || --this.active > 0) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve));
    if (this.active > 0) {
      return;
    }
    await Promise.allSettled([
      this.brightness.setBrightness({ brightness: USER_BRIGHTNESS }),
      this.keepAwake.allowSleep(),
    ]);
  }
}
