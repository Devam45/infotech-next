/**
 * GET /api/admin/alerts/latest — who is waiting. Asked by the owner's own
 * device (public/admin-sw.js) when a push without any content wakes it.
 */

import { NextResponse } from "next/server";
import { container } from "@/infrastructure/container";
import { ownerGuardResponse } from "@/infrastructure/auth/owner-guard";
import { getI18n } from "@/i18n/server";
import { interpolate } from "@/i18n/format";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const denied = await ownerGuardResponse();
  if (denied) return denied;

  const [{ t }, [lead], [ticket]] = await Promise.all([
    getI18n(),
    container.leadRepository.search({ statuses: ["new"], limit: 1 }),
    container.ticketRepository.search({ statuses: ["new"], limit: 1 }),
  ]);
  const ib = t.admin.inbox;
  const isTicket = ticket && (!lead || ticket.created_at > lead.created_at);
  const newest = isTicket ? ticket : lead;
  const alert = newest
    ? {
        title: interpolate(ib.alerts.waiting, { name: newest.customer_name }),
        body: isTicket
          ? `${ib.devices[ticket.device_type]}: ${ticket.problem_description}`
          : (lead?.intent ?? ""),
        url: `/admin/inbox?tab=${isTicket ? "tickets" : "leads"}&reply=${newest.id}#item-${newest.id}`,
      }
    : { title: ib.alerts.works, body: ib.alerts.nobody, url: "/admin/inbox" };
  return NextResponse.json(alert, { headers: { "Cache-Control": "no-store" } });
}
