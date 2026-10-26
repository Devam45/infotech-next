import { getI18n } from "@/i18n/server";
import { GalleryItemForm } from "../GalleryItemForm";

export default async function NewGalleryItemPage() {
  const { t } = await getI18n();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.admin.gallery.newTitle}</h1>
        <p className="text-sm text-muted-foreground">{t.admin.gallery.newSubtitle}</p>
      </div>
      <div className="rounded-2xl border border-line/70 bg-card p-4 shadow-soft md:p-6">
        <GalleryItemForm />
      </div>
    </div>
  );
}
