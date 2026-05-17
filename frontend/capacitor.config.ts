import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.waktusolat.app',
  appName: 'WaktuSolat',
  webDir: 'out',
  server: { androidScheme: 'http' },
  android: {
    allowMixedContent: true,
  },
};

export default config;
