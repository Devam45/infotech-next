import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ProductForm } from "./ProductForm";
import { saveProductAction } from "./actions";

vi.mock("./actions", () => ({
  saveProductAction: vi.fn(async () => ({ error: null, warning: null })),
}));
vi.mock("browser-image-compression", () => ({ default: async (f: File) => f }));

const t = getDictionary("en");
const f = t.admin.photoFill;
const CATEGORY = "11111111-1111-4111-8111-111111111111";
const draft = {
  name: "HP 15s Laptop",
  brand: "HP",
  model: "15s",
  category_id: CATEGORY,
  specs: [
    { key: "RAM", value: "8 GB" },
    { key: "Storage", value: "512 GB SSD" },
  ],
  description: "An HP laptop.",
};

const setup = () =>
  render(
    <I18nProvider locale="en" dictionary={t}>
      <ProductForm categories={[{ id: CATEGORY, label: "Laptops" }]} />
    </I18nProvider>,
  );
const photo = (name: string) => new File([name], name, { type: "image/jpeg" });
const addPhotos = async (...names: string[]) => {
  fireEvent.change(document.querySelector('input[type="file"]')!, {
    target: { files: names.map(photo) },
  });
  await screen.findByRole("button", { name: f.fill });
};
const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

beforeEach(() => {
  vi.clearAllMocks();
  URL.createObjectURL = vi.fn(() => `blob:${Math.random()}`);
  URL.revokeObjectURL = vi.fn();
  // jsdom has no layout observers; the category picker needs one.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe("ProductForm — fill in from photos", () => {
  it("fills empty fields, keeps what the owner typed, and leaves price and stock alone", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(draft)),
    );
    setup();
    fireEvent.change(field("Name"), { target: { value: "My own name" } });
    fireEvent.click(screen.getByRole("button", { name: t.admin.productForm.addSpec }));
    fireEvent.change(screen.getByPlaceholderText(t.admin.productForm.specKey), {
      target: { value: "ram" },
    });
    fireEvent.change(screen.getByPlaceholderText(t.admin.productForm.specValue), {
      target: { value: "16 GB" },
    });
    await addPhotos("front.jpg");
    fireEvent.click(screen.getByRole("button", { name: f.fill }));

    expect(await screen.findByText(f.done)).toBeInTheDocument();
    expect(field("Name").value).toBe("My own name");
    expect(field("Brand").value).toBe("HP");
    const values = screen
      .getAllByPlaceholderText(t.admin.productForm.specValue)
      .map((el) => (el as HTMLInputElement).value);
    expect(values).toEqual(["16 GB", "512 GB SSD"]);
    expect(field(t.admin.productForm.priceMin).value).toBe("");
    expect(field(t.admin.productForm.quantity).value).toBe("0");
  });

  it("publishes only the first photo unless the owner ticks the other", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json(draft)),
    );
    setup();
    await addPhotos("front.jpg", "label.jpg", "third.jpg");
    const [first, second, ...rest] = screen.getAllByRole("checkbox", { name: f.onSite });
    expect([first, second].map((c) => (c as HTMLInputElement).checked)).toEqual([true, false]);
    expect(rest).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: f.fill }));
    await screen.findByText(f.done);
    fireEvent.click(screen.getByRole("button", { name: t.admin.productForm.submit }));
    await waitFor(() => expect(saveProductAction).toHaveBeenCalled());
    const sent = vi.mocked(saveProductAction).mock.calls[0]![1].getAll("photo") as File[];
    expect(sent.map((p) => p.name)).toEqual(["front.jpg"]);
  });

  it("says what went wrong and leaves the form alone when the AI can't read the photo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ code: "unavailable" }, { status: 503 })),
    );
    setup();
    await addPhotos("front.jpg");
    fireEvent.click(screen.getByRole("button", { name: f.fill }));
    expect(await screen.findByRole("alert")).toHaveTextContent(f.unavailable);
    expect(field("Name").value).toBe("");
  });
});
