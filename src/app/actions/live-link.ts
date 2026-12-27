'use server';

import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { revalidatePath } from 'next/cache';
import { canManage } from '@/lib/permissions';
import { notifyLiveStarted } from '@/lib/notifications';

export async function createLiveLink(formData: FormData) {
    const session = await getSession();
    if (!await canManage(session?.userId, session?.role, 'live', 'add')) return { error: 'Unauthorized' };

    const url = String(formData.get('url') ?? '').trim();
    const expiryHours = Number(formData.get('expiryHours'));

    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return { error: 'Enter a valid live stream URL' };
    const expiresAt = new Date(Date.now() + expiryHours * 3_600_000);
    if (!Number.isInteger(expiryHours) || expiryHours <= 0 || !Number.isFinite(expiresAt.getTime())) {
        return { error: 'Enter a positive whole number of hours' };
    }

    try {
        // Optional: clear old active links
        await prisma.liveLink.deleteMany({});

        const liveLink = await prisma.liveLink.create({
            data: {
                url,
                expiresAt,
            },
        });
        try {
            await notifyLiveStarted(liveLink);
        } catch (notificationError) {
            console.error('Live notification failed:', notificationError);
        }
        revalidatePath('/');
        return { success: true };
    } catch (e) {
        return { error: 'Failed to create live link' };
    }
}

export async function deleteLiveLink() {
    const session = await getSession();
    if (!await canManage(session?.userId, session?.role, 'live', 'remove')) return { error: 'Unauthorized' };

    try {
        await prisma.liveLink.deleteMany({});
        revalidatePath('/');
        return { success: true };
    } catch (e) {
        return { error: 'Failed to delete live link' };
    }
}
