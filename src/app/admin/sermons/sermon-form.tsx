'use client';

import { useState } from 'react';
import { adminRequest } from '@/lib/admin-request';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AudienceSelector from '@/components/admin/audience-selector';
import { getSermonCollection, setSermonCollection, stripSermonCollection } from '@/lib/media-metadata';

interface SermonFormProps {
    initialData?: {
        id?: string;
        title: string;
        speaker: string;
        date: string | Date;
        type: 'VIDEO' | 'PDF';
        videoUrl?: string | null;
        fileUrl?: string | null;
        notes?: string | null;
        thumbnailUrl?: string | null;
        audienceTeamIds?: unknown;
    };
}

export default function SermonForm({ initialData }: SermonFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [type, setType] = useState<'VIDEO' | 'PDF'>(initialData?.type || 'VIDEO');
    const [thumbPreview, setThumbPreview] = useState<string>(initialData?.thumbnailUrl || '');
    const [collection, setCollection] = useState(getSermonCollection(initialData?.notes));

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        const formData = new FormData(e.currentTarget);
        const data = Object.fromEntries(formData);
        const audienceTeamIds = formData.getAll('audienceTeamIds').map(String);
        if (data.audience === 'teams' && audienceTeamIds.length === 0) { setError('Select at least one team or choose Everyone.'); setLoading(false); return; }

        const payload = {
            ...data,
            type,
            id: initialData?.id,
            notes: setSermonCollection(String(data.notes || ''), collection),
            audienceTeamIds: data.audience === 'teams' ? audienceTeamIds : []
        };

        const method = initialData?.id ? 'PUT' : 'POST';

        try {
            await adminRequest('/api/admin/sermons', {
                method,
                body: JSON.stringify(payload),
                headers: { 'Content-Type': 'application/json' }
            });

            router.push('/admin/sermons');
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const defaultDate = initialData?.date
        ? new Date(initialData.date).toISOString().split('T')[0]
        : '';

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <div className="admin-form-error" role="alert">{error}</div>}
            <Input name="title" label="Title" required placeholder="Sunday Service" defaultValue={initialData?.title} />
            <Input name="speaker" label="Speaker" required placeholder="Pastor John" defaultValue={initialData?.speaker} />
            <Input name="date" label="Date" type="date" required defaultValue={defaultDate} />
            <label className="flex flex-col gap-1 text-sm font-medium">
                Media Collection
                <select
                    value={collection}
                    onChange={(event) => setCollection(event.target.value as typeof collection)}
                    className="admin-form-select"
                >
                    <option value="saturday">Saturday Sermon</option>
                    <option value="tuesday">Tuesday Meeting</option>
                    <option value="thursday">Thursday Meeting</option>
                </select>
            </label>
            <AudienceSelector defaultTeamIds={Array.isArray(initialData?.audienceTeamIds) ? initialData.audienceTeamIds as string[] : []} />

            <div className="flex gap-4 items-center">
                <label className="font-medium text-sm">Type:</label>
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant={type === 'VIDEO' ? 'primary' : 'outline'}
                        onClick={() => setType('VIDEO')}
                        size="sm"
                    >
                        Video
                    </Button>
                    <Button
                        type="button"
                        variant={type === 'PDF' ? 'primary' : 'outline'}
                        onClick={() => setType('PDF')}
                        size="sm"
                    >
                        PDF
                    </Button>
                </div>
            </div>

            {type === 'VIDEO' ? (
                <Input name="videoUrl" label="Video URL" required={type === 'VIDEO'} placeholder="https://youtube.com/..." defaultValue={initialData?.videoUrl || ''} />
            ) : (
                <Input name="fileUrl" label="PDF URL" required={type === 'PDF'} placeholder="https://example.com/sermon.pdf" defaultValue={initialData?.fileUrl || ''} />
            )}

            <Input name="notes" label="Notes" placeholder="Additional notes..." defaultValue={stripSermonCollection(initialData?.notes)} />

            {/* Thumbnail URL */}
            <div>
                <Input
                    name="thumbnailUrl"
                    label="Cover Image URL (optional)"
                    placeholder="https://example.com/image.jpg"
                    defaultValue={initialData?.thumbnailUrl || ''}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setThumbPreview(e.target.value)}
                />
                {thumbPreview && (
                    <div style={{ position: 'relative', marginTop: '8px', borderRadius: '12px', overflow: 'hidden', width: '100%', maxWidth: '200px', aspectRatio: '16/9', background: '#f0ece6' }}>
                        <Image
                            src={thumbPreview}
                            alt="Thumbnail preview"
                            fill
                            sizes="200px"
                            style={{ objectFit: 'cover' }}
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        />
                    </div>
                )}
            </div>

            <Button type="submit" disabled={loading} fullWidth>
                {loading ? 'Saving...' : (initialData ? 'Update Sermon' : 'Create Sermon')}
            </Button>
        </form>
    );
}
