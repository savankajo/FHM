'use client';

import { useEffect, useState } from 'react';
import { getDeviceNotificationStatus, openDeviceNotificationSettings, requestPushPermission, scheduleNotificationTest, type DeviceNotificationStatus } from '@/lib/push-client';

const labels = { reminders: 'Event reminders', invitations: 'Event invitations', friends: 'Friend requests', verses: 'Verse of the day', messages: 'Team messages', live: 'Live services', media: 'New media' };
const statusCopy: Record<DeviceNotificationStatus, string> = {
  enabled: 'Device notifications are enabled.',
  notDetermined: 'Device notifications have not been enabled yet.',
  disabled: 'Device notifications are disabled in iOS Settings.',
  unavailable: 'Device notifications are available in the installed iPhone or iPad app.',
};

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState({ reminders: true, invitations: true, friends: true, verses: true, messages: true, live: true, media: true });
  const [saved, setSaved] = useState('');
  const [deviceStatus, setDeviceStatus] = useState<DeviceNotificationStatus>('unavailable');
  const [deviceStatusReady, setDeviceStatusReady] = useState(false);

  async function refreshDeviceStatus() {
    try { setDeviceStatus(await getDeviceNotificationStatus()); }
    catch { setDeviceStatus('unavailable'); }
    finally { setDeviceStatusReady(true); }
  }
  useEffect(() => {
    fetch('/api/notifications/preferences').then(r => r.ok ? r.json() : null).then(data => data?.preferences && setPrefs(data.preferences));
    void refreshDeviceStatus();
  }, []);
  async function toggle(key: keyof typeof prefs) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next); setSaved('Saving…');
    const response = await fetch('/api/notifications/preferences', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) });
    setSaved(response.ok ? 'Saved' : 'Could not save');
  }
  async function enablePush() {
    setSaved('Opening notification permission…');
    try { const result = await requestPushPermission(); setSaved(result.message); await refreshDeviceStatus(); }
    catch { setSaved('Could not enable device notifications. Please try again.'); }
  }
  async function openSettings() {
    try { await openDeviceNotificationSettings(); setSaved('iOS Settings opened. Return here when you are done.'); }
    catch { setSaved('Could not open iOS Settings. Please open Settings → FHMChurch → Notifications.'); }
  }
  async function runTest() {
    setSaved('A test notification will arrive in about five seconds. Lock or background the phone now.');
    try { await scheduleNotificationTest(); }
    catch (error) { setSaved(error instanceof Error ? error.message : 'Could not schedule the notification test.'); }
  }
  return <section id="notifications" className="settings-section"><h2 className="settings-section-title">Notifications</h2><div className="settings-card"><p className="settings-help">Choose what you receive. FHM asks once, here, so you can decide before iOS shows its permission prompt.</p>{(Object.keys(labels) as Array<keyof typeof prefs>).map(key => <label className="preference-row" key={key}><span>{labels[key]}</span><input type="checkbox" checked={prefs[key]} onChange={() => toggle(key)} aria-label={labels[key]} /></label>)}<div className="notification-device-control"><div><strong>Device notifications</strong><p aria-live="polite">{deviceStatusReady ? statusCopy[deviceStatus] : 'Checking device notification status…'}</p></div>{deviceStatus !== 'enabled' && deviceStatus !== 'unavailable' && <button className="btn btn-secondary" onClick={deviceStatus === 'disabled' ? openSettings : enablePush}>{deviceStatus === 'disabled' ? 'Open iOS Settings' : 'Enable notifications'}</button>}</div>{deviceStatus === 'enabled' && <button className="btn btn-secondary btn-full" onClick={runTest}>Send a 5-second test notification</button>}{saved && <p className="settings-save-status" role="status">{saved}</p>}</div></section>;
}
