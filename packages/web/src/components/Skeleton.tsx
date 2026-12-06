export function SkeletonRows({ n = 6 }: { n?: number }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3 lg:grid lg:grid-cols-4 lg:gap-4">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="h-16 rounded-md border-[1.5px] border-border bg-card opacity-60 lg:h-28" />
      ))}
    </div>
  );
}
