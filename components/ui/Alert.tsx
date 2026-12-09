import { cn } from "@/lib/utils";

const TONES = {
  error: "border-red-500/30 bg-red-500/5 text-red-700 dark:text-red-300",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200",
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  info: "border-accent/30 bg-accent/5 text-foreground",
} as const;

/** エラーやお知らせの帯。ライト/ダークどちらでも読める色にそろえる */
export function Alert({
  children,
  tone = "error",
  className,
}: {
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-4 py-3 text-sm", TONES[tone], className)}
    >
      {children}
    </div>
  );
}
