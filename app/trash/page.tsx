import { getTrashedItems } from "@/lib/actions/trash";
import { PageHeader } from "@/components/layout/PageHeader";
import { TrashList } from "@/components/trash/TrashList";
import { Alert } from "@/components/ui/Alert";

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  let items: Awaited<ReturnType<typeof getTrashedItems>> = [];
  let error: string | null = null;

  try {
    items = await getTrashedItems();
  } catch (e) {
    error = e instanceof Error ? e.message : "取得に失敗しました";
  }

  return (
    <>
      <PageHeader
        title="ゴミ箱"
        description="削除した予定・タスクを戻せます（完全削除は元に戻せません）"
      />
      {error ? (
        <Alert>{error}</Alert>
      ) : (
        <TrashList items={items} />
      )}
    </>
  );
}
