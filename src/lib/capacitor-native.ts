import { PushNotifications } from '@capacitor/push-notifications';
import { Network } from '@capacitor/network';
import { Share } from '@capacitor/share';
import { Camera, CameraResultType } from '@capacitor/camera';
import { SplashScreen } from '@capacitor/splash-screen';
import { Capacitor } from '@capacitor/core';

// Helper to check if we are running as a native app (iOS/Android)
export const isNative = Capacitor.isNativePlatform();

// 1. إشعارات Push (Push Notifications)
export const registerPushNotifications = async () => {
  if (!isNative) return;

  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== 'granted') {
      console.log('Push notifications permission denied.');
      return;
    }

    await PushNotifications.register();

    // Listeners for push notifications
    PushNotifications.addListener('registration', (token) => {
      console.log('Push registration success, token: ' + token.value);
      // TODO: Save this token to Supabase for the current user
    });

    PushNotifications.addListener('registrationError', (error) => {
      console.error('Error on push registration: ', error);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('Push received: ', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
      console.log('Push action performed: ', notification);
    });
  } catch (error) {
    console.error('Push Notifications setup failed', error);
  }
};

// 2. حالة الاتصال بالإنترنت (Network State)
export const logNetworkState = async () => {
  if (!isNative) return;
  const status = await Network.getStatus();
  console.log('Network status:', status);
  return status.connected;
};

export const listenToNetworkChanges = (callback: (connected: boolean) => void) => {
  if (!isNative) return;
  Network.addListener('networkStatusChange', status => {
    callback(status.connected);
  });
};

// 3. المشاركة الأصلية (Native Share)
export const shareContent = async (title: string, text: string, url: string) => {
  if (!isNative) {
    if (navigator.share) {
      await navigator.share({ title, text, url });
    }
    return;
  }

  await Share.share({
    title,
    text,
    url,
    dialogTitle: 'مشاركة عبر',
  });
};

// 4. الكاميرا (Camera)
export const takePicture = async () => {
  if (!isNative) return null;
  const image = await Camera.getPhoto({
    quality: 90,
    allowEditing: false,
    resultType: CameraResultType.Uri
  });
  return image.webPath; // يمكن استخدامه كـ src لـ <img>
};

// 5. شاشة البداية (Splash Screen)
export const hideSplashScreen = async () => {
  if (!isNative) return;
  await SplashScreen.hide();
};
