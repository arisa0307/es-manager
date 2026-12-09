import { cn } from "@/lib/utils";

/*
 * 畳める（開閉できる）場所の共通の見た目。
 * 「ここを押すと開く」が分かるように、どこでも同じ下向き矢印と「開く／閉じる」の文字を出す。
 *
 * open を渡すとその値で表示を切り替える（ボタン＋state で開閉している場所向け）。
 * 渡さないときは、いちばん近い <details> の開閉に合わせて CSS だけで切り替わる。
 */

// Tailwind はソース中の文字列をそのまま拾うので、クラス名は組み立てずに書き切る
export function Chevron({ open, className }: { open?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      className={cn(
        "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
        open === undefined
          ? "[details[open]>summary_&]:rotate-180"
          : open && "rotate-180",
        className
      )}
    >
      <path
        d="M4 6l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 右端に出す「開く ⌄ / 閉じる ⌃」の小さな目印 */
export function ToggleHint({
  open,
  openLabel = "開く",
  closeLabel = "閉じる",
  className,
}: {
  open?: boolean;
  openLabel?: string;
  closeLabel?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground transition-colors group-hover/toggle:border-muted-foreground/40 group-hover/toggle:text-foreground",
        className
      )}
    >
      {open === undefined ? (
        <>
          <span className="[details[open]>summary_&]:hidden">{openLabel}</span>
          <span className="hidden [details[open]>summary_&]:inline">{closeLabel}</span>
        </>
      ) : (
        <span>{open ? closeLabel : openLabel}</span>
      )}
      <Chevron open={open} className="h-3.5 w-3.5 text-current" />
    </span>
  );
}

/** 開閉ボタン／summary に付けるクラス。行全体が押せることを、ホバー時の背景で示す */
export const toggleRowClass =
  "group/toggle flex w-full cursor-pointer list-none items-center gap-2 rounded-lg text-left transition-colors hover:bg-muted/60 [&::-webkit-details-marker]:hidden";
