import type { ReactNode } from "react";
import { DeviceTypeSchema } from "@/core/domain/Ticket";
import { RepairStory } from "@/components/public/repairs/RepairStory";
import { repairTexts } from "./RepairSections";

export default async function RepairsLayout({ children }: { children: ReactNode }) {
  const { t, fill } = await repairTexts();
  const r = t.repairs;
  return (
    <>
      <RepairStory
        index={{ title: fill(r.title), intro: fill(r.subtitle) }}
        machines={DeviceTypeSchema.options.map((device) => {
          const { name, title, intro, whatsapp, jobs } = r.devices[device];
          return { device, name, title: fill(title), intro: fill(intro), whatsapp, jobs };
        })}
      />
      <div>{children}</div>
    </>
  );
}
