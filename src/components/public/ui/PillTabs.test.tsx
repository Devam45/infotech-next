import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PillTabs } from "./PillTabs";

const items = [
  { key: "a", label: "Laptops" },
  { key: "b", label: "Printers" },
];

describe("PillTabs", () => {
  it("marks the chosen tab and reports a click on another one", () => {
    const onChange = vi.fn();
    render(<PillTabs label="Stops" items={items} value="a" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Laptops" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Printers" }));
    expect(onChange).toHaveBeenCalledWith("b");
  });

  it("uses real links when the tabs are pages", () => {
    render(
      <PillTabs
        label="Machines"
        items={items.map((i) => ({ ...i, href: `/repairs/${i.key}` }))}
        value="b"
      />,
    );
    const link = screen.getByRole("link", { name: "Printers" });
    expect(link).toHaveAttribute("href", "/repairs/b");
    expect(link).toHaveAttribute("aria-current", "page");
    // the painted copy on top is decoration, not a second set of links
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});
