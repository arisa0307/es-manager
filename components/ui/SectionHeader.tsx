import Link from "next/link";
import { cn } from "@/lib/utils";

/** ページ内の各まとまりの見出し。本文より一段大きくして区切りを分かりやすくする */
export function SectionHeader({
  title,
  count,
  href,
  linkLabel = "すべて見る",
  action,
  className,
}: {
  title: React.ReactNode;
  count?: number;
  href?: string;
  linkLabel?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3 flex items-center justify-between gap-3", className)}>
      <h2 className="min-w-0 text-base font-semibold text-foreground">
        {title}
        {count !== undefined && (
          <span className="ml-1.5 text-sm font-normal text-muted-foreground">{count}</span>
        )}
      </h2>
      {action}
      {href && (
        <Link
          href={href}
          className="shrink-0 rounded-md px-1.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}
