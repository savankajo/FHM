'use client';

import { useState } from 'react';
import { adminRequest } from '@/lib/admin-request';
import type { Role } from '@prisma/client';
import type { UserPermissions, PermissionTopic, PermissionAction } from '@/lib/permissions';

const TOPICS: Array<{ id: PermissionTopic; label: string }> = [
    { id: 'media', label: 'Media' },
    { id: 'events', label: 'Events' },
    { id: 'teams', label: 'Teams' },
    { id: 'live', label: 'Live' },
    { id: 'users', label: 'Users' },
];

const ACTIONS: Array<{ id: PermissionAction; label: string }> = [
    { id: 'add', label: 'Add' },
    { id: 'edit', label: 'Edit' },
    { id: 'remove', label: 'Remove' },
];

export type AdminUserRow = {
    id: string;
    name: string;
    email: string;
    role: Role;
    teams: string[];
    permissions: UserPermissions | object;
};

function normalizePermissions(permissions: AdminUserRow['permissions']): UserPermissions {
    const source = permissions && typeof permissions === 'object' ? permissions as UserPermissions : {};
    return Object.fromEntries(TOPICS.map(topic => [
        topic.id,
        Array.isArray(source[topic.id]) ? source[topic.id] : [],
    ])) as UserPermissions;
}

export default function UsersManager({ users }: { users: AdminUserRow[] }) {
    const [rows, setRows] = useState(() => users.map(user => ({ ...user, permissions: normalizePermissions(user.permissions) })));
    const [savingId, setSavingId] = useState<string | null>(null);
    const [status, setStatus] = useState('');
    const [query, setQuery] = useState('');
    const [selectedUserId, setSelectedUserId] = useState(users[0]?.id || '');

    const updateRole = (userId: string, role: Role) => {
        setRows(current => current.map(user => user.id === userId ? { ...user, role } : user));
    };

    const togglePermission = (userId: string, topic: PermissionTopic, action: PermissionAction) => {
        setRows(current => current.map(user => {
            if (user.id !== userId) return user;
            const permissions = normalizePermissions(user.permissions);
            const actions = new Set(permissions[topic] || []);
            if (actions.has(action)) actions.delete(action);
            else actions.add(action);
            return { ...user, permissions: { ...permissions, [topic]: Array.from(actions) } };
        }));
    };

    const saveUser = async (userId: string) => {
        const user = rows.find(row => row.id === userId);
        if (!user) return;
        setSavingId(userId);
        setStatus('');
        try {
        await adminRequest('/api/admin/users', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, role: user.role, permissions: normalizePermissions(user.permissions) }),
        });
        setStatus('User changes saved.');
        } catch (err) {
            setStatus(err instanceof Error ? err.message : 'Could not save user changes.');
        } finally { setSavingId(null); }
    };

    const filteredRows = rows.filter(user => {
        const value = `${user.name} ${user.email}`.toLocaleLowerCase();
        return value.includes(query.trim().toLocaleLowerCase());
    });
    const selectedUser = filteredRows.find(user => user.id === selectedUserId) || filteredRows[0];

    return (
        <div className="admin-list-stack">
            {status && <p className="admin-save-status" role="status">{status}</p>}
            {!filteredRows.length && <p role="status">No users match your search.</p>}
            <div className="settings-card user-picker-card">
                <label className="settings-description">
                    Search user
                    <input
                        className="media-search-input"
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search by name or email"
                    />
                </label>
                <label className="settings-description">
                    Choose user
                    <select
                        className="media-search-input"
                        value={selectedUser?.id || ''}
                        onChange={(event) => setSelectedUserId(event.target.value)}
                    >
                        {filteredRows.map(user => (
                            <option key={user.id} value={user.id}>{user.name} - {user.email}</option>
                        ))}
                    </select>
                </label>
            </div>

            {selectedUser ? (() => {
                const permissions = normalizePermissions(selectedUser.permissions);
                const isFullAdmin = selectedUser.role === 'ADMIN';
                return (
                    <div key={selectedUser.id} className="admin-list-card" style={{ alignItems: 'stretch', flexDirection: 'column' }}>
                        <div className="admin-list-card-main">
                            <h2>{selectedUser.name}</h2>
                            <p>{selectedUser.email}</p>
                            <p>{selectedUser.teams.length ? selectedUser.teams.join(', ') : 'No teams'}</p>
                        </div>

                        <label className="settings-description">
                            Role
                            <select className="media-search-input" value={selectedUser.role} onChange={(event) => updateRole(selectedUser.id, event.target.value as Role)}>
                                <option value="MEMBER">Member</option>
                                <option value="LEADER">Leader</option>
                                <option value="ADMIN">Admin</option>
                            </select>
                        </label>

                        {isFullAdmin ? (
                            <div className="settings-card" style={{ padding: 14 }}>
                                <strong>Full Admin Access</strong>
                                <p className="settings-description" style={{ marginTop: 4 }}>
                                    Admin users can access every admin tool. Use Leader or Member for limited access.
                                </p>
                            </div>
                        ) : (
                            <p className="settings-description">
                                This user will only see the tools checked below.
                            </p>
                        )}

                        <div className="user-permission-grid">
                            {TOPICS.map(topic => (
                                <div key={topic.id} className="user-permission-topic">
                                    <strong>{topic.label}</strong>
                                    <div>
                                        {ACTIONS.map(action => (
                                            <label key={action.id}>
                                                <input
                                                    type="checkbox"
                                                    disabled={isFullAdmin}
                                                    checked={(permissions[topic.id] || []).includes(action.id)}
                                                    onChange={() => togglePermission(selectedUser.id, topic.id, action.id)}
                                                /> {action.label}
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveUser(selectedUser.id)} disabled={savingId === selectedUser.id}>
                            {savingId === selectedUser.id ? 'Saving...' : 'Save User Access'}
                        </button>
                    </div>
                );
            })() : (
                <div className="admin-empty-state">
                    <h2>No users found</h2>
                    <p>Try a different name or email.</p>
                </div>
            )}
        </div>
    );
}
