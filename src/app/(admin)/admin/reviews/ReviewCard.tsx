"use client";

import { useState, useEffect, useRef, useActionState, startTransition } from "react";
import { Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StarRating } from "./StarRating";
import { updateReviewAction, deleteReviewAction, type UpdateState } from "./actions";
import type { Review } from "@/ports/types";
import { useI18n } from "@/i18n/client";
import { formatDateTime, interpolate } from "@/i18n/format";

interface Props {
  review: Review;
}

const INITIAL: UpdateState = { error: null, message: null };

export function ReviewCard({ review }: Props) {
  const { t, locale } = useI18n();
  const r = t.admin.reviews;
  const c = t.admin.common;
  const [pending, setPending] = useState(false);
  const [state, formAction] = useActionState<UpdateState, FormData>(updateReviewAction, INITIAL);
  // Shown immediately on click; the server's answer confirms or reverts it.
  const [flags, setFlags] = useState({
    is_approved: review.is_approved,
    is_featured: review.is_featured,
  });
  const [removed, setRemoved] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    setFlags({ is_approved: review.is_approved, is_featured: review.is_featured });
  }, [review.is_approved, review.is_featured]);

  const lastResponseRef = useRef(state);
  useEffect(() => {
    if (state !== lastResponseRef.current) {
      setPending(false);
      lastResponseRef.current = state;
      if (state.error) {
        setFlags({ is_approved: review.is_approved, is_featured: review.is_featured });
      }
    }
  }, [state, review.is_approved, review.is_featured]);

  function update(patch: { is_approved?: boolean; is_featured?: boolean }) {
    const fd = new FormData();
    fd.set("payload", JSON.stringify({ id: review.id, ...patch }));
    setFlags((f) => ({ ...f, ...patch }));
    setPending(true);
    startTransition(() => formAction(fd));
  }

  async function handleDelete() {
    if (!confirm(interpolate(r.confirmDelete, { name: review.customer_name }))) return;
    const fd = new FormData();
    fd.set("id", review.id);
    setDeleteError(null);
    setRemoved(true);
    const result = await deleteReviewAction(fd).catch(() => ({ ok: false }));
    if (!result.ok) {
      setRemoved(false);
      setDeleteError(c.failed);
    }
  }

  if (removed) return null;

  const formattedDate = formatDateTime(review.created_at, locale, { withTime: true });

  return (
    <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-semibold">{review.customer_name}</h3>
            <StarRating rating={review.rating} />
            {!flags.is_approved && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[13px] font-medium text-amber-700">
                {c.pending}
              </span>
            )}
            {flags.is_featured && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[13px] font-medium text-blue-700">
                {c.featured}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm">{review.comment}</p>
          <p className="mt-1 text-[13px] text-muted-foreground">{formattedDate}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          aria-label={interpolate(r.deleteLabel, { name: review.customer_name })}
        >
          <Trash2 className="h-4 w-4 text-red-600" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={flags.is_approved}
            onCheckedChange={(c) => update({ is_approved: c })}
            disabled={pending}
            aria-label={r.toggleApproved}
          />
          <Label className="cursor-pointer text-sm">{c.approved}</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={flags.is_featured}
            onCheckedChange={(c) => update({ is_featured: c })}
            disabled={pending}
            aria-label={r.toggleFeatured}
          />
          <Label className="cursor-pointer text-sm">{c.featured}</Label>
        </div>
      </div>

      {(state.error ?? deleteError) && (
        <p role="alert" className="mt-2 text-[13px] text-red-700">
          {state.error ?? deleteError}
        </p>
      )}
    </div>
  );
}
