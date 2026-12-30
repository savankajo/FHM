'use client';

import { churchDate } from '@/lib/calendar';
import Link from 'next/link';
import { useMemo, useState } from 'react';

export interface AppCalendarEvent {
  id: string;
  title: string;
  startTime: string;
  location: string;
  scope: 'PUBLIC' | 'TEAM';
}

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function keyFor(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function displayTime(event: AppCalendarEvent) {
  const date = new Date(event.startTime);
  return event.id === 'saturday' ? date : churchDate(date);
}

export default function CalendarView({ events }: { events: AppCalendarEvent[] }) {
  const today = churchDate(new Date());
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1, 12));
  const [selected, setSelected] = useState<Date | null>(null);
  const cells = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(firstDay).fill(null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1, 12))];
  }, [month]);
  const byDate = useMemo(() => {
    const map = new Map<string, AppCalendarEvent[]>();
    for (const event of events) {
      const start = churchDate(new Date(event.startTime));
      const key = keyFor(start);
      const existing = map.get(key);
      if (existing) existing.push(event);
      else map.set(key, [event]);
    }
    return map;
  }, [events]);
  const eventMap = useMemo(() => {
    const map = new Map<string, AppCalendarEvent[]>();
    for (const date of cells) {
      if (date) map.set(keyFor(date), byDate.get(keyFor(date)) || []);
      if (date?.getDay() === 6) {
        const key = keyFor(date);
        map.set(key, [{ id: 'saturday', title: 'Saturday Meeting', startTime: new Date(date.getFullYear(), date.getMonth(), date.getDate(), 13).toISOString(), location: '10167 148 Street, Surrey, BC', scope: 'PUBLIC' }, ...(map.get(key) || [])]);
      }
    }
    return map;
  }, [cells, byDate]);
  const visibleEvents = (selected ? [selected] : cells).flatMap(date => date ? eventMap.get(keyFor(date)) || [] : []).sort((a, b) => {
    const left = displayTime(a);
    const right = displayTime(b);
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Number(left < startOfToday) - Number(right < startOfToday) || +left - +right;
  });
  function move(amount: number) {
    setSelected(null);
    setMonth(new Date(month.getFullYear(), month.getMonth() + amount, 1, 12));
  }

  return <>
    <section className="month-calendar" aria-label={`${month.toLocaleString('en-CA', { month: 'long' })} calendar`}>
      <div className="month-calendar-toolbar">
        <button type="button" onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <h2>{month.toLocaleString('en-CA', { month: 'long', year: 'numeric' })}</h2>
        <button type="button" onClick={() => move(1)} aria-label="Next month">›</button>
      </div>
      <div className="month-calendar-grid month-calendar-weekdays">{weekdays.map(day => <span key={day}>{day}</span>)}</div>
      <div className="month-calendar-grid">{cells.map((date, index) => {
        if (!date) return <span className="month-calendar-blank" key={`blank-${index}`} />;
        const dayEvents = eventMap.get(keyFor(date)) || [];
        const isToday = keyFor(date) === keyFor(today);
        const active = !!selected && keyFor(selected) === keyFor(date);
        return <button type="button" aria-pressed={active} aria-current={isToday ? 'date' : undefined}
          aria-label={`${date.toLocaleDateString('en-CA', { dateStyle: 'full' })}, ${dayEvents.length} events`}
          onClick={() => setSelected(active ? null : date)} className={`month-calendar-day${isToday ? ' today' : ''}`} key={keyFor(date)}>
          <span className="month-calendar-number">{date.getDate()}</span>
          <span className="month-calendar-dots" aria-label={`${dayEvents.length} events`}>{dayEvents.slice(0, 3).map((event, i) => <i className={event.scope === 'TEAM' ? 'team' : ''} key={`${event.id}-${i}`} />)}</span>
        </button>;
      })}</div>
    </section>

    <div className="events-list">
      <div className="agenda-heading">
        <h2 aria-live="polite">{selected ? selected.toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' }) : month.toLocaleDateString('en-CA', { month: 'long' }) + ' events'}</h2>
        {selected && <button onClick={() => setSelected(null)}>Clear</button>}
        <button onClick={() => { setMonth(new Date(today.getFullYear(), today.getMonth(), 1, 12)); setSelected(today); }}>Today</button>
      </div>
      {!visibleEvents.length && <p>No events scheduled for this day.</p>}
      {visibleEvents.map((event, index) => {
        const start = displayTime(event);
        const content = <><div className="event-card-date-chip calendar-date-chip"><span className="event-date-month">{start.toLocaleString('en-CA', { month: 'short' }).toUpperCase()}</span><span className="event-date-day">{start.getDate()}</span></div><div className="event-card-body"><div className={`event-scope-badge ${event.scope === 'TEAM' ? 'team' : 'public'}`}>{event.id === 'saturday' ? 'Public · Weekly' : event.scope === 'TEAM' ? 'Invited' : 'Public'}</div><h2 className="event-card-title">{event.title}</h2><p className="event-card-meta">{start.toLocaleString('en-CA', { weekday: 'long', hour: 'numeric', minute: '2-digit' })}</p><p className="event-card-meta">{event.location}</p>{event.id === 'saturday' && <p className="event-card-desc">Reminder: every Saturday at 11:00 AM.</p>}</div></>;
        return event.id === 'saturday' ? <article className="event-card calendar-event-card" key={`${event.id}-${index}`}>{content}</article> : <Link href={`/events/${event.id}`} className="event-card calendar-event-card" key={event.id}>{content}</Link>;
      })}
    </div>
  </>;
}
