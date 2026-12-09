"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { signOut } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useFeatures } from "@/components/providers/FeaturesProvider";
import type { FeatureKey } from "@/lib/features";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  feature?: FeatureKey;
  /** スマホ下部メニューに常に出す（それ以外は「その他」の中） */
  primary?: boolean;
};

const allNavItems: NavItem[] = [
  { href: "/", label: "ホーム", icon: "◻", primary: true },
  { href: "/companies", label: "企業", icon: "◇", primary: true },
  { href: "/es", label: "ES", icon: "✎", primary: true },
  { href: "/tasks", label: "タスク", icon: "☑", primary: true },
  { href: "/focus", label: "集中", icon: "◐", feature: "focus" },
  { href: "/calendar", label: "カレンダー", icon: "▦", primary: true },
  { href: "/templates", label: "テンプレ", icon: "⎘" },
  { href: "/trash", label: "ゴミ箱", icon: "🗑" },
  { href: "/settings", label: "設定", icon: "⚙" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Sidebar() {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  const [isPending, startTransition] = useTransition();
  // 「その他」を開いたときのページ。ページを移ったら自動的に閉じた扱いになる
  const [moreOpenAt, setMoreOpenAt] = useState<string | null>(null);
  const moreOpen = moreOpenAt === pathname;
  const setMoreOpen = (open: boolean) => setMoreOpenAt(open ? pathname : null);
  const features = useFeatures();
  // オフにした個人向け機能はメニューに出さない
  const navItems = allNavItems.filter((item) => !item.feature || features[item.feature]);
  const primaryItems = navItems.filter((item) => item.primary);
  const moreItems = navItems.filter((item) => !item.primary);
  const moreActive = moreItems.some((item) => isActive(pathname, item.href));

  // 「その他」を開いている間は Esc で閉じられるようにする
  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpenAt(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const themeLabel = theme === "dark" ? "☀ ライトモード" : "☾ ダークモード";

  return (
    <>
      <aside className="hidden md:flex md:w-52 md:flex-col md:fixed md:inset-y-0 border-r border-border bg-sidebar">
        <div className="flex flex-col h-full px-3 py-5">
          <Link href="/" className="flex items-center gap-2 px-2 mb-6">
            <span className="font-bold text-foreground text-base tracking-tight">
              a.t
            </span>
            <span className="text-xs text-muted-foreground">就活管理</span>
          </Link>

          <nav className="flex-1 space-y-0.5">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors",
                    active
                      ? "bg-muted font-medium text-foreground before:absolute before:left-0 before:top-1/2 before:h-4 before:w-0.5 before:-translate-y-1/2 before:rounded-full before:bg-accent"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "w-4 text-center text-xs",
                      active ? "text-accent opacity-100" : "opacity-50"
                    )}
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto space-y-1">
            <button
              onClick={toggle}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted rounded-md transition-colors"
              aria-label="テーマ切替"
            >
              {theme === "dark" ? "☀ ライト" : "☾ ダーク"}
            </button>
            <button
              onClick={() => startTransition(() => signOut())}
              disabled={isPending}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-muted rounded-md transition-colors disabled:opacity-60"
            >
              ログアウト
            </button>
          </div>
        </div>
      </aside>

      {/* スマホ: よく使う5つ＋「その他」。9項目を詰め込むと文字が小さく横スクロールになるため */}
      {moreOpen && (
        <div className="md:hidden fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="その他のメニュー">
          <button
            type="button"
            aria-label="メニューを閉じる"
            className="absolute inset-0 bg-black/30"
            onClick={() => setMoreOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] mx-3 rounded-xl border border-border bg-card p-2 shadow-lg">
            <div className="grid grid-cols-2 gap-1">
              {moreItems.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-3 text-sm transition-colors",
                      active
                        ? "bg-muted font-medium text-foreground"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <span className={cn("w-4 text-center", active ? "text-accent" : "opacity-60")}>
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1 border-t border-border pt-2">
              <button
                type="button"
                onClick={toggle}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-foreground hover:bg-muted"
              >
                {themeLabel}
              </button>
              <button
                type="button"
                onClick={() => startTransition(() => signOut())}
                disabled={isPending}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-foreground hover:bg-muted disabled:opacity-60"
              >
                ⎋ ログアウト
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-border bg-sidebar/95 backdrop-blur-sm pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-6">
          {primaryItems.map((item) => {
            const active = isActive(pathname, item.href) && !moreOpen;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-col items-center gap-0.5 py-2 text-[11px] leading-tight transition-colors",
                  active ? "font-medium text-foreground" : "text-muted-foreground"
                )}
              >
                <span className={cn("text-base leading-none", active && "text-accent")}>
                  {item.icon}
                </span>
                <span className="max-w-full truncate">{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(!moreOpen)}
            aria-expanded={moreOpen}
            className={cn(
              "flex min-w-0 flex-col items-center gap-0.5 py-2 text-[11px] leading-tight transition-colors",
              moreOpen || moreActive ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            <span className={cn("text-base leading-none", (moreOpen || moreActive) && "text-accent")}>
              {moreOpen ? "✕" : "⋯"}
            </span>
            その他
          </button>
        </div>
      </nav>
    </>
  );
}
