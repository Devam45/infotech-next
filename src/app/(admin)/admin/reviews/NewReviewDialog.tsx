"use client";

import { useState, useEffect, useRef, useActionState, startTransition } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { StarRatingPicker } from "./StarRating";
import { createReviewAction, type UpdateState } from "./actions";
import { useI18n } from "@/i18n/client";

type Rating = 1 | 2 | 3 | 4 | 5;

const INITIAL: UpdateState = { error: null, message: null };

function SubmitButton({ idle, busy }: { idle: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />}
      {pending ? busy : idle}
    </Button>
  );
}

export function NewReviewDialog() {
  const { t } = useI18n();
  const r = t.admin.reviews;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState<Rating>(5);
  const [comment, setComment] = useState("");
  const [approved, setApproved] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [state, formAction] = useActionState<UpdateState, FormData>(createReviewAction, INITIAL);

  // When the action returns a success message, close the dialog and reset state.
  const lastResponseRef = useRef(state);
  useEffect(() => {
    if (state !== lastResponseRef.current && state.message) {
      setOpen(false);
      setName("");
      setRating(5);
      setComment("");
      setApproved(true);
      setFeatured(false);
    }
    lastResponseRef.current = state;
  }, [state]);

  function handleSubmit(formData: FormData) {
    formData.set(
      "payload",
      JSON.stringify({
        customer_name: name,
        rating,
        comment,
        is_approved: approved,
        is_featured: featured,
      }),
    );
    startTransition(() => formAction(formData));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1 h-4 w-4" aria-hidden="true" />
          {r.add}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{r.add}</DialogTitle>
          <DialogDescription>{r.dialogDescription}</DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="customer_name">{r.customerName}</Label>
            <Input
              id="customer_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={r.namePlaceholder}
              required
              minLength={2}
              maxLength={100}
            />
          </div>

          <div className="space-y-1">
            <Label>{r.rating}</Label>
            <div>
              <StarRatingPicker value={rating} onChange={setRating} />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="comment">{r.comment}</Label>
            <Textarea
              id="comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={r.commentPlaceholder}
              required
              minLength={5}
              maxLength={2000}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label className="font-medium">{t.admin.common.approved}</Label>
                <p className="text-[13px] text-muted-foreground">{r.approvedHint}</p>
              </div>
              <Switch checked={approved} onCheckedChange={setApproved} />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <Label className="font-medium">{t.admin.common.featured}</Label>
                <p className="text-[13px] text-muted-foreground">{r.featuredHint}</p>
              </div>
              <Switch
                checked={featured}
                onCheckedChange={(c) => {
                  setFeatured(c);
                  if (c) setApproved(true);
                }}
              />
            </div>
          </div>

          {state.error && (
            <p
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            >
              {state.error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t.admin.common.cancel}
            </Button>
            <SubmitButton idle={r.add} busy={r.adding} />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
