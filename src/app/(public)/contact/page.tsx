import { buildMetadata } from "@/lib/seo";
import { ContactContent } from "./ContactContent";

export const metadata = buildMetadata({
  title: "Contact — Visit, Call, or WhatsApp Us",
  description:
    "Get in touch via WhatsApp, phone, email, or visit the shop in Dombivli East. Typical WhatsApp reply within 5 minutes during shop hours.",
  path: "/contact",
});

export default function ContactPage() {
  return <ContactContent />;
}
