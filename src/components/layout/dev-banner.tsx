import { Construction } from "lucide-react";

export function DevBanner({ text }: { text: string }) {
  return (
    <div className="bg-ink px-4 py-2 text-center text-xs text-white sm:text-sm">
      <Construction aria-hidden className="mr-2 inline size-4 align-[-3px]" />
      {text}
    </div>
  );
}
