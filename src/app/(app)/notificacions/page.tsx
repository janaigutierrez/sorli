import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { LoadMoreLink } from "@/components/ui/load-more-link";
import { markAllNotificationsRead } from "@/features/notifications/actions";
import { NotificationRow } from "@/features/notifications/components/notification-row";
import { getNotificationsPage, NOTIFICATIONS_PAGE } from "@/features/notifications/queries";
import { requireMember } from "@/lib/auth";
import { formatPostDate } from "@/lib/dates";

export const metadata: Metadata = { title: "Notificacions" };

/** Cada notificació es marca com a llegida quan la cliques (no en obrir la pàgina). */
export default async function NotificationsPage({ searchParams }: PageProps<"/notificacions">) {
  await requireMember();
  const { mostra } = await searchParams;
  const { notifications, hasMore, shown } = await getNotificationsPage(Number(mostra) || NOTIFICATIONS_PAGE);
  const hasUnread = notifications.some((n) => !n.read_at);

  return (
    <PageShell>
      <div className="space-y-3">
        <Card>
          <CardHeader
            title="Notificacions"
            action={
              hasUnread ? (
                <form action={markAllNotificationsRead}>
                  <Button type="submit" variant="enllac" size="sm">
                    Marca-les totes com a llegides
                  </Button>
                </form>
              ) : null
            }
          />
          {notifications.length === 0 ? (
            <CardBody className="text-center text-tinta-suau">No tens cap notificació.</CardBody>
          ) : (
            <ul className="divide-y divide-linia-suau">
              {notifications.map((n) => (
                <NotificationRow key={n.id} n={n} dateLabel={formatPostDate(n.created_at)} />
              ))}
            </ul>
          )}
        </Card>
        {hasMore ? (
          <LoadMoreLink href={`/notificacions?mostra=${shown + NOTIFICATIONS_PAGE}`}>
            Carrega notificacions anteriors
          </LoadMoreLink>
        ) : null}
      </div>
    </PageShell>
  );
}
