import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { I18nProvider } from "@/i18n/client";
import { getDictionary } from "@/i18n/dictionaries";
import { ProductPicture } from "./ProductPicture";

const show = (photo: string | null, sample: string | null) =>
  render(
    <I18nProvider locale="en" dictionary={getDictionary("en")}>
      <ProductPicture
        photo={photo}
        sample={sample}
        title="Dell Inspiron"
        brand="Dell"
        sizes="1px"
      />
    </I18nProvider>,
  );

it("shows the real photo without a label, even when there is a sample", () => {
  show("/photos/shop-board.jpg", "/samples/laptops.webp");
  expect(screen.getByRole("img", { name: "Dell Inspiron" })).toHaveAttribute(
    "src",
    expect.stringContaining("shop-board"),
  );
  expect(screen.queryByText("Sample picture")).not.toBeInTheDocument();
});

it("says so when the picture is a sample", () => {
  show(null, "/samples/laptops.webp");
  expect(screen.getByRole("img", { name: "Dell Inspiron" })).toHaveAttribute(
    "src",
    expect.stringContaining("laptops"),
  );
  expect(screen.getByText("Sample picture")).toBeInTheDocument();
});

it("falls back to the brand when there is no picture at all", () => {
  show(null, null);
  expect(screen.getByText("Dell")).toBeInTheDocument();
  expect(screen.getByText("Photo on request")).toBeInTheDocument();
});
