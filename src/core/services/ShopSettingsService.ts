/**
 * ShopSettingsService — validated read/write access to the shop facts,
 * with a short in-memory cache so every chat turn doesn't hit the DB.
 *
 * Pages additionally cache through Next's data cache (tag-invalidated on
 * save, see infrastructure/shop-settings.ts); this TTL cache serves
 * non-page callers such as the chat agent, and bounds staleness on other
 * serverless instances after an edit.
 */

import type { IShopSettingsRepository } from "@/ports/IRepository";
import type { ShopSettings, ShopSettingsInput } from "@/ports/types";
import { ShopSettingsInputSchema } from "@/core/domain/ShopSettings";
import { validateWeeklyHours } from "@/core/domain/opening-hours";
import { ValidationError } from "@/lib/errors";

export class ShopSettingsService {
  private cached: { value: ShopSettings; expiresAt: number } | null = null;
  private inflight: Promise<ShopSettings> | null = null;

  constructor(
    private readonly repo: IShopSettingsRepository,
    private readonly ttlMs = 60_000,
    private readonly clock: () => number = Date.now,
  ) {}

  async get(): Promise<ShopSettings> {
    if (this.cached && this.cached.expiresAt > this.clock()) return this.cached.value;
    // Coalesce concurrent misses into one query.
    this.inflight ??= this.repo
      .get()
      .then((value) => {
        this.cached = { value, expiresAt: this.clock() + this.ttlMs };
        return value;
      })
      .finally(() => {
        this.inflight = null;
      });
    return this.inflight;
  }

  /**
   * Validate and persist owner edits.
   * @throws ValidationError with field-level details when input is invalid
   */
  async update(input: unknown): Promise<ShopSettings> {
    const parsed = ShopSettingsInputSchema.safeParse(input);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      throw new ValidationError(
        `${issue?.path.join(".") ?? "input"}: ${issue?.message ?? "invalid"}`,
      );
    }
    const hourErrors = validateWeeklyHours(parsed.data.weekly_hours);
    const firstBad = Object.entries(hourErrors)[0];
    if (firstBad) {
      throw new ValidationError(`weekly_hours.${firstBad[0]}: ${firstBad[1]}`);
    }

    const saved = await this.repo.update(parsed.data as ShopSettingsInput);
    this.cached = { value: saved, expiresAt: this.clock() + this.ttlMs };
    return saved;
  }

  invalidate(): void {
    this.cached = null;
  }
}
