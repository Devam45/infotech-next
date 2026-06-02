"use client";

import { useState, useEffect, useRef } from "react";
import { useFormState } from "react-dom";
import { Trash2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { StarRating } from "./StarRating";
import { updateReviewAction, deleteReviewAction, type UpdateState } from "./actions";
import type { Review } from "@/ports/types";

interface Props {
  review: Review;
}

const INITIAL: UpdateState = { error: null, message: null };

export function ReviewCard({ review }: Props) {
  const [pending, setPending] = useState(false);
  const [state, formAction] = useFormState<UpdateState, FormData>(updateReviewAction, INITIAL);

  const lastResponseRef = useRef(state);
  useEffect(() => {
    if (state !== lastResponseRef.current) {
      setPending(false);
      lastResponseRef.current = state;
    }
  }, [state]);

  function update(patch: { is_approved?: boolean; is_featured?: boolean }) {
    const fd = new FormData();
    fd.set("payload", JSON.stringify({ id: review.id, ...patch }));
    setPending(true);
    formAction(fd);
  }

  async function handleDelete() {
    if (!confirm(`Delete this review by ${review.customer_name}?`)) return;
    const fd = new FormData();
    fd.set("id", review.id);
    await deleteReviewAction(fd);
  }

  const formattedDate = new Date(review.created_at).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="rounded-md border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-medium text-gray-900">{review.customer_name}</h3>
            <StarRating rating={review.rating} />
            {!review.is_approved && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                Pending
              </span>
            )}
            {review.is_featured && (
              <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                Featured
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-700">{review.comment}</p>
          <p className="mt-1 text-xs text-gray-500">{formattedDate}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleDelete}
          aria-label={`Delete review by ${review.customer_name}`}
        >
          <Trash2 className="h-4 w-4 text-red-600" />
        </Button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 border-t pt-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={review.is_approved}
            onCheckedChange={(c) => update({ is_approved: c })}
            disabled={pending}
            aria-label="Toggle approved"
          />
          <Label className="cursor-pointer text-sm">Approved</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            checked={review.is_featured}
            onCheckedChange={(c) => update({ is_featured: c })}
            disabled={pending}
            aria-label="Toggle featured"
          />
          <Label className="cursor-pointer text-sm">Featured</Label>
        </div>
      </div>

      {state.error && <p className="mt-2 text-xs text-red-700">{state.error}</p>}
    </div>
  );
}
