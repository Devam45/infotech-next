import type { ReactNode } from "react";
import { RepairStory } from "@/components/public/repairs/RepairStory";
import { repairTexts, storyMachines } from "./RepairSections";

export default async function RepairsLayout({ children }: { children: ReactNode }) {
  const [{ t, fill }, machines] = await Promise.all([repairTexts(), storyMachines()]);
  const { title, subtitle } = t.repairs;
  return (
    <>
      <RepairStory
        index={{ title: fill(title), intro: fill(subtitle), whatsapp: t.wa.repair }}
        machines={machines}
      />
      <div>{children}</div>
    </>
  );
}
