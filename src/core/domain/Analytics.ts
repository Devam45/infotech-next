/**
 * Product analytics events and answer feedback sent by the browser.
 *
 * Deliberately small and closed: only the events needed for the KPIs in
 * docs/05-planning/kpi-definitions.md are accepted. No free-form payloads,
 * no IP addresses, bounded property sizes.
 */

import { z } from "zod";
import {
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_SURFACES,
  MAX_EVENTS_PER_BATCH,
} from "./analytics-events";

export * from "./analytics-events";

const MAX_PROPERTIES = 10;

export const SessionIdSchema = z
  .string()
  .min(8)
  .max(100)
  .regex(/^[A-Za-z0-9-]+$/);

const PropertyValueSchema = z.union([z.string().max(200), z.number().finite(), z.boolean()]);

export const AnalyticsEventSchema = z.object({
  name: z.enum(ANALYTICS_EVENT_NAMES),
  surface: z.enum(ANALYTICS_SURFACES).optional(),
  properties: z
    .record(z.string().regex(/^[a-z][a-z_]{0,39}$/), PropertyValueSchema)
    .refine((p) => Object.keys(p).length <= MAX_PROPERTIES, "too many properties")
    .default({}),
});
export type AnalyticsEvent = z.infer<typeof AnalyticsEventSchema>;

export const AnalyticsPayloadSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("events"),
    sessionId: SessionIdSchema,
    events: z.array(AnalyticsEventSchema).min(1).max(MAX_EVENTS_PER_BATCH),
  }),
  z.object({
    kind: z.literal("feedback"),
    sessionId: SessionIdSchema,
    messageId: z
      .string()
      .min(1)
      .max(100)
      .regex(/^[A-Za-z0-9_-]+$/),
    value: z.union([z.literal(1), z.literal(-1)]),
  }),
]);
export type AnalyticsPayload = z.infer<typeof AnalyticsPayloadSchema>;
