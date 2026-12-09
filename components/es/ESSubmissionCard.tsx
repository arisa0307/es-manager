"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { esHref } from "@/lib/item-links";
import {
  deleteES,
  deleteESSubmission,
  getEsFileUrl,
} from "@/lib/actions/es";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ToggleHint, toggleRowClass } from "@/components/ui/Disclosure";
import { ESForm } from "./ESForm";
import { ESSubmissionForm } from "./ESSubmissionForm";
import { countWords, formatDate, formatTags, getSelectionResultColor } from "@/lib/utils";
import type { Company, ESSubmissionWithDetails } from "@/types";

export function ESSubmissionCard({
  submission,
  companies,
  templates = [],
  showCompany = false,
}: {
  submission: ESSubmissionWithDetails;
  companies: Pick<Company, "id" | "name">[];
  templates?: {
    id: string;
    title: string;
    question: string;
    answer: string | null;
    word_count: number | null;
  }[];
  showCompany?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const questions = submission.es ?? [];
  // 1つのESの回答はまとめて読むことが多いので、最初から全部開いておく。
  // 個別に閉じた設問だけを覚えておく（新しく追加した設問も開いた状態で出る）。
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const isExpanded = (id: string) => !collapsedIds.has(id);
  const toggleQuestion = (id: string) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const answered = questions.filter((q) => q.answer);
  const allExpanded = answered.every((q) => isExpanded(q.id));
  const setAll = (expand: boolean) =>
    setCollapsedIds(expand ? new Set() : new Set(answered.map((q) => q.id)));

  const openFile = () => {
    if (!submission.file_path) return;
    startTransition(async () => {
      const url = await getEsFileUrl(submission.file_path!);
      if (url) window.open(url, "_blank", "noopener");
    });
  };

  if (editing) {
    return (
      <div className="rounded-xl border border-border bg-card p-3 shadow-sm">
        <ESSubmissionForm
          companies={companies}
          submission={submission}
          defaultCompanyId={submission.company_id}
          onSuccess={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-border bg-card shadow-sm ${isPending ? "opacity-60" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
        {submission.kind === "アンケート" && (
          <Badge className="bg-teal-500/10 text-teal-700 dark:text-teal-300">
            アンケート
          </Badge>
        )}
        <Badge className="bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
          {submission.phase}
        </Badge>
        {showCompany && submission.companies && (
          <Link
            href={esHref(submission)}
            title="企業ページで、このES提出を開く"
            className="text-sm font-medium hover:underline"
          >
            {submission.companies.name}
          </Link>
        )}
        {submission.title && (
          <span className="text-sm text-muted-foreground">{submission.title}</span>
        )}
        {submission.result && (
          <Badge className={getSelectionResultColor(submission.result)}>
            {submission.result}
          </Badge>
        )}
        <span className="text-xs text-muted-foreground">
          {submission.submitted_on
            ? `提出 ${formatDate(submission.submitted_on)}`
            : ""}
        </span>
        <span className="text-xs text-muted-foreground">設問{questions.length}</span>

        <div className="ml-auto flex gap-1">
          {submission.file_path && (
            <Button variant="ghost" size="sm" onClick={openFile} disabled={isPending}>
              添付
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
            編集
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (
                confirm(
                  `この提出（${submission.phase}${submission.title ? ` / ${submission.title}` : ""}）と設問${questions.length}件を削除しますか？`
                )
              )
                startTransition(() => deleteESSubmission(submission.id));
            }}
          >
            削除
          </Button>
        </div>
      </div>

      <div className="space-y-2 p-3">
        {submission.memo && (
          <p className="whitespace-pre-wrap text-xs text-muted-foreground">
            {submission.memo}
          </p>
        )}

        {answered.length > 1 && (
          <div className="flex justify-end">
            <Button variant="secondary" size="sm" onClick={() => setAll(!allExpanded)}>
              {allExpanded ? "回答をすべて閉じる" : "回答をすべて開く"}
            </Button>
          </div>
        )}

        {questions.length === 0 && !addingQuestion && (
          <p className="py-1 text-sm text-muted-foreground">設問がありません</p>
        )}

        {questions.map((q) =>
          editingQuestionId === q.id ? (
            <div key={q.id} className="rounded-lg border border-border bg-muted/20 p-3">
              <ESForm
                companyId={submission.company_id}
                submissionId={submission.id}
                es={q}
                templates={templates}
                onSuccess={() => setEditingQuestionId(null)}
                onCancel={() => setEditingQuestionId(null)}
              />
            </div>
          ) : (
            <div
              key={q.id}
              className="rounded-lg border border-border bg-muted/20 px-3 py-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                {q.answer ? (
                  <button
                    type="button"
                    onClick={() => toggleQuestion(q.id)}
                    aria-expanded={isExpanded(q.id)}
                    className={`${toggleRowClass} -mx-1.5 -my-1 min-w-0 flex-1 items-start px-1.5 py-1`}
                  >
                    <span className="min-w-0 flex-1 text-sm font-medium">{q.question}</span>
                    <ToggleHint open={isExpanded(q.id)} className="mt-0.5" />
                  </button>
                ) : (
                  <p className="min-w-0 text-sm font-medium">{q.question}</p>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {(() => {
                  const words = countWords(q.answer);
                  const over = q.word_count !== null && words > q.word_count;
                  return (
                    <Badge
                      className={
                        over
                          ? "bg-red-500/10 text-red-600 dark:text-red-400"
                          : "bg-muted text-muted-foreground"
                      }
                    >
                      {words}
                      {q.word_count !== null && ` / ${q.word_count}`} 文字
                    </Badge>
                  );
                })()}
                {q.tags && q.tags.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {formatTags(q.tags)}
                  </span>
                )}
                {/* 設問名の幅を確保するため、操作ボタンは文字数の行に置く */}
                <div className="ml-auto flex shrink-0 gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingQuestionId(q.id)}
                  >
                    編集
                  </Button>
                  <Button
                    variant="dangerGhost"
                    size="sm"
                    onClick={() => {
                      if (confirm("この設問を削除しますか？"))
                        startTransition(() => deleteES(q.id));
                    }}
                  >
                    削除
                  </Button>
                </div>
              </div>
              {q.answer &&
                (isExpanded(q.id) ? (
                  <p className="mt-2 whitespace-pre-wrap break-words border-t border-border pt-2 text-sm leading-relaxed text-foreground">
                    {q.answer}
                  </p>
                ) : (
                  /* 閉じていても書き出しだけは見えるようにする */
                  <p className="mt-2 line-clamp-1 border-t border-border pt-2 text-sm text-muted-foreground">
                    {q.answer}
                  </p>
                ))}
            </div>
          )
        )}

        {addingQuestion ? (
          <div className="rounded-lg border border-border bg-muted/20 p-3">
            <ESForm
              companyId={submission.company_id}
              submissionId={submission.id}
              templates={templates}
              onSuccess={() => setAddingQuestion(false)}
              onCancel={() => setAddingQuestion(false)}
            />
          </div>
        ) : (
          <Button variant="secondary" size="sm" onClick={() => setAddingQuestion(true)}>
            + 設問を追加
          </Button>
        )}
      </div>
    </div>
  );
}
