import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.waktusolat.app',
  appName: 'WaktuSolat',
  webDir: 'out',
  server: { androidScheme: 'https' },
  android: {
    allowMixedContent: true,
  },
};

export default config;
