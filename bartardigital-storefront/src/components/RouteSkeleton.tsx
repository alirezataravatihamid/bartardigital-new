export function RouteSkeleton({ cards = 4 }: { cards?: number }) {
  return <div className="container page routeSkeletonPage" aria-label="در حال بارگذاری">
    <div className="skeleton skeletonTitle" />
    <div className="skeleton skeletonLine" />
    <div className="routeSkeletonGrid">{Array.from({ length: cards }).map((_, index) => <article key={index}><i/><b/><span/><span/></article>)}</div>
  </div>;
}
