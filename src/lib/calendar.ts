// Generate calendar links for adding events

interface CalendarEvent {
    title: string;
    description?: string;
    location?: string;
    startTime: Date;
    endTime: Date;
    wallTimeZone?: string; // UTC fields encode local wall time when set
    recurrenceRule?: string;
    reminderMinutesBefore?: number;
}

export function generateGoogleCalendarLink(event: CalendarEvent): string {
    const formatDate = (date: Date) => {
        return date.toISOString().replace(/-|:|\.\d+/g, '').replace(/Z$/, event.wallTimeZone ? '' : 'Z');
    };

    const params = new URLSearchParams({
        action: 'TEMPLATE',
        text: event.title,
        dates: `${formatDate(event.startTime)}/${formatDate(event.endTime)}`,
        details: event.description || '',
        location: event.location || '',
    });

    if (event.wallTimeZone) params.set('ctz', event.wallTimeZone);
    if (event.recurrenceRule) params.set('recur', `RRULE:${event.recurrenceRule}`);

    return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function generateICalendarLink(event: CalendarEvent): string {
    const formatDate = (date: Date) => {
        return date.toISOString().replace(/-|:|\.\d+/g, '').replace(/Z$/, event.wallTimeZone ? '' : 'Z');
    };

    const zone = event.wallTimeZone ? `;TZID=${event.wallTimeZone}` : '';
    const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        `DTSTART${zone}:${formatDate(event.startTime)}`,
        `DTEND${zone}:${formatDate(event.endTime)}`,
        `SUMMARY:${event.title}`,
        `DESCRIPTION:${event.description || ''}`,
        `LOCATION:${event.location || ''}`,
        ...(event.recurrenceRule ? [`RRULE:${event.recurrenceRule}`] : []),
        ...(typeof event.reminderMinutesBefore === 'number' ? [
            'BEGIN:VALARM',
            `TRIGGER:-PT${event.reminderMinutesBefore}M`,
            'ACTION:DISPLAY',
            `DESCRIPTION:${event.title}`,
            'END:VALARM',
        ] : []),
        'END:VEVENT',
        'END:VCALENDAR',
    ].join('\r\n');

    return `data:text/calendar;charset=utf8,${encodeURIComponent(icsContent)}`;
}

export function generateOutlookCalendarLink(event: CalendarEvent): string {
    const formatDate = (date: Date) => {
        return date.toISOString();
    };

    const params = new URLSearchParams({
        path: '/calendar/action/compose',
        rru: 'addevent',
        subject: event.title,
        body: event.description || '',
        location: event.location || '',
        startdt: formatDate(event.startTime),
        enddt: formatDate(event.endTime),
    });

    return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

// Calendar dates are Surrey wall times, independent of the browser and build server.
export const CHURCH_ZONE = 'America/Vancouver';
const clock = new Intl.DateTimeFormat('en-CA', {
    timeZone: CHURCH_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

export function churchDate(instant: Date) {
    const parts = Object.fromEntries(clock.formatToParts(instant).map(p => [p.type, Number(p.value)]));
    return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

export function nextSaturdayAtOne(now: Date) {
    const local = churchDate(now);
    const result = new Date(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate() + 6 - local.getDay(), 13));
    if (local.getDay() === 6 && local.getHours() >= 13) result.setUTCDate(result.getUTCDate() + 7);
    return result;
}
