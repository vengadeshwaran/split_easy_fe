const isNative = (): boolean => {
  try {
    return !!(window as any).Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
};

export async function requestPushPermission(): Promise<void> {
  if (isNative()) {
    await requestNativePush();
  }
}

async function requestNativePush(): Promise<void> {
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');

    const { receive } = await PushNotifications.requestPermissions();
    if (receive !== 'granted') return;

    await PushNotifications.register();

    PushNotifications.addListener('registration', (token) => {
      console.log('[Push] Native FCM token:', token.value);
    });

    PushNotifications.addListener('registrationError', (err) => {
      console.error('[Push] Native registration error:', err);
    });

    PushNotifications.addListener('pushNotificationReceived', (notification) => {
      console.log('[Push] Foreground push received:', notification);
    });

    PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      console.log('[Push] Push action performed:', action);
    });
  } catch (err) {
    console.warn('[Push] Native push setup failed:', err);
  }
}
