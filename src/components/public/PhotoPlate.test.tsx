import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PhotoPlate, hueFor } from "./PhotoPlate";

describe("PhotoPlate", () => {
  it("gives a brand the same wallpaper every time", () => {
    expect(hueFor("Lenovo")).toBe(hueFor("Lenovo"));
    expect(["coral", "violet", "mint", "sunset"]).toContain(hueFor("HP Dell Lenovo"));
  });

  it("shows the brand and says the photo is on request", () => {
    render(<PhotoPlate brand="Dell" label="Photo on request" />);
    expect(screen.getByText("Dell")).toBeInTheDocument();
    expect(screen.getByText("Photo on request")).toBeInTheDocument();
  });
});
