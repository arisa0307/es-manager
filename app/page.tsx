import Link from "next/link";
import { taskHref } from "@/lib/item-links";
import { getCompanies } from "@/lib/actions/companies";
import { getGeneralEvents } from "@/lib/actions/general-events";
import { getScheduleForDates } from "@/lib/actions/schedule";
import { getTaskStats, getTasks } from "@/lib/actions/tasks";
import { getSelectionFunnelStats, type SelectionStats } from "@/lib/actions/stats";
import { getPendingResults, type PendingResult } from "@/lib/actions/pending";
import { GeneralEventsSection } from "@/components/dashboard/GeneralEventsSection";
import { NextActions } from "@/components/dashboard/NextActions";
import { PendingResults } from "@/components/dashboard/PendingResults";
import { SelectionFunnel } from "@/components/dashboard/SelectionFunnel";
import { TodayTomorrowSchedule } from "@/components/dashboard/TodayTomorrowSchedule";
import { buildRuleRecommendations, type RuleRecommendation } from "@/lib/recommendations";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { getStatusColor, getLevelColor, getResultColor, isActiveCompany, formatDate, getTodayString, addDaysToDateString } from "@/lib/utils";
import { COMPANY_RESULTS, COMPANY_STATUSES, DESIRED_LEVELS, type CompanyStatus, type DesiredLevel, type ScheduleItem } from "@/types";
import { Alert } from "@/components/ui/Alert";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let error: string | null = null;
  let companyStats = {
    total: 0,
    byStatus: {} as Record<string, number>,
    byLevel: {} as Record<string, number>,
    byResult: {} as Record<string, number>,
  };
  let taskStats = { pending: 0, completed: 0, overdue: 0, total: 0 };
  let companies: Awaited<ReturnType<typeof getCompanies>> = [];
  let activeCompanies: Awaited<ReturnType<typeof getCompanies>> = [];
  let activeCompaniesCount = 0;
  let tasks: Awaited<ReturnType<typeof getTasks>> = [];
  let nearestTaskByCompany = new Map<
    string,
    Awaited<ReturnType<typeof getTasks>>[number]
  >();
  let generalEvents: Awaited<ReturnType<typeof getGeneralEvents>> = [];
  let todayItems: ScheduleItem[] = [];
  let tomorrowItems: ScheduleItem[] = [];
  let ruleRecs: RuleRecommendation[] = [];
  let funnelStats: SelectionStats = {
    stages: [],
    interviewRounds: [],
    internshipAttended: 0,
    internshipUpcoming: 0,
  };
  let pendingResults: PendingResult[] = [];
  const today = getTodayString();
  const tomorrow = addDaysToDateString(today, 1);

  try {
    let scheduleItems: ScheduleItem[] = [];
    [taskStats, companies, tasks, generalEvents, scheduleItems, funnelStats, pendingResults] =
      await Promise.all([
      getTaskStats(),
      getCompanies({ sort: "deadline", order: "asc" }),
      getTasks({ isDone: false }),
      getGeneralEvents(),
      getScheduleForDates([today, tomorrow]),
      getSelectionFunnelStats(),
      getPendingResults(),
    ]);
    // 既に全企業を取得しているので、別クエリを投げず取得済みデータから集計する。
    companyStats = { total: companies.length, byStatus: {}, byLevel: {}, byResult: {} };
    for (const c of companies) {
      companyStats.byStatus[c.status] = (companyStats.byStatus[c.status] ?? 0) + 1;
      if (c.desired_level) {
        companyStats.byLevel[c.desired_level] =
          (companyStats.byLevel[c.desired_level] ?? 0) + 1;
      }
      if (c.result) {
        companyStats.byResult[c.result] = (companyStats.byResult[c.result] ?? 0) + 1;
      }
    }
    // ルールベースの推奨アクションは、企業を絞り込む前の全件から算出する。
    ruleRecs = buildRuleRecommendations(companies, tasks, today);
    // 1回の取得結果を日付で振り分ける（today/tomorrow で2回叩かない）。
    todayItems = scheduleItems.filter((i) => i.date === today);
    tomorrowItems = scheduleItems.filter((i) => i.date === tomorrow);
    activeCompanies = companies.filter(isActiveCompany);
    activeCompaniesCount = activeCompanies.length;
    activeCompanies = activeCompanies.slice(0, 6);
    nearestTaskByCompany = new Map();
    for (const task of tasks) {
      if (!task.company_id || nearestTaskByCompany.has(task.company_id)) continue;
      nearestTaskByCompany.set(task.company_id, task);
    }
    companies = companies.filter((c) => !c.deadline || c.deadline >= today).slice(0, 5);
    tasks = tasks.filter((t) => t.deadline && t.deadline >= today).slice(0, 5);
  } catch (e) {
    error = e instanceof Error ? e.message : "データ取得に失敗しました";
  }

  return (
    <>
      <PageHeader title="ホーム" description="今日やること・近い予定と、就活の進み具合" />

      {error && <Alert className="mb-4">{error}</Alert>}

      {/* まず「今日・明日」と「次にやること」。集計は下にまとめる */}
      <div className="space-y-8">
        <TodayTomorrowSchedule
          today={today}
          tomorrow={tomorrow}
          todayItems={todayItems}
          tomorrowItems={tomorrowItems}
        />

        <NextActions rules={ruleRecs} />

        <PendingResults items={pendingResults} />

        <div className="grid gap-6 sm:grid-cols-2 [&>*]:min-w-0">
          <section>
            <SectionHeader title="締切が近いタスク" href="/tasks" />
            <Card>
              {tasks.length === 0 ? (
                <EmptyState compact title="締切の近いタスクはありません" />
              ) : (
                <ul className="space-y-1">
                  {tasks.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={taskHref(t)}
                        className="group -mx-2 flex items-start justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                      >
                        <span className="min-w-0">
                          <span className="block break-words">{t.title}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {t.companies?.name ?? "企業未設定"}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                          {formatDate(t.deadline)}
                          <span aria-hidden className="text-muted-foreground/60 group-hover:text-foreground">›</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          <section>
            <SectionHeader title="締切が近い企業" href="/companies?sort=deadline&order=asc" />
            <Card>
              {companies.length === 0 ? (
                <EmptyState compact title="締切の近い企業はありません" />
              ) : (
                <ul className="space-y-1">
                  {companies.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/companies/${c.id}`}
                        className="-mx-2 flex justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                      >
                        <span className="min-w-0 truncate font-medium">{c.name}</span>
                        <span className="shrink-0 text-muted-foreground">{formatDate(c.deadline)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </div>

        <section>
          <SectionHeader title="選考中の企業（持ち駒）" count={activeCompaniesCount} href="/companies" />
          <Card>
            {activeCompanies.length === 0 ? (
              <EmptyState
                compact
                title="選考中の企業はありません"
                description="企業ページで企業を追加すると、ここに進み具合が出ます"
              />
            ) : (
              <ul className="space-y-1">
                {activeCompanies.map((c) => (
                  <li key={c.id}>
                    <Link
                      href={`/companies/${c.id}`}
                      className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                    >
                      <span className="min-w-0">
                        <span className="font-medium text-foreground">{c.name}</span>
                        {c.progress_note && (
                          <Badge className="ml-2 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
                            {c.progress_note}
                          </Badge>
                        )}
                        {nearestTaskByCompany.get(c.id) && (
                          <span className="block truncate text-xs text-muted-foreground">
                            直近タスク: {nearestTaskByCompany.get(c.id)?.title}
                            {nearestTaskByCompany.get(c.id)?.deadline &&
                              ` (${formatDate(nearestTaskByCompany.get(c.id)?.deadline ?? null)})`}
                          </span>
                        )}
                        {c.next_action && (
                          <span className="block truncate text-xs text-muted-foreground">
                            次のメモ: {c.next_action}
                          </span>
                        )}
                      </span>
                      <Badge className={getStatusColor(c.status as CompanyStatus)}>
                        {c.status}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </section>

        <GeneralEventsSection events={generalEvents} today={today} />

        {/* ここから下は振り返り用の集計 */}
        <section className="border-t border-border pt-8">
          <SectionHeader title="就活の進み具合" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <Stat label="企業" value={companyStats.total} />
            <Stat label="選考中" value={activeCompaniesCount} />
            <Stat label="未完了タスク" value={taskStats.pending} />
            <Stat label="完了タスク" value={taskStats.completed} />
            <Stat label="インターン参加" value={funnelStats.internshipAttended} />
            <Stat label="インターン予定" value={funnelStats.internshipUpcoming} />
          </div>
        </section>

        <SelectionFunnel
          stats={funnelStats.stages}
          interviewRounds={funnelStats.interviewRounds}
        />

        <div className="grid gap-6 sm:grid-cols-3 [&>*]:min-w-0">
          <BreakdownCard title="ステータス別" empty={companyStats.total === 0 ? "企業がまだありません" : null}>
            {COMPANY_STATUSES.map((s) => {
              const n = companyStats.byStatus[s] ?? 0;
              if (!n) return null;
              return (
                <BreakdownRow key={s} count={n}>
                  <Badge className={getStatusColor(s as CompanyStatus)}>{s}</Badge>
                </BreakdownRow>
              );
            })}
          </BreakdownCard>

          <BreakdownCard
            title="志望度別"
            empty={Object.keys(companyStats.byLevel).length === 0 ? "志望度が未設定です" : null}
          >
            {DESIRED_LEVELS.map((l) => {
              const n = companyStats.byLevel[l] ?? 0;
              if (!n) return null;
              return (
                <BreakdownRow key={l} count={n}>
                  <Badge className={getLevelColor(l as DesiredLevel)}>{l}</Badge>
                </BreakdownRow>
              );
            })}
          </BreakdownCard>

          <BreakdownCard
            title="結果別"
            empty={Object.keys(companyStats.byResult).length === 0 ? "結果が未設定です" : null}
          >
            {COMPANY_RESULTS.filter((r) => r).map((r) => {
              const n = companyStats.byResult[r] ?? 0;
              if (!n) return null;
              return (
                <BreakdownRow key={r} count={n}>
                  <Badge className={getResultColor(r)}>{r}</Badge>
                </BreakdownRow>
              );
            })}
          </BreakdownCard>
        </div>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="py-3 text-center">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold tabular-nums">{value}</p>
    </Card>
  );
}

function BreakdownCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string | null;
  children: React.ReactNode;
}) {
  return (
    <section>
      <SectionHeader title={title} href="/companies" />
      <Card>
        {empty ? <EmptyState compact title={empty} /> : <div className="space-y-2">{children}</div>}
      </Card>
    </section>
  );
}

function BreakdownRow({ count, children }: { count: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      {children}
      <span className="tabular-nums">{count}</span>
    </div>
  );
}
