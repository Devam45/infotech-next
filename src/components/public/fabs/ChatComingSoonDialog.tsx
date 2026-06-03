"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles, MessageCircle } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChatComingSoonDialog({ open, onOpenChange }: Props) {
  const phone = process.env.NEXT_PUBLIC_BUSINESS_PHONE ?? "";
  const waUrl = `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent("Hi, I have a question.")}`;

  function openWhatsApp() {
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white dark:bg-slate-900">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-accent" />
            AI Assistant — Coming Soon
          </DialogTitle>
          <DialogDescription className="pt-2">
            We&apos;re building a smart chat assistant that&apos;ll help you find the right laptop, book a repair, or get quick answers. Until then, the fastest way to reach us is WhatsApp — we usually reply within 5 minutes.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={openWhatsApp} className="mt-2 bg-green-600 text-white hover:bg-green-700">
          <MessageCircle className="mr-2 h-4 w-4" />
          Chat on WhatsApp
        </Button>
      </DialogContent>
    </Dialog>
  );
}