"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { deleteTask, toggleTaskDone } from "@/lib/actions/tasks";
import { Badge } from "@/components/ui/Badge";
import { LinkifiedText } from "@/components/ui/LinkifiedText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { TaskForm } from "./TaskForm";
import { itemDomId } from "@/lib/item-links";
import { useItemHighlight } from "@/lib/use-item-highlight";
import { useFeatures } from "@/components/providers/FeaturesProvider";
import { formatDate, getPriorityColor, getSelectionResultColor, isOverdue } from "@/lib/utils";
import {
  DESIRED_LEVEL_LABELS,
  TASK_KIND_LABELS,
  TASK_PRIORITY_LABELS,
  type Company,
  type DesiredLevel,
  type TaskKind,
  type TaskPriority,
  type TaskWithCompany,
} from "@/types";
import { ToggleHint, toggleRowClass } from "@/components/ui/Disclosure";

export function TaskList({
  tasks,
  companies,
  initialItem = null,
}: {
  tasks: TaskWithCompany[];
  companies: Pick<Company, "id" | "name">[];
  /** URL の item=task-...（開いたときに目立たせるタスク） */
  initialItem?: string | null;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TaskWithCompany | null>(null);
  // 目立たせたいタスクが完了済みなら、「完了済み」を最初から開いておく
  const [doneOpen, setDoneOpen] = useState(() =>
    tasks.some((t) => t.is_done && itemDomId.task(t.id) === initialItem)
  );
  useItemHighlight(initialItem);
  const editForm = (task: TaskWithCompany) => (
    <Card key={task.id} id={itemDomId.task(task.id)} className="scroll-mt-24">
      <TaskForm
        companies={companies}
        task={task}
        onSuccess={() => setEditing(null)}
        onCancel={() => setEditing(null)}
      />
    </Card>
  );
  const [isPending, startTransition] = useTransition();
  const features = useFeatures();

  // 楽観的更新: クリック直後に画面へ反映し、サーバ往復(約1.5〜2秒)を待たせない。
  // サーバ側の再検証が終わると props が更新され、自動的に実データへ同期される。
  type TaskAction =
    | { type: "toggle"; id: string; value: boolean }
    | { type: "delete"; id: string };
  const [optimisticTasks, applyOptimistic] = useOptimistic(
    tasks,
    (state: TaskWithCompany[], action: TaskAction) => {
      if (action.type === "toggle") {
        return state.map((t) =>
          t.id === action.id ? { ...t, is_done: action.value } : t
        );
      }
      // 削除(ゴミ箱へ): 親と子を一覧から消す
      return state.filter(
        (t) => t.id !== action.id && t.parent_task_id !== action.id
      );
    }
  );

  const toggleDone = (id: string, value: boolean) =>
    startTransition(async () => {
      applyOptimistic({ type: "toggle", id, value });
      await toggleTaskDone(id, value);
    });
  const removeTask = (id: string) =>
    startTransition(async () => {
      applyOptimistic({ type: "delete", id });
      await deleteTask(id);
    });

  // 完了済みは折りたたみのコンパクト表示にまとめ、未完了だけをカードで並べる。
  const activeTasks = optimisticTasks.filter((t) => !t.is_done);
  const doneTasks = optimisticTasks.filter((t) => t.is_done);

  // 親タスクの直後に子タスクを並べ、子はインデントして表示する(未完了のみ)。
  const byId = new Map(activeTasks.map((t) => [t.id, t]));
  const childrenOf = new Map<string, TaskWithCompany[]>();
  const roots: TaskWithCompany[] = [];
  for (const t of activeTasks) {
    const pid = t.parent_task_id;
    if (pid && byId.has(pid)) {
      const arr = childrenOf.get(pid) ?? [];
      arr.push(t);
      childrenOf.set(pid, arr);
    } else {
      roots.push(t);
    }
  }
  const ordered: { task: TaskWithCompany; depth: number }[] = [];
  for (const r of roots) {
    ordered.push({ task: r, depth: 0 });
    for (const c of childrenOf.get(r.id) ?? []) {
      ordered.push({ task: c, depth: 1 });
    }
  }

  if (tasks.length === 0 && !showForm) {
    return (
      <EmptyState
        title="タスクがありません"
        action={<Button onClick={() => setShowForm(true)}>タスクを追加</Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      {showForm && (
        <Card>
          <TaskForm
            companies={companies}
            onSuccess={() => setShowForm(false)}
            onCancel={() => setShowForm(false)}
          />
        </Card>
      )}
      {!showForm && (
        <Button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
        >
          + タスク追加
        </Button>
      )}
      <div className={`space-y-2 ${isPending ? "opacity-60" : ""}`}>
        {ordered.map(({ task, depth }) =>
          editing?.id === task.id ? (
            editForm(task)
          ) : (
          <Card
            key={task.id}
            id={itemDomId.task(task.id)}
            className={`scroll-mt-24 transition-shadow ${task.is_done ? "opacity-60" : ""} ${depth > 0 ? "ml-6 border-l-2 border-l-accent/30" : ""}`}
          >
            {/* スマホでは操作ボタンを下に回して、本文の幅を確保する */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
              <div className="flex min-w-0 flex-1 items-start gap-3">
              <input
                type="checkbox"
                checked={task.is_done}
                onChange={() => toggleDone(task.id, !task.is_done)}
                aria-label={task.is_done ? "未完了に戻す" : "完了にする"}
                className="mt-1 h-4 w-4 shrink-0 rounded border-border"
              />
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${task.is_done ? "line-through text-muted-foreground" : ""}`}>
                  {task.title}
                </p>
                {task.memo && (
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">
                    <LinkifiedText text={task.memo} />
                  </p>
                )}
                <div className="flex flex-wrap gap-2 mt-1.5">
                  <Badge className={getPriorityColor(task.priority as TaskPriority)}>
                    {TASK_PRIORITY_LABELS[task.priority as TaskPriority]}
                  </Badge>
                  {features.gtd && task.kind && task.kind !== "next" && (
                    <Badge className="bg-muted text-muted-foreground">
                      {TASK_KIND_LABELS[task.kind as TaskKind]}
                      {task.kind === "waiting" && task.waiting_on
                        ? `：${task.waiting_on}`
                        : ""}
                    </Badge>
                  )}
                  {features.focus && typeof task.est_pomos === "number" && (
                    <Badge className="bg-muted text-muted-foreground">
                      {task.est_pomos === 0 ? "小" : `${task.est_pomos}ポモ`}
                    </Badge>
                  )}
                  {task.result && (
                    <Badge className={getSelectionResultColor(task.result)}>
                      {task.result}
                    </Badge>
                  )}
                  {task.deadline && (
                    <span className={`text-xs ${isOverdue(task.deadline, task.is_done) ? "text-red-600 dark:text-red-400 font-medium" : "text-muted-foreground"}`}>
                      {formatDate(task.deadline)}
                    </span>
                  )}
                  {task.companies && (
                    <Link href={`/companies/${task.companies.id}`} className="text-xs text-muted-foreground hover:underline">
                      {task.companies.name}
                    </Link>
                  )}
                  {task.companies?.desired_level && (
                    <span className="text-xs text-muted-foreground">
                      志望度 {DESIRED_LEVEL_LABELS[task.companies.desired_level as DesiredLevel]}
                    </span>
                  )}
                </div>
              </div>
              </div>
              <div className="flex justify-end gap-1 sm:shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowForm(false);
                    setEditing(task);
                  }}
                >
                  編集
                </Button>
                <Button variant="danger" size="sm" onClick={() => { if (confirm("ゴミ箱へ移動しますか？")) removeTask(task.id); }}>ゴミ箱へ</Button>
              </div>
            </div>
          </Card>
          )
        )}
      </div>

      {doneTasks.length > 0 && (
        <details
          open={doneOpen || ordered.length === 0}
          onToggle={(e) => setDoneOpen(e.currentTarget.open)}
          className="group"
        >
          <summary className={`${toggleRowClass} border border-border bg-card px-3 py-2.5 text-sm`}>
            <span className="font-medium text-foreground">完了済みのタスク</span>
            <span className="text-muted-foreground">{doneTasks.length}件</span>
            <ToggleHint className="ml-auto" />
          </summary>
          <div className={`mt-2 space-y-1 ${isPending ? "opacity-60" : ""}`}>
            {doneTasks.map((task) =>
              editing?.id === task.id ? (
                editForm(task)
              ) : (
              <div
                key={task.id}
                id={itemDomId.task(task.id)}
                className="scroll-mt-24 flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-shadow hover:bg-muted/60"
              >
                <input
                  type="checkbox"
                  checked
                  onChange={() => toggleDone(task.id, false)}
                  className="h-4 w-4 shrink-0 rounded border-border"
                />
                <span className="flex-1 min-w-0 truncate text-muted-foreground line-through">
                  {task.companies && (
                    <Link
                      href={`/companies/${task.companies.id}`}
                      className="hover:underline"
                    >
                      {task.companies.name}
                    </Link>
                  )}
                  {task.companies && "・"}
                  {task.title}
                </span>
                {task.deadline && (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDate(task.deadline)}
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowForm(false);
                    setEditing(task);
                  }}
                  className="shrink-0"
                >
                  編集
                </Button>
                <Button
                  type="button"
                  variant="dangerGhost"
                  size="sm"
                  onClick={() => {
                    if (confirm("ゴミ箱へ移動しますか？")) removeTask(task.id);
                  }}
                  className="shrink-0"
                >
                  ゴミ箱へ
                </Button>
              </div>
              )
            )}
          </div>
        </details>
      )}
    </div>
  );
}
