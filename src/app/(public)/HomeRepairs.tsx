"use client";

/** The machines on the home page: closed, then opened, with all their repairs. */

import { useState } from "react";
import { MessageCircle, Wrench } from "lucide-react";
import type { DeviceType } from "@/core/domain/Ticket";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { InsideOut, type Opened, type StoryMachine } from "@/components/public/repairs/InsideOut";
import { whatsappUrl } from "@/lib/shop";

export function HomeRepairs({ machines }: { machines: StoryMachine[] }) {
  const { t } = useI18n();
  const shop = useShop();
  const [device, setDevice] = useState<DeviceType>(machines[0]!.device);
  const [opened, setOpened] = useState<Opened>(null);

  return (
    <InsideOut
      machines={machines}
      chosen={device}
      onDevice={(to) => {
        setDevice(to);
        setOpened((was) => (was === null ? null : "list"));
      }}
      opened={opened}
      onOpened={setOpened}
      lead={
        <>
          <h2 className="font-display text-[clamp(1.375rem,1.1rem+1vw,2rem)]">
            {t.story.homeTitle}
          </h2>
          <p className="mt-2.5 text-ink-soft [@media(max-height:760px)]:hidden">
            {t.story.homeBody}
          </p>
          <div className="mt-4 flex gap-2 narrow:[&_.btn]:flex-1 narrow:[&_.btn]:px-3">
            <button
              type="button"
              onClick={() => setOpened("list")}
              className="btn btn-main narrow:hidden"
            >
              <Wrench aria-hidden="true" />
              {t.story.start}
            </button>
            <a
              href={whatsappUrl(shop.phone_mobile, t.wa.repair)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-wa"
            >
              <MessageCircle aria-hidden="true" />
              {t.common.whatsapp}
            </a>
          </div>
        </>
      }
    />
  );
}
