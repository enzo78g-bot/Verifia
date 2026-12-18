import { cn } from "@/lib/cn";

export function SectionHeading({
  title,
  subtitle,
  align = "center",
  as: Tag = "h2",
}: {
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  as?: "h1" | "h2";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <Tag
        className={cn(
          "font-semibold tracking-tight text-ink",
          Tag === "h1" ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl",
        )}
      >
        {title}
      </Tag>
      {subtitle && <p className="mt-3 text-base text-ink-muted sm:text-lg">{subtitle}</p>}
    </div>
  );
}
