"use client";

import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({ label, pending, className }: { label: string; pending: string; className?: string }) {
  const status = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={status.pending} className={className} aria-busy={status.pending}>
      {status.pending && <Loader2 aria-hidden className="size-4 animate-spin" />}
      {status.pending ? pending : label}
    </Button>
  );
}
