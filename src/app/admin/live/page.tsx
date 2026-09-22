'use client';

import { useState } from 'react';
import { createLiveLink, deleteLiveLink } from '@/app/actions/live-link';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function AdminLiveLinkPage() {
    const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [loading, setLoading] = useState(false);

    async function handleCreate(formData: FormData) {
        setLoading(true);
        setStatus(null);
        try {
        const result = await createLiveLink(formData);
        if (result.error) {
            setStatus({ type: 'error', message: result.error });
        } else {
            setStatus({ type: 'success', message: 'Live link updated!' });
        }
        } catch {
            setStatus({ type: 'error', message: 'Could not connect. Your link is still here; please try again.' });
        } finally { setLoading(false); }
    }

    async function handleClear() {
        if (!confirm('Are you sure you want to remove the current live link?')) return;
        setLoading(true);
        setStatus(null);
        try {
        const result = await deleteLiveLink();
        if (result.error) {
            setStatus({ type: 'error', message: result.error });
        } else {
            setStatus({ type: 'success', message: 'Live link removed!' });
        }
        } catch {
            setStatus({ type: 'error', message: 'Could not remove the link. Please try again.' });
        } finally { setLoading(false); }
    }

    return (
        <div className="admin-live-page">
            <header className="page-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
                <Link href="/admin" className="page-back-btn" aria-label="Back to Admin Dashboard">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M15 18l-6-6 6-6" />
                    </svg>
                </Link>
                <div>
                    <h1 className="page-title">Manage Live Link</h1>
                    <p className="page-kicker">Update the service stream</p>
                </div>
            </header>

            <div className="admin-form-card">
                <form action={handleCreate} className="live-form-fields">
                    <div>
                        <label htmlFor="live-url">Live Stream URL</label>
                        <input id="live-url" name="url" type="url" placeholder="https://youtube.com/live/..." required className="input" />
                    </div>
                    <div>
                        <label htmlFor="live-expiry">Expires In (Hours)</label>
                        <input id="live-expiry" aria-describedby="live-expiry-help" name="expiryHours" type="number" min="1" step="1" defaultValue="2" required className="input" />
                        <p id="live-expiry-help" className="live-help">Link will automatically disappear after this time.</p>
                    </div>
                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? 'Updating...' : 'Set Live Link'}
                    </Button>
                </form>

                <div className="live-remove-section">
                    <h3>Remove Active Link</h3>
                    <p>Manually remove the link before it expires.</p>
                    <Button variant="destructive" onClick={handleClear} disabled={loading} className="w-full">
                        Remove Live Link
                    </Button>
                </div>

                {status && (
                    <div role={status.type === 'error' ? 'alert' : 'status'} className={status.type === 'error' ? 'admin-form-error' : 'admin-save-status'}>
                        {status.message}
                    </div>
                )}
            </div>
        </div>
    );
}
