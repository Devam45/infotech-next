import { buildMetadata } from "@/lib/seo";
import { AboutContent } from "./AboutContent";

export const metadata = buildMetadata({
  title: "About — A Family-Run Computer Shop in Dombivli",
  description:
    "Infotech Systems and Solutions has served Dombivli families and small businesses for over 15 years. Honest pricing, on-site repairs, and a shop that picks up the phone.",
  path: "/about",
});

export default function AboutPage() {
  return <AboutContent />;
}
