"use client";

import { useFormState } from "react-dom";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FaqEntry, FaqCategoryId } from "@/ports/types";
import { FAQ_CATEGORY_IDS } from "@/ports/types";
import { createFaqAction, updateFaqAction, type FaqActionState } from "./actions";

interface Props {
  initial?: FaqEntry;
}

const CATEGORY_LABELS: Record<FaqCategoryId, string> = {
  hours: "Hours & Visiting",
  repairs: "Repairs & Service",
  products: "Products & Pricing",
  cctv: "CCTV & Installation",
  payments: "Payments & Receipts",
};

const INITIAL_STATE: FaqActionState = { error: null, message: null };

export function FaqForm({ initial }: Props) {
  const router = useRouter();
  const isEdit = Boolean(initial);

  // useFormState dispatches the right action depending on mode
  const action = isEdit ? updateFaqAction : createFaqAction;
  const [state, formAction] = useFormState(action, INITIAL_STATE);
  const [isPending, startTransition] = useTransition();

  // Form fields as local state. Plain useState (no react-hook-form needed
  // for this small a form — keeps the deps light and matches the JSON-payload
  // server action contract directly).
  const [category, setCategory] = useState<FaqCategoryId>(initial?.category ?? "hours");
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [answer, setAnswer] = useState(initial?.answer ?? "");
  const [sortOrder, setSortOrder] = useState<number>(initial?.sort_order ?? 0);
  const [isPublished, setIsPublished] = useState<boolean>(initial?.is_published ?? true);

  // Redirect back to list on successful save
  useEffect(() => {
    if (state.message) {
      router.push("/admin/faq?saved=1");
    }
  }, [state.message, router]);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = {
      ...(isEdit ? { id: initial!.id } : {}),
      category,
      question,
      answer,
      sort_order: sortOrder,
      is_published: isPublished,
    };
    const formData = new FormData();
    formData.append("payload", JSON.stringify(payload));
    startTransition(() => {
      formAction(formData);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {state.error && (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </div>
      )}

      {/* Category */}
      <div className="space-y-1.5">
        <Label htmlFor="category">Category</Label>
        <Select value={category} onValueChange={(v) => setCategory(v as FaqCategoryId)}>
          <SelectTrigger id="category" className="bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FAQ_CATEGORY_IDS.map((cat) => (
              <SelectItem key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Question */}
      <div className="space-y-1.5">
        <Label htmlFor="question">Question</Label>
        <Input
          id="question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. What are your shop hours?"
          maxLength={500}
          required
        />
        <p className="text-xs text-gray-500">{question.length}/500 characters</p>
      </div>

      {/* Answer */}
      <div className="space-y-1.5">
        <Label htmlFor="answer">Answer</Label>
        <Textarea
          id="answer"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          placeholder="Write the answer in a conversational tone. Customers will see this on the public FAQ page."
          rows={8}
          maxLength={5000}
          required
        />
        <p className="text-xs text-gray-500">{answer.length}/5000 characters</p>
      </div>

      {/* Sort order + Publish */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="sort_order">Sort order</Label>
          <Input
            id="sort_order"
            type="number"
            min={0}
            max={9999}
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
          />
          <p className="text-xs text-gray-500">
            {isEdit
              ? "Position within the category (lower = earlier)."
              : "Leave at 0 to auto-place at the end of the category."}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="is_published">Status</Label>
          <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-white px-3 text-sm">
            <input
              id="is_published"
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4"
            />
            <span>Published (visible on public /faq)</span>
          </label>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 border-t pt-4">
        <Button type="button" variant="outline" onClick={() => router.push("/admin/faq")}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : isEdit ? "Save changes" : "Create FAQ"}
        </Button>
      </div>
    </form>
  );
}
