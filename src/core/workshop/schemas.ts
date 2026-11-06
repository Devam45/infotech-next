/**
 * Structured outputs the workshop models must return (AI SDK + zod). Every
 * string and list has a bound, so a runaway model can't flood the database
 * or the owner's screen.
 */

import { z } from "zod";

const DeviceTypeSchema = z.enum(["laptop", "desktop", "printer", "cctv"]);
const EvidenceId = z.string().max(8);

/** What the reader makes of the owner's message. */
export const JobReadingSchema = z.object({
  on_topic: z.boolean(),
  device_type: DeviceTypeSchema.nullable(),
  brand_model: z.string().max(120).nullable(),
  symptom: z.string().max(500),
  already_tried: z.array(z.string().max(120)).max(10),
  observations: z.array(z.string().max(160)).max(10),
  needs_model: z.boolean(),
  clarifying_question: z.string().max(200).nullable(),
  web_query: z.string().max(150),
  video_query: z.string().max(100),
});
export type JobReading = z.infer<typeof JobReadingSchema>;

/** The diagnosis: up to three causes, each citing evidence ids. */
export const ComposerOutputSchema = z.object({
  // First, so the model weighs his observations before it decides the rest:
  // with nothing_specific first, it was decided before any thinking.
  observation_note: z.string().max(500),
  nothing_specific: z.boolean(),
  causes: z
    .array(
      z.object({
        cause: z.string().max(200),
        check: z.string().max(400),
        evidence: z.array(EvidenceId).max(6),
        warning: z.string().max(300).nullable(),
      }),
    )
    .max(3),
  videos: z.array(EvidenceId).max(3),
});
export type ComposerOutput = z.infer<typeof ComposerOutputSchema>;

/** The repair record the drafter writes from a finished job. */
export const RecordDraftSchema = z.object({
  device_type: DeviceTypeSchema,
  brand_model: z.string().min(1).max(120),
  symptom: z.string().min(1).max(500),
  root_cause: z.string().min(1).max(300),
  fix: z.string().min(1).max(300),
  parts: z.array(z.string().max(80)).max(10),
  ruled_out: z.array(z.string().max(120)).max(10),
  helped: z.array(EvidenceId).max(6),
  confirmed_cause_rank: z.number().int().min(1).max(3).nullable(),
});
export type RecordDraftOutput = z.infer<typeof RecordDraftSchema>;

/** Where a video shows the fix. */
export const VideoMomentSchema = z.object({
  found: z.boolean(),
  seconds: z.number().int().min(0).nullable(),
  summary: z.string().max(200).nullable(),
});
export type VideoMoment = z.infer<typeof VideoMomentSchema>;
