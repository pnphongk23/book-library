import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ChapterNavigation from "../ChapterNavigation";

const baseProps = {
  bookSlug: "my-book",
  prev: null,
  next: null,
};

describe("ChapterNavigation", () => {
  it("shows completion message when no next chapter", () => {
    render(<ChapterNavigation {...baseProps} />);
    expect(screen.getByText("Bạn đã đọc hết sách này!")).toBeInTheDocument();
  });

  it("shows next chapter button with title", () => {
    render(
      <ChapterNavigation
        {...baseProps}
        next={{ title: "Chương 2: Variables", slug: "chuong-2-variables", is_premium: false, is_free_preview: false }}
      />,
    );
    const link = screen.getByRole("link", { name: /Chương tiếp theo/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/read/my-book/chuong-2-variables");
    expect(screen.getByText(/Variables/)).toBeInTheDocument();
  });

  it("shows lock icon for premium next chapter", () => {
    render(
      <ChapterNavigation
        {...baseProps}
        next={{ title: "Chương Premium", slug: "chuong-premium", is_premium: true, is_free_preview: false }}
      />,
    );
    expect(screen.getByText(/Premium — cần mua để đọc/)).toBeInTheDocument();
  });

  it("does not show lock icon for free preview premium chapter", () => {
    render(
      <ChapterNavigation
        {...baseProps}
        next={{ title: "Preview Chapter", slug: "preview", is_premium: true, is_free_preview: true }}
      />,
    );
    expect(screen.queryByText(/Premium — cần mua để đọc/)).not.toBeInTheDocument();
  });

  it("shows prev chapter button", () => {
    render(
      <ChapterNavigation
        {...baseProps}
        prev={{ title: "Chương 1: Intro", slug: "chuong-1-intro", is_premium: false, is_free_preview: false }}
      />,
    );
    const link = screen.getByRole("link", { name: /Chương trước/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/read/my-book/chuong-1-intro");
  });

  it("does not show prev button when prev is null", () => {
    render(
      <ChapterNavigation
        {...baseProps}
        next={{ title: "Ch2", slug: "ch2", is_premium: false, is_free_preview: false }}
      />,
    );
    expect(screen.queryByRole("link", { name: /Chương trước/i })).not.toBeInTheDocument();
  });
});
