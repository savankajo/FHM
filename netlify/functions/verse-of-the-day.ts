import type { Config } from '@netlify/functions';
import { notifyVerseOfTheDay } from '../../src/lib/notifications';

export default async () => {
  try {
    const recipients = await notifyVerseOfTheDay();
    console.log(`Verse of the Day notification complete: ${recipients} recipient(s).`);
    return new Response(JSON.stringify({ recipients }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Verse of the Day notification failed:', error);
    return new Response(JSON.stringify({ error: 'Verse of the Day notification failed' }), { status: 500 });
  }
};

export const config: Config = {
  schedule: '0 16 * * *',
};
