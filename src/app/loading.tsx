export default function Loading() {
    return (
        <div className="route-loading" role="status" aria-label="Loading page">
            <div className="skeleton skeleton-heading" />
            <div className="skeleton skeleton-card" />
            <div className="skeleton skeleton-card" />
        </div>
    );
}
