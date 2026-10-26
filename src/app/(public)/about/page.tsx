import { pageMetadata } from "@/infrastructure/seo";
import { getI18n } from "@/i18n/server";
import { AboutContent } from "./AboutContent";

export async function generateMetadata() {
  const { t } = await getI18n();
  return pageMetadata({
    title: t.meta.about.title,
    description: t.meta.about.description,
    path: "/about",
  });
}

export default function AboutPage() {
  return <AboutContent />;
}
