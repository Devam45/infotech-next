"use client";

import { useState, useEffect, useRef } from "react";
import { useFormState, useFormStatus } from "react-dom";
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

type Rating = 1 | 2 | 3 | 4 | 5;

const INITIAL: UpdateState = { error: null, message: null };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Adding…
        </>
      ) : (
        "Add review"
      )}
    </Button>
  );
}

export function NewReviewDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState<Rating>(5);
  const [comment, setComment] = useState("");
  const [approved, setApproved] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [state, formAction] = useFormState<UpdateState, FormData>(createReviewAction, INITIAL);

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
    formAction(formData);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-1 h-4 w-4" />
          Add review
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white">
        <DialogHeader>
          <DialogTitle>Add review</DialogTitle>
          <DialogDescription>
            For reviews collected outside the website (Google, WhatsApp, in-shop). The added review
            is approved by default since you&apos;re vouching for it.
          </DialogDescription>
        </DialogHeader>

        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="customer_name">Customer name</Label>
            <Input
              id="customer_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rohit Kale"
              required
              minLength={2}
              maxLength={100}
            />
          </div>

          <div className="space-y-1">
            <Label>Rating</Label>
            <div>
              <StarRatingPicker value={rating} onChange={setRating} />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="comment">Comment</Label>
            <Textarea
              id="comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What did the customer say about your service?"
              required
              minLength={5}
              maxLength={2000}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="font-medium">Approved</Label>
                <p className="text-xs text-gray-500">Visible on public site</p>
              </div>
              <Switch checked={approved} onCheckedChange={setApproved} />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label className="font-medium">Featured</Label>
                <p className="text-xs text-gray-500">Shows on homepage carousel</p>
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
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {state.error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
            >
              Cancel
            </Button>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
