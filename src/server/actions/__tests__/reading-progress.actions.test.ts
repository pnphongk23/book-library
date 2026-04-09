import { describe, it, expect, vi, beforeEach } from "vitest";

const mockMaybeSingle = vi.fn();
const chainMock = () => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  maybeSingle: mockMaybeSingle,
});

const mockFrom = vi.fn(() => chainMock());
const mockGetUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServer: vi.fn(() =>
    Promise.resolve({
      from: mockFrom,
      auth: { getUser: mockGetUser },
    }),
  ),
}));

import { getBookReadingProgress } from "../reading-progress.actions";

describe("getBookReadingProgress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
    });
  });

  it("returns null when user not logged in", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const result = await getBookReadingProgress("book-1");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBeNull();
    }
  });

  it("returns null when no progress exists", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await getBookReadingProgress("book-1");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBeNull();
    }
  });

  it("returns progress with chapter info", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        percent: 45,
        last_read_at: "2026-04-09T10:00:00Z",
        chapters: { title: "Chapter 3", slug: "chapter-3" },
      },
      error: null,
    });

    const result = await getBookReadingProgress("book-1");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        chapterTitle: "Chapter 3",
        chapterSlug: "chapter-3",
        percent: 45,
        last_read_at: "2026-04-09T10:00:00Z",
      });
    }
  });

  it("returns error on supabase failure", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: null,
      error: { message: "DB error" },
    });

    const result = await getBookReadingProgress("book-1");

    expect(result.success).toBe(false);
  });
});
