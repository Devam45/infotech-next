import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { Markdown, parseBlocks } from "./Markdown";

describe("parseBlocks", () => {
  it("groups paragraphs, bullets and numbered lists", () => {
    expect(parseBlocks("Intro line\nsecond\n\n- a\n- b\n\n1. one\n2. two")).toEqual([
      { kind: "p", lines: ["Intro line", "second"] },
      { kind: "ul", items: ["a", "b"] },
      { kind: "ol", items: ["one", "two"] },
    ]);
  });
});

describe("Markdown", () => {
  it("renders bold, italic and code", () => {
    const { container } = render(<Markdown text="**16 GB** RAM, *light* and `SSD`" />);
    expect(container.querySelector("strong")?.textContent).toBe("16 GB");
    expect(container.querySelector("em")?.textContent).toBe("light");
    expect(container.querySelector("code")?.textContent).toBe("SSD");
  });

  it("renders safe links and neutralizes unsafe ones", () => {
    const { container } = render(
      <Markdown text="[call](tel:+919000000001) or [bad](javascript:alert(1))" />,
    );
    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("tel:+919000000001");
    expect(container.textContent).toContain("bad");
  });

  it("keeps links to unknown hosts as plain text", () => {
    const { container } = render(
      <Markdown text="[pay here](https://evil.example/pay) or [WhatsApp](https://wa.me/919000000001)" />,
    );
    const links = container.querySelectorAll("a");
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("href")).toBe("https://wa.me/919000000001");
    expect(container.textContent).toContain("pay here");
  });

  it("never injects raw HTML", () => {
    const { container } = render(<Markdown text={'<img src=x onerror="alert(1)">'} />);
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img");
  });

  it("renders Devanagari text untouched", () => {
    const { container } = render(<Markdown text="**नमस्ते** — लैपटॉप" />);
    expect(container.querySelector("strong")?.textContent).toBe("नमस्ते");
  });
});
