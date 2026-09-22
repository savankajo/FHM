'use client';

import { Capacitor, registerPlugin } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { Browser } from '@capacitor/browser';

type NotificationSettingsPlugin = { open(): Promise<void> };
const NotificationSettings = registerPlugin<NotificationSettingsPlugin>('NotificationSettings');

export type DeviceNotificationStatus = 'enabled' | 'notDetermined' | 'disabled' | 'unavailable';

let listenersReady = false;
let currentToken: string | null = null;

function isNativeIos() {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
}

async function saveToken(token: string) {
  currentToken = token;
  const response = await fetch('/api/push/devices', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  if (!response.ok && response.status !== 401) throw new Error('Could not register this device.');
}

async function openNotificationHref(href: unknown) {
  if (typeof href !== 'string' || !href) return;
  if (/^https?:\/\//i.test(href)) {
    await Browser.open({ url: href });
    return;
  }
  if (href.startsWith('/')) window.location.assign(href);
}

async function ensureListeners() {
  if (listenersReady || !isNativeIos()) return;
  listenersReady = true;

  await PushNotifications.addListener('registration', token => {
    void saveToken(token.value).catch(error => console.error('Push registration failed:', error));
  });
  await PushNotifications.addListener('registrationError', error => {
    console.error('APNs registration failed:', error.error);
  });
  await PushNotifications.addListener('pushNotificationActionPerformed', action => {
    void openNotificationHref(action.notification.data?.href);
  });
  await LocalNotifications.addListener('localNotificationActionPerformed', action => {
    void openNotificationHref(action.notification.extra?.href);
  });
}

export async function getDeviceNotificationStatus(): Promise<DeviceNotificationStatus> {
  if (!isNativeIos()) return 'unavailable';
  await ensureListeners();
  const [push, local] = await Promise.all([
    PushNotifications.checkPermissions(),
    LocalNotifications.checkPermissions(),
  ]);
  if (push.receive === 'granted' && local.display === 'granted') return 'enabled';
  if (push.receive === 'prompt' || local.display === 'prompt') return 'notDetermined';
  return 'disabled';
}

export async function registerPushIfAlreadyAllowed() {
  if (!isNativeIos()) return 'unavailable' as const;
  await ensureListeners();
  const permission = await PushNotifications.checkPermissions();
  if (permission.receive !== 'granted') return permission.receive;
  await PushNotifications.register();
  return 'granted' as const;
}

export async function requestPushPermission() {
  if (!isNativeIos()) return { status: 'unavailable' as const, message: 'Device notifications are available in the installed iPhone or iPad app.' };
  await ensureListeners();
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive !== 'granted') permission = await PushNotifications.requestPermissions();
  if (permission.receive !== 'granted') {
    return { status: 'denied' as const, message: 'Notifications are off. You can enable them later in iOS Settings.' };
  }
  const localPermission = await LocalNotifications.checkPermissions();
  const resolvedLocalPermission = localPermission.display === 'granted'
    ? localPermission
    : await LocalNotifications.requestPermissions();
  if (resolvedLocalPermission.display !== 'granted') {
    return { status: 'denied' as const, message: 'Notifications are off. You can enable them later in iOS Settings.' };
  }
  await PushNotifications.register();
  return { status: 'granted' as const, message: 'Device notifications enabled.' };
}

export async function openDeviceNotificationSettings() {
  if (!isNativeIos()) return;
  await NotificationSettings.open();
}

export async function scheduleNotificationTest() {
  if (await getDeviceNotificationStatus() !== 'enabled') {
    throw new Error('Enable device notifications before running the test.');
  }
  const id = Math.floor(Date.now() % 2_000_000_000);
  await LocalNotifications.schedule({
    notifications: [{
      id,
      title: 'FHM Church',
      body: 'Device notifications are working. Tap to return safely to FHM.',
      schedule: { at: new Date(Date.now() + 5_000) },
      sound: 'default',
      extra: { href: '/notifications' },
      threadIdentifier: 'fhm-device-test',
    }],
  });
}

export async function unregisterPushForCurrentDevice() {
  if (!isNativeIos()) return;
  if (currentToken) {
    await fetch('/api/push/devices', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: currentToken }),
    }).catch(() => undefined);
  }
  await PushNotifications.unregister().catch(() => undefined);
  currentToken = null;
}
