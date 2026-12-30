'use client';

import './inbox.css';
import SectionTabs from '@/components/ui/section-tabs';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

type Person = { id: string; name: string };
type FriendRequest = { id: string; user: Person };
type DirectContact = Person & { preview: string | null; updatedAt: string | null };
type Team = { id: string; name: string; description: string | null; memberCount: number };

export default function MessagesHub({ contacts, teams, incoming: initialIncoming }: { contacts: DirectContact[]; teams: Team[]; incoming: FriendRequest[] }) {
  const [tab, setTab] = useState<'direct' | 'teams'>('direct');
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [friends, setFriends] = useState<Person[]>(contacts.map(({ id, name }) => ({ id, name })));
  const [incoming, setIncoming] = useState(initialIncoming);
  const [people, setPeople] = useState<Person[]>([]);
  const [outgoing, setOutgoing] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [queries, setQueries] = useState({ direct: '', teams: '', people: '' });
  const scope = directoryOpen ? 'people' : tab;
  const query = queries[scope];
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!directoryOpen) return;
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void fetch('/api/friends', { signal: controller.signal }).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load people.');
      if (controller.signal.aborted) return;
      setFriends(data.friends || []); setIncoming(data.incoming || []); setPeople(data.people || []); setOutgoing(data.outgoing || []); setError('');
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Could not load people.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [directoryOpen]);

  async function requestFriend(recipientId: string) {
    setBusy(recipientId); setError('');
    try {
      const response = await fetch('/api/friends', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ recipientId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not send request.');
      setOutgoing(current => [...current, recipientId]);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send request.'); } finally { setBusy(null); }
  }

  async function respond(requestId: string, decision: 'accept' | 'decline') {
    setBusy(requestId); setError('');
    try {
      const response = await fetch('/api/friends', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestId, decision }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not update friend request.');
      const accepted = incoming.find(request => request.id === requestId);
      if (decision === 'accept' && accepted) setFriends(current => [...current, accepted.user]);
      setIncoming(current => current.filter(request => request.id !== requestId));
      router.refresh();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update friend request.'); } finally { setBusy(null); }
  }

  const matches = ({ name }: Person) => name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  const direct = contacts.filter(matches);
  const groups = teams.filter(matches);
  const available = people.filter(matches);
  const known = friends.filter(matches);
  const searching = query.trim().length > 0;

  function showDirectory(open: boolean) {
    setQueries(current => ({ ...current, people: '' }));
    setDirectoryOpen(open);
  }

  function avatar(name: string) {
    const initials = name.trim().split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('');
    return <span className="inbox-avatar" aria-hidden="true">{initials.toUpperCase()}</span>;
  }

  return <div className="inbox">
    <header>
      <h1>Messages</h1>
      <button type="button" aria-expanded={directoryOpen} onClick={() => showDirectory(!directoryOpen)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="9" cy="7" r="4"/><path d="M2 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2M19 7v6m-3-3h6"/>
        </svg>
        {directoryOpen ? 'Close' : 'Friends'}
        {!directoryOpen && incoming.length > 0 && <span className="inbox-count" aria-label={incoming.length + ' pending requests'}>{incoming.length}</span>}
      </button>
    </header>

    {!directoryOpen && <div className="inbox-switch">
      <SectionTabs prefix="inbox" label="Message categories" tabs={['direct', 'teams'] as const}
        active={tab} onSelect={setTab} />
    </div>}

    <label className="inbox-search">
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
      </svg>
      <input type="search" value={query} onChange={event => {
        const value = event.target.value;
        setQueries(current => ({ ...current, [scope]: value }));
      }}
        aria-label="Search by name" placeholder={directoryOpen ? 'Search people' : tab === 'direct' ? 'Search friends' : 'Search teams'} />
    </label>

    {directoryOpen ? <section aria-label="Manage friends">
      {error && <p role="alert">{error}</p>}
      {loading ? <p role="status">Loading people…</p> : <>
        {incoming.length > 0 && <section>
          <h2>Friend requests</h2>
          {incoming.map(request => <div className="inbox-row" key={request.id}>
            <strong dir="auto">{request.user.name}</strong>
            <div className="inbox-decisions">
              {(['accept', 'decline'] as const).map(decision => <button key={decision} type="button"
                disabled={busy !== null} onClick={() => void respond(request.id, decision)}>
                {decision === 'accept' ? 'Accept' : 'Decline'}
              </button>)}
            </div>
          </div>)}
        </section>}
        <h2>Add friends</h2>
        {available.length ? available.map(person => <div className="inbox-row" key={person.id}>
          <strong dir="auto">{person.name}</strong>
          <button type="button" disabled={busy !== null || outgoing.includes(person.id)} onClick={() => void requestFriend(person.id)}>
            {outgoing.includes(person.id) ? 'Request sent' : busy === person.id ? 'Sending…' : 'Add friend'}
          </button>
        </div>) : <p>{searching ? 'No new people match that name.' : 'No new people to add.'}</p>}
        {known.length > 0 && <section>
          <h2>Your friends</h2>
          {known.map(friend => <Link className="inbox-row" key={friend.id} href={`/messages/direct/${friend.id}`}>
            <strong dir="auto">{friend.name}</strong><span>Message</span>
          </Link>)}
        </section>}
      </>}
    </section> : tab === 'direct' ? <section id="inbox-panel-direct" role="tabpanel" aria-labelledby="inbox-tab-direct">
      {direct.map(contact => <Link className="inbox-row" href={`/messages/direct/${contact.id}`} key={contact.id}>
        {avatar(contact.name)}
        <span className="inbox-copy">
          <strong dir="auto">{contact.name}</strong>
          <small dir="auto">{contact.preview || 'Start a conversation'}</small>
        </span>
        {contact.updatedAt && <time dateTime={contact.updatedAt} suppressHydrationWarning>
          {new Date(contact.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </time>}
      </Link>)}
      {!direct.length && <div className="inbox-empty">
        <h2>{searching ? 'No matching friends' : 'Start a conversation'}</h2>
        <p>Once someone accepts your friend request, you can message them here.</p>
        <button type="button" onClick={() => showDirectory(true)}>Add a friend</button>
      </div>}
    </section> : <section className="inbox-teams" id="inbox-panel-teams" role="tabpanel" aria-labelledby="inbox-tab-teams">
      {groups.map(team => <Link className="inbox-row" href={`/messages/team/${team.id}`} key={team.id}>
        {avatar(team.name)}
        <span className="inbox-copy">
          <strong dir="auto">{team.name}</strong>
          <small dir="auto">{team.description || 'Open team conversation'}</small>
        </span>
        <small>{team.memberCount} {team.memberCount === 1 ? 'member' : 'members'}</small>
      </Link>)}
      {!groups.length && <div className="inbox-empty">
        <h2>{searching ? 'No matching teams' : 'No teams yet'}</h2>
        {!searching && <p>When an administrator adds you to a team, its conversation will appear here.</p>}
      </div>}
    </section>}
  </div>;
}
