import {
  Building2,
  CreditCard,
  FileWarning,
  Gift,
  Globe,
  Heart,
  Home,
  Mail,
  MessageSquareWarning,
  PhoneCall,
  ShoppingBag,
  TrendingUp,
  UserX,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/i18n/dictionaries";
import { Badge } from "@/components/ui/badge";

type CategoryKey = keyof Dictionary["categories"];

/** Catégories de la première version (MVP), puis les suivantes. */
export const categoryOrder: { key: CategoryKey; Icon: LucideIcon; mvp: boolean }[] = [
  { key: "sms", Icon: MessageSquareWarning, mvp: true },
  { key: "phishing", Icon: Mail, mvp: true },
  { key: "fakeSite", Icon: Globe, mvp: true },
  { key: "marketplace", Icon: ShoppingBag, mvp: true },
  { key: "housing", Icon: Home, mvp: true },
  { key: "bank", Icon: CreditCard, mvp: true },
  { key: "holiday", Icon: Building2, mvp: false },
  { key: "phone", Icon: PhoneCall, mvp: false },
  { key: "contest", Icon: Gift, mvp: false },
  { key: "investment", Icon: TrendingUp, mvp: false },
  { key: "romance", Icon: Heart, mvp: false },
  { key: "identity", Icon: UserX, mvp: false },
  { key: "documents", Icon: FileWarning, mvp: false },
];

export function Categories({ t, soon }: { t: Dictionary["categories"]; soon: string }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {categoryOrder.map(({ key, Icon, mvp }) => (
        <li key={key} className="flex gap-4 rounded-2xl border border-line bg-surface p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon aria-hidden className="size-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-medium text-ink">{t[key].title}</h3>
              {!mvp && <Badge>{soon}</Badge>}
            </div>
            <p className="mt-1 text-sm text-ink-muted">{t[key].body}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
