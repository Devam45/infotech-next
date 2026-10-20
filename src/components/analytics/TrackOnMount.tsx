"use client";

/**
 * Records one analytics event when a server-rendered view appears
 * (e.g. an inventory search with its result count).
 */

import { useEffect, useRef } from "react";
import type { AnalyticsEventName } from "@/core/domain/analytics-events";
import { track, type TrackOptions } from "@/components/analytics/track";

export function TrackOnMount({
  name,
  surface,
  properties,
}: { name: AnalyticsEventName } & TrackOptions) {
  const sent = useRef(false);
  const key = JSON.stringify({ name, surface, properties });
  const lastKey = useRef(key);

  useEffect(() => {
    // Once per distinct payload (guards React's double effect in dev).
    if (sent.current && lastKey.current === key) return;
    sent.current = true;
    lastKey.current = key;
    track(name, { surface, properties });
  }, [key, name, surface, properties]);

  return null;
}
