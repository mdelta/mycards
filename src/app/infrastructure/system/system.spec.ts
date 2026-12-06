import { CapacitorAppInfo } from './capacitor-app-info';
import { SystemClock } from './system-clock';
import { UuidGenerator } from './uuid-generator';

describe('system adapters', () => {
  it('SystemClock returns the current time as ISO-8601', () => {
    const before = Date.now();
    const now = Date.parse(new SystemClock().now());

    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });

  it('UuidGenerator returns distinct UUIDs', () => {
    const ids = new UuidGenerator();

    expect(ids.newId()).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids.newId()).not.toBe(ids.newId());
  });
});

describe('CapacitorAppInfo', () => {
  const ANDROID_14 = { userAgent: 'Mozilla/5.0 (Linux; Android 14; sdk_gphone64_x86_64 Build/UE1A; wv) Chrome/131' };
  const app = {
    getInfo: vi.fn(async () => ({ name: 'MyCards', id: 'de.orisian.apps.mycards', version: '1.2', build: '7' })),
  };

  it('shows version name and build number of the installed app', async () => {
    expect(await new CapacitorAppInfo(app, true, ANDROID_14).version()).toBe('1.2 (7)');
  });

  it('reads the Android version from client hints, else from the user agent', async () => {
    const hints = {
      ...ANDROID_14,
      userAgentData: { getHighEntropyValues: async () => ({ platformVersion: '15.0.0' }) },
    };
    expect(await new CapacitorAppInfo(app, true, hints).androidVersion()).toBe('15');
    expect(await new CapacitorAppInfo(app, true, ANDROID_14).androidVersion()).toBe('14');
    const failing = {
      ...ANDROID_14,
      userAgentData: {
        getHighEntropyValues: async (): Promise<{ platformVersion?: string }> => {
          throw new Error('not allowed');
        },
      },
    };
    expect(await new CapacitorAppInfo(app, true, failing).androidVersion()).toBe('14');
    expect(
      await new CapacitorAppInfo(app, true, { userAgent: 'Mozilla/5.0 (X11; Linux)' }).androidVersion(),
    ).toBeUndefined();
    expect(await new CapacitorAppInfo(app, false, ANDROID_14).androidVersion()).toBeUndefined();
  });

  it('has no version in the browser', async () => {
    expect(await new CapacitorAppInfo(app, false, ANDROID_14).version()).toBeUndefined();
    expect(app.getInfo).not.toHaveBeenCalled();
  });
});
