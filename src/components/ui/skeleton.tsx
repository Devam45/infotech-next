import { cn } from "@/lib/utils";

/**
 * Skeleton — animated shimmer placeholder.
 *
 * Drop-in from shadcn/ui. Every loading skeleton in the app composes
 * from this primitive so the shimmer style is consistent.
 *
 * Usage:
 *   <Skeleton className="h-4 w-32 rounded-md" />
 */
function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md bg-slate-200 dark:bg-slate-700/60", className)}
      {...props}
    />
  );
}

export { Skeleton };
