'use client';

import Link from 'next/link';
import { useState } from 'react';

export type AdminToolSection = {
  title: string;
  description: string;
  items: { label: string; href: string; description: string }[];
};

export default function AdminTools({ sections }: { sections: AdminToolSection[] }) {
  const [query, setQuery] = useState('');
  const search = query.trim().toLocaleLowerCase();
  const filtered = sections.map(section => ({ ...section, items: section.items.filter(item =>
    `${section.title} ${item.label} ${item.description}`.toLocaleLowerCase().includes(search)
  ) })).filter(section => section.items.length);

  return <>
    <div className="admin-tool-search">
      <label htmlFor="admin-tool-query">Find a tool</label>
      <div className="admin-tool-search-field">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
        <input id="admin-tool-query" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search media, events, teams…" />
        {query && <button type="button" onClick={() => setQuery('')}>Clear</button>}
      </div>
    </div>
    <p className="admin-tool-count" role="status">{filtered.reduce((sum, section) => sum + section.items.length, 0)} tools available{query && ` for “${query}”`}</p>
    <div className="admin-sections">
      {filtered.map((section, index) => <section key={section.title} className="admin-tool-section" aria-labelledby={`admin-section-${index}`}>
        <div className="admin-section-heading"><h2 id={`admin-section-${index}`}>{section.title}</h2><p>{section.description}</p></div>
        <div className="admin-tool-grid">{section.items.map(item => <Link key={item.href} href={item.href} className="admin-tool-card">
          <span className="admin-tool-copy"><span className="admin-tool-title">{item.label}</span><span className="admin-tool-description">{item.description}</span></span>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
        </Link>)}</div>
      </section>)}
    </div>
    {!filtered.length && <div className="admin-empty-state"><h2>No tools found</h2><p>Try “events”, “sermon”, or “users”.</p><button type="button" className="admin-reset-search" onClick={() => setQuery('')}>Show all tools</button></div>}
  </>;
}
