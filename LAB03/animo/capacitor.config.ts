import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pe.edu.unsa.animo',
  appName: 'Ánimo',
  webDir: 'dist',
  android: {
    // La aplicación guarda todo en el dispositivo; no necesita red.
    allowMixedContent: false
  }
};

export default config;
