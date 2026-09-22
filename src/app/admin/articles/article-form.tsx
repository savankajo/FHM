'use client';

import { useState } from 'react';
import { adminRequest } from '@/lib/admin-request';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AudienceSelector from '@/components/admin/audience-selector';

interface ArticleFormProps {
    initialData?: {
        id?: string;
        title: string;
        author: string;
        summary?: string | null;
        body?: string | null;
        publishedAt: string | Date;
        imageUrl?: string | null;
        linkUrl?: string | null;
        audienceTeamIds?: unknown;
    };
}

export default function ArticleForm({ initialData }: ArticleFormProps) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [imagePreview, setImagePreview] = useState(initialData?.imageUrl || '');

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setLoading(true);
        setError('');

        const formData = new FormData(event.currentTarget);
        const data = Object.fromEntries(formData);
        const audienceTeamIds = formData.getAll('audienceTeamIds').map(String);

        if (data.audience === 'teams' && audienceTeamIds.length === 0) {
            setError('Select at least one team or choose Everyone.');
            setLoading(false);
            return;
        }

        try {
            await adminRequest('/api/admin/articles', {
                method: initialData?.id ? 'PUT' : 'POST',
                body: JSON.stringify({
                    ...data,
                    id: initialData?.id,
                    audienceTeamIds: data.audience === 'teams' ? audienceTeamIds : [],
                }),
                headers: { 'Content-Type': 'application/json' },
            });

            router.push('/admin/articles');
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not save. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const defaultDate = initialData?.publishedAt
        ? new Date(initialData.publishedAt).toISOString().split('T')[0]
        : new Date().toISOString().split('T')[0];

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && <div className="admin-form-error" role="alert">{error}</div>}
            <Input name="title" label="Title" required placeholder="Walking in Faith During Difficult Seasons" defaultValue={initialData?.title} />
            <Input name="author" label="Author" required placeholder="FHM Church" defaultValue={initialData?.author || 'FHM Church'} />
            <Input name="publishedAt" label="Date" type="date" required defaultValue={defaultDate} />
            <Input name="summary" label="Short Summary" placeholder="A short encouragement for the church family." defaultValue={initialData?.summary || ''} />
            <Input name="linkUrl" label="Link URL (optional)" type="url" placeholder="https://..." defaultValue={initialData?.linkUrl || ''} />

            <label className="flex flex-col gap-1 text-sm font-medium">
                Article Body (optional)
                <textarea
                    name="body"
                    rows={8}
                    className="input"
                    placeholder="Optional. If this article is on your website, leave this blank and use Link URL."
                    defaultValue={initialData?.body || ''}
                />
            </label>

            <AudienceSelector defaultTeamIds={Array.isArray(initialData?.audienceTeamIds) ? initialData.audienceTeamIds as string[] : []} />

            <div>
                <Input
                    name="imageUrl"
                    label="Image URL (optional)"
                    placeholder="https://example.com/image.jpg"
                    defaultValue={initialData?.imageUrl || ''}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) => setImagePreview(event.target.value)}
                />
                {imagePreview && (
                    <div style={{ position: 'relative', marginTop: '8px', borderRadius: '12px', overflow: 'hidden', width: '100%', maxWidth: '240px', aspectRatio: '16/9', background: '#f0ece6' }}>
                        <Image
                            src={imagePreview}
                            alt="Article preview"
                            fill
                            sizes="240px"
                            style={{ objectFit: 'cover' }}
                            onError={(event) => { event.currentTarget.style.display = 'none'; }}
                        />
                    </div>
                )}
            </div>

            <Button type="submit" disabled={loading} fullWidth>
                {loading ? 'Saving...' : (initialData ? 'Update Article' : 'Create Article')}
            </Button>
        </form>
    );
}
