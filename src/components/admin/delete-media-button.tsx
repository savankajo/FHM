'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { adminRequest } from '@/lib/admin-request';

export default function DeleteMediaButton({ id, kind, label, redirectTo }: { id: string; kind: 'sermons' | 'podcasts' | 'articles'; label: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    if (!confirm(`Delete this ${label}? This cannot be undone.`)) return;
    setBusy(true);
    setError('');
    try {
      await adminRequest(`/api/admin/${kind}?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete this item. Please try again.');
    } finally { setBusy(false); }
  }
  return <span className="admin-delete-control"><button type="button" disabled={busy} onClick={remove} className="admin-delete-btn">{busy ? 'Deleting…' : 'Delete'}</button>{error && <span role="alert" className="admin-form-error">{error}</span>}</span>;
}
