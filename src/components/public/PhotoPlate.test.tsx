import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PhotoPlate } from "./PhotoPlate";

it("shows the brand and says the photo is on request", () => {
  render(<PhotoPlate brand="Dell" label="Photo on request" />);
  expect(screen.getByText("Dell")).toBeInTheDocument();
  expect(screen.getByText("Photo on request")).toBeInTheDocument();
});
