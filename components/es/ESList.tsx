"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ESSubmissionForm } from "./ESSubmissionForm";
import { ESSubmissionCard } from "./ESSubmissionCard";
import type { Company, ESSubmissionWithDetails } from "@/types";
import { itemDomId } from "@/lib/item-links";
import { replaceQuery, useItemHighlight } from "@/lib/use-item-highlight";
import { ToggleHint, toggleRowClass } from "@/components/ui/Disclosure";

export function ESList({
  submissions,
  companies,
  templates = [],
  initialItem = null,
  initialGroups = [],
}: {
  /** URL の item=es-...（開いたときに目立たせる ES 提出） */
  initialItem?: string | null;
  /** URL の groups=...（開いている企業のまとまり。戻るボタンで同じ状態に戻すため） */
  initialGroups?: string[];
  submissions: ESSubmissionWithDetails[];
  companies: Pick<Company, "id" | "name">[];
  templates?: {
    id: string;
    title: string;
    question: string;
    answer: string | null;
    word_count: number | null;
  }[];
}) {
  const [showForm, setShowForm] = useState(false);

  // 企業ごとにまとめて折りたたむ
  const groups = useMemo(() => {
    const map = new Map<
      string,
      { name: string; items: ESSubmissionWithDetails[] }
    >();
    for (const s of submissions) {
      const key = s.companies?.id ?? "none";
      const name = s.companies?.name ?? "企業未設定";
      if (!map.has(key)) map.set(key, { name, items: [] });
      map.get(key)!.items.push(s);
    }
    return [...map.entries()]
      .map(([key, g]) => ({ key, ...g }))
      .sort((a, b) => {
        if (a.key === "none") return 1;
        if (b.key === "none") return -1;
        return a.name.localeCompare(b.name, "ja");
      });
  }, [submissions]);

  // 開いているまとまり: URL の groups=... と、item=... の ES 提出を含むまとまり
  const [open, setOpen] = useState<Set<string>>(() => {
    const set = new Set(initialGroups);
    const target = submissions.find((s) => itemDomId.es(s.id) === initialItem);
    if (target) set.add(target.companies?.id ?? "none");
    return set;
  });
  useItemHighlight(initialItem);
  const isOpen = (key: string) => groups.length === 1 || open.has(key);
  const toggle = (key: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      replaceQuery({ groups: [...next].join(",") || null, item: null });
      return next;
    });

  const allGroupsOpen = groups.length > 0 && groups.every((g) => isOpen(g.key));
  const setAllGroups = (openAll: boolean) => {
    const next = new Set(openAll ? groups.map((g) => g.key) : []);
    replaceQuery({ groups: [...next].join(",") || null, item: null });
    setOpen(next);
  };

  if (submissions.length === 0 && !showForm) {
    return (
      <EmptyState
        title="ES提出がまだありません"
        description="インターン用・本選考用など「ES提出」を作り、その中に設問を追加します"
        action={<Button onClick={() => setShowForm(true)}>ES提出を登録</Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      {showForm && (
        <Card>
          <ESSubmissionForm
            companies={companies}
            onSuccess={() => setShowForm(false)}
            onCancel={() => setShowForm(false)}
          />
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {!showForm ? (
          <Button onClick={() => setShowForm(true)}>+ ES提出を登録</Button>
        ) : (
          <span />
        )}
        {groups.length > 1 && (
          <Button variant="secondary" size="sm" onClick={() => setAllGroups(!allGroupsOpen)}>
            {allGroupsOpen ? "企業をすべて閉じる" : "企業をすべて開く"}
          </Button>
        )}
      </div>

      <div className="space-y-3">
        {groups.map((group) => (
          <div key={group.key}>
            <button
              type="button"
              onClick={() => toggle(group.key)}
              aria-expanded={isOpen(group.key)}
              className={`${toggleRowClass} mb-2 border border-border bg-card px-3 py-2.5`}
            >
              <span className="min-w-0 truncate text-sm font-medium">{group.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {group.items.length}提出
              </span>
              <ToggleHint open={isOpen(group.key)} className="ml-auto" />
            </button>
            {isOpen(group.key) && (
              <div className="space-y-3">
                {group.items.map((s) => (
                  <div
                    key={s.id}
                    id={itemDomId.es(s.id)}
                    className="scroll-mt-24 rounded-lg transition-shadow"
                  >
                    <ESSubmissionCard
                      submission={s}
                      companies={companies}
                      templates={templates}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
