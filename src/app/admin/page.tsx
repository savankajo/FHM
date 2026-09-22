import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { hasPermission, PermissionAction, PermissionTopic } from '@/lib/permissions';
import { redirect } from 'next/navigation';
import AdminTools from '@/components/admin/admin-tools';

type AdminItem = {
    label: string;
    href: string;
    description: string;
    topic?: PermissionTopic;
    action?: PermissionAction;
    adminOnly?: boolean;
    disabled?: boolean;
};

const ADMIN_SECTIONS: Array<{ title: string; description: string; items: AdminItem[] }> = [
    {
        title: 'Media',
        description: 'Share teaching and encouragement with your church.',
        items: [
            { label: 'Media access', description: 'Choose who can see each sermon collection.', href: '/admin/media-access', topic: 'media', action: 'edit' },
            { label: 'Add sermon', description: 'Publish a video or PDF teaching.', href: '/admin/sermons/new', topic: 'media', action: 'add' },
            { label: 'Add podcast', description: 'Share a new audio episode.', href: '/admin/podcasts/new', topic: 'media', action: 'add' },
            { label: 'Add article', description: 'Write an article or link to your website.', href: '/admin/articles/new', topic: 'media', action: 'add' },
            { label: 'Edit media', description: 'Find and update sermons, podcasts, and articles.', href: '/admin/media-edit', topic: 'media', action: 'edit' },
            { label: 'Pastor profiles', description: 'Update names, roles, and portrait photos.', href: '/admin/pastors', topic: 'media', action: 'edit' },
        ],
    },
    {
        title: 'Teams',
        description: 'Bring your ministry teams and groups together.',
        items: [
            { label: 'Manage teams', description: 'View members, leaders, and service schedules.', href: '/admin/teams', topic: 'teams', action: 'edit' },
            { label: 'Create team', description: 'Start a ministry team or community group.', href: '/admin/teams/new', topic: 'teams', action: 'add' },
        ],
    },
    {
        title: 'Events',
        description: 'Plan gatherings and keep everyone informed.',
        items: [
            { label: 'Create event', description: 'Set dates, locations, and your audience.', href: '/admin/events/new', topic: 'events', action: 'add' },
            { label: 'Manage events', description: 'Update gatherings and review registrations.', href: '/admin/events', topic: 'events', action: 'edit' },
        ],
    },
    {
        title: 'Live service',
        description: 'Help your community join the service online.',
        items: [
            { label: 'Manage livestream', description: 'Set the stream link and when it expires.', href: '/admin/live', topic: 'live', action: 'add' },
        ],
    },
    {
        title: 'Safety & Users',
        description: 'Care for your community and manage access.',
        items: [
            { label: 'Manage users', description: 'Find members and manage their permissions.', href: '/admin/users', adminOnly: true },
            { label: 'Safety reports', description: 'Review reported content and moderation actions.', href: '/admin/reports', adminOnly: true },
        ],
    },
];

export default async function AdminDashboard() {
    const session = await getSession();

    if (!session) redirect('/');
    const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { permissions: true } });
    const isAdmin = session.role === 'ADMIN';
    const canOpen = (item: AdminItem) => {
        if (item.disabled) return true;
        if (isAdmin) return true;
        if (item.adminOnly) return false;
        return !!item.topic && !!item.action && hasPermission(user?.permissions, item.topic, item.action);
    };
    const sections = ADMIN_SECTIONS.map(section => ({
        ...section,
        items: section.items.filter(canOpen),
    })).filter(section => section.items.length > 0);
    if (!sections.length) redirect('/');

    return (
        <div className="admin-dashboard-page">
            <div className="admin-dashboard-inner">
                <div className="admin-topbar">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="page-back-btn" aria-label="Back to Home">
                            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M15 18l-6-6 6-6" />
                            </svg>
                        </Link>
                        <div>
                            <h1 className="page-title">{isAdmin ? 'Admin Dashboard' : 'Manage Tools'}</h1>
                            <p className="page-kicker">Your church, thoughtfully connected.</p>
                        </div>
                    </div>
                    <form action={async () => {
                        'use server';
                        const { logout } = await import('@/app/actions/auth');
                        await logout();
                    }}>
                        <button className="admin-logout-button">
                            Log Out
                        </button>
                    </form>
                </div>

                <div className="admin-welcome"><span className="admin-welcome-eyebrow">CHURCH WORKSPACE</span><h2>A little care. A stronger community.</h2><p>Publish something inspiring, plan your next gathering, or support your team.</p><Link href="/">View church home <span aria-hidden="true">↗</span></Link></div>
                <AdminTools sections={sections} />
            </div>
        </div>
    );
}
