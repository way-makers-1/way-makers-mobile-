import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.waymakers.app',
  appName: 'Way Makers',
  webDir: 'public',
  server: {
    url: 'https://way-makers.pages.dev',
    cleartext: true
  }
};

export default config;
