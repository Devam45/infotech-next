/**
 * An inner page's place on the demo table: one awake laptop standing on
 * the counter beside the page title, its screen showing a real fact for
 * that page in the page's colour. The column is padded on its left so
 * the counter, wider than the laptop, never runs under the page copy.
 * Wide screens only; decorative (the
 * title and copy beside it carry the page's real content).
 */

import { DemoLaptop, type Hue } from "./DemoLaptop";
import { OnCounter } from "./Fixtures";

type Props = { hue: Hue; title: string; description?: string };

export function PageLaptop({ hue, title, description }: Props) {
  return (
    <div aria-hidden="true" className="hidden w-[24rem] shrink-0 pb-32 pl-16 lg:block">
      <OnCounter className="[perspective:1600px]">
        <DemoLaptop hue={hue} awake title={title} description={description} />
      </OnCounter>
    </div>
  );
}
