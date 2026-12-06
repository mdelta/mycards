import type { AppPlugin } from '@capacitor/app';

import type { AppInfo } from '../../domain/ports/app-info';

/** The WebView's user agent; `userAgentData` (client hints) is not reduced like the user agent string. */
export interface UserAgentSource {
  readonly userAgent: string;
  readonly userAgentData?: {
    getHighEntropyValues(hints: string[]): Promise<{ platformVersion?: string }>;
  };
}

/** Version of the installed Android app via `@capacitor/app`; Android version from the WebView. */
export class CapacitorAppInfo implements AppInfo {
  constructor(
    private readonly app: Pick<AppPlugin, 'getInfo'>,
    private readonly native: boolean,
    private readonly userAgent: UserAgentSource,
  ) {}

  async version(): Promise<string | undefined> {
    if (!this.native) {
      return undefined;
    }
    const { version, build } = await this.app.getInfo();
    return `${version} (${build})`;
  }

  async androidVersion(): Promise<string | undefined> {
    if (!this.native) {
      return undefined;
    }
    try {
      const values = await this.userAgent.userAgentData?.getHighEntropyValues(['platformVersion']);
      if (values?.platformVersion) {
        return values.platformVersion.replace(/(\.0)+$/, '');
      }
    } catch {
      // Falls back to the user agent string.
    }
    return /Android (\d+(?:\.\d+)*)/.exec(this.userAgent.userAgent)?.[1];
  }
}
