import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PhotoPlate, PAINTS, paintFor } from "./PhotoPlate";

describe("PhotoPlate", () => {
  it("gives a brand the same colour every time", () => {
    expect(paintFor("Lenovo")).toBe(paintFor("Lenovo"));
    expect(PAINTS).toContain(paintFor("HP Dell Lenovo"));
  });

  it("shows the brand and says the photo is on request", () => {
    render(<PhotoPlate brand="Dell" label="Photo on request" />);
    expect(screen.getByText("Dell")).toBeInTheDocument();
    expect(screen.getByText("Photo on request")).toBeInTheDocument();
  });
});
