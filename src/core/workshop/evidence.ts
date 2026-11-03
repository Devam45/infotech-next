/**
 * Evidence for the workshop assistant: every search result gets an id the
 * model can cite ("R1" = one of the owner's repairs, "F1" = forum or web,
 * "V1" = video). Source labels are derived from the ids the model cites, never
 * from what it claims, so "Your repairs" can only appear when a real record
 * backs the cause.
 */

import type {
  Evidence,
  MemoryMatch,
  RepairRecordDraft,
  SourceRef,
  VideoResult,
  WebResult,
} from "@/ports/IWorkshop";

/** Source labels are shown and stored; a long page title is cut, not rejected. */
const SOURCE_TITLE_CHARS = 200;

const GENERAL: SourceRef = {
  kind: "general",
  title: "General knowledge",
  url: null,
  recordId: null,
};

export function buildEvidence(input: {
  memory: MemoryMatch[];
  web: WebResult[];
  videos: VideoResult[];
}): Evidence[] {
  const repairs = input.memory.map(({ record }, i): Evidence => ({
    id: `R${i + 1}`,
    kind: "repair",
    title: `${record.brand_model}: ${record.fix}`,
    url: null,
    recordId: record.id,
    text:
      `${record.device_type} ${record.brand_model}. Symptom: ${record.symptom}. ` +
      `Cause: ${record.root_cause}. Fix: ${record.fix}. ` +
      `Ruled out: ${record.ruled_out.join(", ") || "none"}.`,
    videoId: null,
    durationSec: null,
  }));
  const forum = input.web.map((r, i): Evidence => ({
    id: `F${i + 1}`,
    kind: "forum",
    title: r.title,
    url: r.url,
    recordId: null,
    text: r.snippet,
    videoId: null,
    durationSec: null,
  }));
  const video = input.videos.map((v, i): Evidence => ({
    id: `V${i + 1}`,
    kind: "video",
    title: v.title,
    url: v.url,
    recordId: null,
    text: `${v.title} (${v.channel})`,
    videoId: v.videoId,
    durationSec: v.durationSec,
  }));
  return [...repairs, ...forum, ...video];
}

/** The cited evidence as source labels; nothing valid cited means general knowledge. */
export function resolveSources(ids: string[], evidence: Evidence[]): SourceRef[] {
  const byId = new Map(evidence.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const sources: SourceRef[] = [];
  for (const id of ids) {
    const e = byId.get(id);
    if (!e || seen.has(id)) continue;
    seen.add(id);
    sources.push({
      kind: e.kind,
      title: e.title.slice(0, SOURCE_TITLE_CHARS),
      url: e.url,
      recordId: e.recordId,
    });
  }
  return sources.length > 0 ? sources : [GENERAL];
}

/** How many independent sources of each kind back a cause ("how sure"). */
export function agreement(sources: SourceRef[]): { repairs: number; forum: number; video: number } {
  return {
    repairs: sources.filter((s) => s.kind === "repair").length,
    forum: sources.filter((s) => s.kind === "forum").length,
    video: sources.filter((s) => s.kind === "video").length,
  };
}

const KIND_LABEL: Record<Evidence["kind"], string> = {
  repair: "the owner's confirmed repair",
  forum: "forum or web result",
  video: "video",
};

/** Evidence as a prompt block the model cites by id. */
export function formatEvidence(evidence: Evidence[]): string {
  if (evidence.length === 0) return "No evidence: nothing in the shop's memory, forums or videos.";
  return evidence.map((e) => `[${e.id}] (${KIND_LABEL[e.kind]}) ${e.text}`).join("\n");
}

/** The text a repair record is embedded from, for shop memory search. */
export function recordEmbeddingText(draft: RepairRecordDraft): string {
  // The fault, not the model: with the model name in the text, a different fault
  // on the same model scored above true matches (repair-memory eval). The model
  // still ranks through the separate model-number match (search_repair_records).
  return `${draft.device_type}. Symptom: ${draft.symptom}. Cause: ${draft.root_cause}. Fix: ${draft.fix}.`;
}
