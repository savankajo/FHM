export function LoadingLines({ label }: { label: string }) {
    return <div role="status" aria-label={label} style={{ display: 'grid', gap: 12, paddingBlock: 12 }}>
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
    </div>;
}
