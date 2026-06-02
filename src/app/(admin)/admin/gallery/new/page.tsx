import { GalleryItemForm } from "../GalleryItemForm";

export default function NewGalleryItemPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">New gallery item</h1>
        <p className="text-sm text-gray-500">
          Upload a before/after pair from a recent repair. Both images required.
        </p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <GalleryItemForm />
      </div>
    </div>
  );
}
