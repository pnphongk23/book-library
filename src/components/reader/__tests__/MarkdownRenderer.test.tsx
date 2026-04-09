import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MarkdownRenderer } from "../MarkdownRenderer";

describe("MarkdownRenderer", () => {
  it("renders headings correctly", () => {
    render(<MarkdownRenderer content="# Hello World" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Hello World");
  });

  it("renders paragraphs", () => {
    render(<MarkdownRenderer content="This is a paragraph." />);
    expect(screen.getByText("This is a paragraph.")).toBeInTheDocument();
  });

  it("renders code blocks with syntax highlighting", () => {
    const { container } = render(
      <MarkdownRenderer content={'```js\nconsole.log("hi");\n```'} />,
    );
    const codeBlock = container.querySelector("pre code.language-js");
    expect(codeBlock).not.toBeNull();
    expect(codeBlock?.textContent).toContain("console");
    expect(codeBlock?.textContent).toContain("log");
  });

  it("strips script tags (XSS prevention)", () => {
    const { container } = render(
      <MarkdownRenderer content={'<script>alert("xss")</script>'} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("alert");
  });

  it("strips onclick handlers from HTML in markdown (XSS prevention)", () => {
    // react-markdown without rehype-raw does not parse raw HTML,
    // so onclick handlers in raw HTML are never rendered as attributes.
    // This test verifies the attribute never appears in the DOM.
    const { container } = render(
      <MarkdownRenderer content={'<div onclick="alert(1)">click me</div>'} />,
    );
    expect(container.innerHTML).not.toContain("onclick");
  });

  it("does not render onerror on images (XSS prevention)", () => {
    // Raw HTML <img onerror=...> is not parsed by react-markdown without rehype-raw.
    // rehype-sanitize provides defense-in-depth. Verify onerror never reaches the DOM.
    const { container } = render(
      <MarkdownRenderer content={'<img src="x" onerror="alert(1)">'} />,
    );
    expect(container.innerHTML).not.toContain("onerror");
    expect(container.innerHTML).not.toContain("alert");
  });

  it("allows safe img tags with src and alt", () => {
    const { container } = render(
      <MarkdownRenderer content={'![alt text](https://example.com/img.png)'} />,
    );
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toBe("https://example.com/img.png");
    expect(img?.getAttribute("alt")).toBe("alt text");
  });

  it("allows links with href", () => {
    render(<MarkdownRenderer content="[link](https://example.com)" />);
    const link = screen.getByRole("link", { name: "link" });
    expect(link).toHaveAttribute("href", "https://example.com");
  });

  it("does not render style tags (XSS prevention)", () => {
    // react-markdown without rehype-raw doesn't parse raw <style> tags.
    // rehype-sanitize provides defense-in-depth.
    const { container } = render(
      <MarkdownRenderer content={'<style>body { display: none }</style>\n\nSome text'} />,
    );
    expect(container.querySelector("style")).toBeNull();
    expect(container.innerHTML).not.toContain("display: none");
  });

  it("strips iframe tags", () => {
    const { container } = render(
      <MarkdownRenderer content={'<iframe src="https://evil.com"></iframe>\n\nContent'} />,
    );
    expect(container.querySelector("iframe")).toBeNull();
  });
});
