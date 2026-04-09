import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ContinueReadingBadge from "../ContinueReadingBadge";

describe("ContinueReadingBadge", () => {
  it("renders nothing when progress is null", () => {
    const { container } = render(
      <ContinueReadingBadge bookSlug="my-book" progress={null} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders badge with chapter title and percent", () => {
    render(
      <ContinueReadingBadge
        bookSlug="my-book"
        progress={{
          chapterTitle: "Chương 3: Functions",
          chapterSlug: "chuong-3-functions",
          percent: 60,
          last_read_at: "2026-04-09T10:00:00Z",
        }}
      />,
    );
    expect(screen.getByText(/Tiếp tục đọc/)).toBeInTheDocument();
    expect(screen.getByText(/Functions/)).toBeInTheDocument();
    expect(screen.getByText(/60%/)).toBeInTheDocument();
  });

  it("links to the correct reading URL", () => {
    render(
      <ContinueReadingBadge
        bookSlug="my-book"
        progress={{
          chapterTitle: "Ch3",
          chapterSlug: "ch3",
          percent: 25,
          last_read_at: "2026-04-09T10:00:00Z",
        }}
      />,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/read/my-book/ch3");
  });

  it("shows 100% correctly", () => {
    render(
      <ContinueReadingBadge
        bookSlug="my-book"
        progress={{
          chapterTitle: "Last Chapter",
          chapterSlug: "last",
          percent: 100,
          last_read_at: "2026-04-09T10:00:00Z",
        }}
      />,
    );
    expect(screen.getByText(/100%/)).toBeInTheDocument();
  });
});
