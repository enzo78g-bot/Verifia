import Link from "next/link";

export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight text-ink">
      <svg aria-hidden viewBox="0 0 32 32" className="size-7">
        <path d="M16 3 5 7v8c0 6.6 4.6 12.1 11 14 6.4-1.9 11-7.4 11-14V7L16 3Z" className="fill-brand-600" />
        <path d="m11 16 3.5 3.5L21.5 12" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-lg">Verifia</span>
    </Link>
  );
}
