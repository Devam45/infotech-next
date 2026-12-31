"use client";

/**
 * The top of every repair page. It lives in the repairs layout, so changing
 * the machine keeps the picture and only swaps what stands in it. The opened
 * repair is in the address, so a link to it can be shared.
 */

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone, Wrench } from "lucide-react";
import { splitLocalePath } from "@/i18n/config";
import { useI18n } from "@/i18n/client";
import { useShop } from "@/components/providers/ShopProvider";
import { telUrl, whatsappUrl } from "@/lib/shop";
import { InsideOut, type Opened, type StoryMachine } from "./InsideOut";

const hash = (opened: Opened) => (typeof opened === "number" ? `#job-${opened}` : "");

export function RepairStory({
  index,
  machines,
}: {
  index: { title: string; intro: string; whatsapp: string };
  machines: StoryMachine[];
}) {
  const { t } = useI18n();
  const shop = useShop();
  const last = splitLocalePath(usePathname()).path.split("/")[2];
  const machine = machines.find((m) => m.device === last);
  const [opened, setOpened] = useState<Opened>(null);

  // A link that names a repair opens it. Changing the machine keeps the cover
  // as it was, but the old machine's repair is not one of the new one's.
  useEffect(() => {
    const read = () => {
      const named = /^#job-(\d+)$/.exec(window.location.hash);
      const job = named ? Number(named[1]) : -1;
      setOpened((was) => (machine?.jobs[job] ? job : was === null ? null : "list"));
    };
    read();
    // The chat opens a repair on the page that is already there.
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [machine]);

  // Every machine starts at the picture. The router itself brings the part under
  // it into view; the browser's Back button is left where it puts the page.
  const picture = useRef<HTMLDivElement>(null);
  const before = useRef(last);
  useEffect(() => {
    const below = picture.current?.nextElementSibling?.getBoundingClientRect().top ?? -1;
    const skipped = below >= 0 && below < window.innerHeight / 4;
    if (skipped || before.current !== last) window.scrollTo({ top: 0, behavior: "instant" });
    before.current = last;
  }, [last]);

  function open(next: Opened) {
    setOpened(next);
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search + hash(next));
  }

  const { title, intro, whatsapp } = machine ?? index;
  return (
    <div ref={picture}>
      <InsideOut
        machines={machines}
        chosen={machine?.device ?? null}
        opened={opened}
        onOpened={open}
        lead={
          <>
            <h1 className="font-display text-[clamp(1.375rem,1.1rem+1vw,2rem)]">{title}</h1>
            <p className="mt-2.5 text-ink-soft narrow:line-clamp-2 [@media(max-height:760px)]:hidden">
              {intro}
            </p>
            <div className="mt-4 flex gap-2 narrow:[&_.btn]:flex-1 narrow:[&_.btn]:px-3">
              <button
                type="button"
                onClick={() => open("list")}
                className="btn btn-main narrow:hidden"
              >
                <Wrench aria-hidden="true" />
                {t.story.start}
              </button>
              <a
                href={whatsappUrl(shop.phone_mobile, whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-wa"
              >
                <MessageCircle aria-hidden="true" />
                {t.common.whatsapp}
              </a>
              <a href={telUrl(shop.phone_mobile)} className="btn btn-wa wide:hidden">
                <Phone aria-hidden="true" />
                {t.fab.call}
              </a>
            </div>
          </>
        }
      />
    </div>
  );
}
