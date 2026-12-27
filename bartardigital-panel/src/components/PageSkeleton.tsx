export function PageSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <div className="page skeletonPage" aria-label="در حال بارگذاری">
      <div className="skeletonLine skeletonTitle" />
      <div className="skeletonLine skeletonSubtitle" />
      <div className="skeletonStats">
        {Array.from({ length: 4 }).map((_, index) => <div className="skeletonCard" key={index}><i /><b /><span /></div>)}
      </div>
      <div className="skeletonPanel">
        {Array.from({ length: rows }).map((_, index) => <div className="skeletonRow" key={index}><i /><span /><b /><em /></div>)}
      </div>
    </div>
  );
}
