/**
 * Port for customer data requests under India's DPDP Act 2023: export or
 * erase everything held for one phone number (migration 0007 functions).
 */

export interface PersonalDataExport {
  phone: string;
  generated_at: string;
  leads: Record<string, unknown>[];
  tickets: Record<string, unknown>[];
  conversations: Record<string, unknown>[];
  answer_ratings: Record<string, unknown>[];
}

export interface PersonalDataDeletion {
  leads: number;
  tickets: number;
  conversations: number;
  chat_turns: number;
  feedback: number;
  events: number;
}

export interface IPrivacyRepository {
  /** `phone` must be normalized (international format, e.g. +919876543210). */
  exportByPhone(phone: string): Promise<PersonalDataExport>;
  /** Erases leads, tickets, chats and device-linked usage records in one transaction. */
  deleteByPhone(phone: string): Promise<PersonalDataDeletion>;
}
