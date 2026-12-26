import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ke.co.obedtech.snapdl',
  appName: 'SnapDL',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#0a0c10',
      showSpinner: true,
      spinnerColor: '#00ffff',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon',
      iconColor: '#00ffff',
    },
  },
  android: {
    allowMixedContent: true,
    backgroundColor: '#0a0c10',
  },
  ios: {
    backgroundColor: '#0a0c10',
  },
};

export default config;
