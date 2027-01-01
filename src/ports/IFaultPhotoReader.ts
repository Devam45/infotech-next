/** Looks at a customer's photo of a broken machine and says what it shows. */

import type { Locale } from "@/i18n/config";
import type { RepairRef } from "./ILanguageDetector";

/** Only what the photo shows; what to do about it is the assistant's to say. */
export interface FaultFinding {
  /** One or two sentences in the customer's language. */
  seen: string;
  /** Brand and model, when they can be read in the photo. */
  model: string | null;
  /** The shop's repair that fits, or null. */
  repair: RepairRef | null;
}

export type FaultPhotoResult =
  { status: "read"; finding: FaultFinding } | { status: "not_machine" } | { status: "unavailable" };

export interface IFaultPhotoReader {
  read(photo: { data: Uint8Array; contentType: string }, locale: Locale): Promise<FaultPhotoResult>;
}
