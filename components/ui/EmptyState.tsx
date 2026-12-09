import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  compact,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** カードの中など、狭い場所で使う控えめな表示 */
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-4 text-center",
        compact ? "py-4" : "py-16",
        className
      )}
    >
      <p className={cn("font-medium", compact ? "text-sm text-muted-foreground" : "text-sm text-foreground")}>
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
