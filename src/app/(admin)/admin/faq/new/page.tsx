import { FaqForm } from "../FaqForm";

export default function NewFaqPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">New FAQ entry</h1>
        <p className="text-sm text-gray-500">
          Add a question and answer for the public FAQ page. Goes live as soon as you save (if
          published).
        </p>
      </div>
      <div className="rounded-md border bg-white p-4 md:p-6">
        <FaqForm />
      </div>
    </div>
  );
}
