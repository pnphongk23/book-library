import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Supabase — chain mock for the query builder
const mockMaybeSingle = vi.fn();

const chainMock = () => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  lt: vi.fn().mockReturnThis(),
  gt: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  maybeSingle: mockMaybeSingle,
});

const mockFrom = vi.fn(() => chainMock());

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServer: vi.fn(() =>
    Promise.resolve({ from: mockFrom }),
  ),
}));

// Import AFTER mock setup
import { getAdjacentChapters } from "../chapters.actions";

describe("getAdjacentChapters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
  });

  it("returns null for both when no adjacent chapters exist", async () => {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await getAdjacentChapters("book-1", 1);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.prev).toBeNull();
      expect(result.data.next).toBeNull();
    }
  });

  it("returns next chapter data", async () => {
    mockMaybeSingle
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({
        data: {
          title: "Chapter 2",
          slug: "chapter-2",
          is_premium: false,
          is_free_preview: true,
        },
        error: null,
      });

    const result = await getAdjacentChapters("book-1", 1);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.prev).toBeNull();
      expect(result.data.next).toEqual({
        title: "Chapter 2",
        slug: "chapter-2",
        is_premium: false,
        is_free_preview: true,
      });
    }
  });

  it("returns prev chapter data", async () => {
    mockMaybeSingle
      .mockResolvedValueOnce({
        data: {
          title: "Chapter 1",
          slug: "chapter-1",
          is_premium: false,
          is_free_preview: false,
        },
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: null });

    const result = await getAdjacentChapters("book-1", 2);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.prev).toEqual({
        title: "Chapter 1",
        slug: "chapter-1",
        is_premium: false,
        is_free_preview: false,
      });
      expect(result.data.next).toBeNull();
    }
  });

  it("returns error on supabase failure", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: null,
      error: { message: "DB error" },
    });

    const result = await getAdjacentChapters("book-1", 1);

    expect(result.success).toBe(false);
  });
});
