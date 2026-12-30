import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { logout } from '@/app/actions/auth';
import './account.css';
import { permissionSummary } from '@/lib/permissions';

export const dynamic = 'force-dynamic';

function ChevronRight() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 18l6-6-6-6" />
        </svg>
    );
}

export default async function ProfilePage() {
    const session = await getSession();
    if (!session) redirect('/login');

    const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { name: true, email: true, permissions: true },
    });
    if (!user) redirect('/login');
    const canOpenAdmin = session.role === 'ADMIN' || permissionSummary(user.permissions).canOpenAdmin;

    const initials = (user.name.trim() || user.email).split(/\s+/).slice(0, 2)
        .map(word => Array.from(word)[0]).join('').toUpperCase();

    const groups = [
        { title: 'My library', items: [
            ['/profile/favorites', 'Favorite verses', 'M12 21 3 12a5.7 5.7 0 0 1 9-7 5.7 5.7 0 0 1 9 7Z'],
            ['/profile/bible-notes', 'Bible notes', 'M5 3h14v18H5zM9 3v18M12 8h4m-4 4h3'],
        ] },
        { title: 'Preferences', items: [
            ['/notifications', 'Notifications', 'M5 10a7 7 0 0 1 14 0v4l2 3H3l2-3ZM10 20q2 3 4 0'],
            ['/profile/settings', 'Theme', 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 3v18m0-5 8-8m-8 2 5-5m-4 16 8-8'],
        ] },
        { title: 'Account & safety', items: [
            ['/profile/privacy', 'Account & security', 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6'],
            ['/profile/blocked-users', 'Blocked users', 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM6 6l12 12'],
            ['/policies', 'Policies & support', 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 11v6m0-10v.5'],
            ['/terms', 'Terms & community guidelines', 'M6 2h8l5 5v15H6ZM14 2v6h5M9 12h7M9 16h5'],
            ...(canOpenAdmin ? [['/admin', 'Manage assigned tools', 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z']] : []),
        ] },
    ];

    return (
        <div className="account-index">
            <h1>Profile</h1>
            <header>
                <span className="account-monogram" aria-hidden="true">{initials}</span>
                <div><strong dir="auto">{user.name || 'Church member'}</strong>
                    <small>{session.role.toLowerCase().replaceAll('_', ' ')}</small>
                </div>
                <Link href="/profile/privacy">Edit name</Link>
            </header>
            {groups.map(group => <section key={group.title}>
                <h2>{group.title}</h2>
                {group.items.map(([href, label, path]) => (
                    <Link key={href} href={href}>
                        <svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
                        <span>{label}</span>
                        <ChevronRight />
                    </Link>
                ))}
            </section>)}
            <form action={logout}><button type="submit">Log out</button></form>
        </div>
    );
}
