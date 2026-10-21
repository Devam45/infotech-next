/**
 * Three isometric devices floating beside a page title on wide screens —
 * the inner pages' share of the home page's 3D stage. Decorative only.
 */

import {
  IsoCctv,
  IsoChip,
  IsoDesktop,
  IsoLaptop,
  IsoPrinter,
  IsoRouter,
} from "./IsoDevices";

const DEVICES = {
  laptop: IsoLaptop,
  desktop: IsoDesktop,
  printer: IsoPrinter,
  cctv: IsoCctv,
  router: IsoRouter,
  chip: IsoChip,
};
type DeviceKey = keyof typeof DEVICES;

/** Where each of the three sits in the 22rem stage, and its float timing. */
const SLOTS = [
  { className: "left-6 top-6 w-48", t: "8s", d: "0ms", r: "-2deg" },
  { className: "right-0 top-36 w-32", t: "9s", d: "900ms", r: "3deg" },
  { className: "bottom-0 left-0 w-28", t: "10s", d: "400ms", r: "-3deg" },
];

export function PageArt({ devices }: { devices: [DeviceKey, DeviceKey, DeviceKey] }) {
  return (
    <div aria-hidden="true" className="relative hidden h-80 w-[22rem] shrink-0 lg:block">
      <div className="bg-gradient-brand absolute inset-10 -z-10 rounded-full opacity-20 blur-3xl" />
      {devices.map((key, i) => {
        const Device = DEVICES[key];
        const slot = SLOTS[i]!;
        return (
          <Device
            key={key}
            title=""
            className={`float absolute ${slot.className}`}
            style={{ ["--t" as string]: slot.t, ["--d" as string]: slot.d, ["--r" as string]: slot.r }}
          />
        );
      })}
    </div>
  );
}
