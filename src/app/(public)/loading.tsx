import { PageSkeleton } from "@/components/public/PageSkeleton";

/**
 * Shown at once after a tap on a link, for the pages without a loading
 * screen of their own, instead of waiting with no sign anything happened.
 */
export default function Loading() {
  return <PageSkeleton boards={3} />;
}
