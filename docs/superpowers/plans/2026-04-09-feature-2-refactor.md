# Feature 2 — Đọc sách Online (Refactor & Complete) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete all 6 gaps in Feature 2 (Đọc sách Online) — XSS sanitize, PDF viewer upgrade, chapter navigation, book detail enhancements, continue-reading badge, and test infrastructure.

**Architecture:** Next.js 16 App Router with Server Components + Server Actions. All data fetching through `src/server/actions/`. UI components in `src/components/`. Supabase as backend. TDD with Vitest for unit/component tests.

**Tech Stack:** Next.js 16, React 19, Supabase, Tailwind CSS 4, react-markdown, rehype-sanitize, react-pdf, vitest, @testing-library/react, lucide-react

**Constraints:** Max 2 concurrent sub-agents. Tasks are ordered for dependency — later tasks depend on earlier ones where noted.

---

## File Map

| Action | File | Responsibility |
|--------|------|----------------|
| Create | `vitest.config.ts` | Vitest configuration with path aliases |
| Create | `src/test/setup.ts` | Test setup (DOM mocking) |
| Edit | `package.json` | Add dev deps: vitest, @testing-library/react, @testing-library/jest-dom, jsdom, rehype-sanitize, react-pdf |
| Edit | `tsconfig.json` | Add vitest types |
| Edit | `src/components/reader/MarkdownRenderer.tsx` | Add rehype-sanitize to pipeline |
| Create | `src/components/reader/__tests__/MarkdownRenderer.test.tsx` | XSS sanitize tests |
| Rewrite | `src/components/reader/PdfReader.tsx` | Full react-pdf viewer with zoom, nav, error/loading states |
| Create | `src/components/reader/__tests__/PdfReader.test.tsx` | PDF viewer state tests |
| Edit | `src/server/actions/chapters.actions.ts` | Add getAdjacentChapters action |
| Create | `src/server/actions/__tests__/chapters.actions.test.ts` | Test getAdjacentChapters |
| Create | `src/components/reader/ChapterNavigation.tsx` | Prev/Next chapter buttons |
| Create | `src/components/reader/__tests__/ChapterNavigation.test.tsx` | Chapter navigation rendering tests |
| Edit | `src/server/actions/reading-progress.actions.ts` | Add getBookReadingProgress action |
| Create | `src/server/actions/__tests__/reading-progress.actions.test.ts` | Test getBookReadingProgress |
| Create | `src/components/books/ContinueReadingBadge.tsx` | "Tiếp tục đọc" badge component |
| Create | `src/components/books/__tests__/ContinueReadingBadge.test.tsx` | Badge rendering tests |
| Edit | `src/app/(main)/books/[slug]/page.tsx` | Author bio, chapter icons, continue reading badge |
| Edit | `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx` | Fetch adjacent chapters, pass to runtime |
| Edit | `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx` | Render ChapterNavigation |
| Edit | `next.config.ts` | Add webpack config for react-pdf worker |

---

## Task 0: Test Infrastructure Setup

**Files:**
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Modify: `package.json`
- Modify: `tsconfig.json`

- [ ] **Step 1: Install test dependencies**

```bash
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @vitejs/plugin-react
```

- [ ] **Step 2: Create vitest.config.ts**

```typescript
/// <reference types="vitest/config" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    css: false,
    include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

- [ ] **Step 3: Create test setup file**

Create `src/test/setup.ts`:

```typescript
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 4: Add test script to package.json**

Add to `scripts` in `package.json`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Verify test infrastructure works**

Create a minimal smoke test at `src/test/__tests__/smoke.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

describe("test infrastructure", () => {
  it("works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm test`
Expected: 1 test PASS

- [ ] **Step 6: Commit**

```bash
git add vitest.config.ts src/test/ package.json package-lock.json tsconfig.json
git commit -m "chore: add vitest test infrastructure"
```

---

## Task 1: Markdown XSS Sanitize (FR-205)

**Files:**
- Modify: `src/components/reader/MarkdownRenderer.tsx`
- Create: `src/components/reader/__tests__/MarkdownRenderer.test.tsx`

**Depends on:** Task 0 (test infra)

- [ ] **Step 1: Install rehype-sanitize**

```bash
npm install rehype-sanitize
```

- [ ] **Step 2: Write failing tests**

Create `src/components/reader/__tests__/MarkdownRenderer.test.tsx`:

```tsx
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

  it("renders code blocks", () => {
    render(<MarkdownRenderer content={'```js\nconsole.log("hi");\n```'} />);
    expect(screen.getByText(/console\.log/)).toBeInTheDocument();
  });

  it("strips script tags (XSS prevention)", () => {
    const { container } = render(
      <MarkdownRenderer content={'<script>alert("xss")</script>'} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.innerHTML).not.toContain("alert");
  });

  it("strips onclick handlers (XSS prevention)", () => {
    const { container } = render(
      <MarkdownRenderer content={'<div onclick="alert(1)">click me</div>'} />,
    );
    const div = container.querySelector("div");
    expect(div?.getAttribute("onclick")).toBeNull();
  });

  it("strips onerror on images (XSS prevention)", () => {
    const { container } = render(
      <MarkdownRenderer content={'<img src="x" onerror="alert(1)">'} />,
    );
    const img = container.querySelector("img");
    expect(img?.getAttribute("onerror")).toBeNull();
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

  it("strips style tags", () => {
    const { container } = render(
      <MarkdownRenderer content={'<style>body { display: none }</style>Some text'} />,
    );
    expect(container.querySelector("style")).toBeNull();
    expect(screen.getByText("Some text")).toBeInTheDocument();
  });

  it("strips iframe tags", () => {
    const { container } = render(
      <MarkdownRenderer content={'<iframe src="https://evil.com"></iframe>Content'} />,
    );
    expect(container.querySelector("iframe")).toBeNull();
  });
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test -- src/components/reader/__tests__/MarkdownRenderer.test.tsx`
Expected: XSS-related tests FAIL (script tags, onclick handlers, etc. will be present in output since there's no sanitization yet). Basic rendering tests may PASS.

- [ ] **Step 4: Implement sanitize — edit MarkdownRenderer.tsx**

Replace `src/components/reader/MarkdownRenderer.tsx` entirely:

```tsx
"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import "highlight.js/styles/github-dark.css";

type MarkdownRendererProps = {
  content: string;
};

const sanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), "className"],
    span: [...(defaultSchema.attributes?.span ?? []), "className"],
    pre: [...(defaultSchema.attributes?.pre ?? []), "className"],
  },
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "sup",
    "sub",
  ],
};

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <article className="prose prose-invert max-w-none prose-pre:rounded-xl prose-pre:border prose-pre:border-white/10 prose-headings:text-gray-100 prose-p:text-gray-300 prose-a:text-cyan-300">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight, [rehypeSanitize, sanitizeSchema]]}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}

export default MarkdownRenderer;
```

**Key changes:**
- Added `rehype-sanitize` with custom schema that preserves highlight.js `className` attributes
- Plugin order: `rehypeHighlight` runs first (adds classes), then `rehypeSanitize` strips dangerous tags but preserves allowed classes
- `script`, `style`, `iframe` tags and event handlers are stripped by default schema

- [ ] **Step 5: Run tests to verify they pass**

Run: `npm test -- src/components/reader/__tests__/MarkdownRenderer.test.tsx`
Expected: ALL tests PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/reader/MarkdownRenderer.tsx src/components/reader/__tests__/MarkdownRenderer.test.tsx package.json package-lock.json
git commit -m "feat(fr205): add XSS sanitization to MarkdownRenderer"
```

---

## Task 2: PDF Viewer Upgrade (FR-206)

**Files:**
- Rewrite: `src/components/reader/PdfReader.tsx`
- Create: `src/components/reader/__tests__/PdfReader.test.tsx`
- Modify: `next.config.ts`

**Depends on:** Task 0 (test infra)

- [ ] **Step 1: Install react-pdf**

```bash
npm install react-pdf
```

- [ ] **Step 2: Configure next.config.ts for pdf.js worker**

Replace `next.config.ts`:

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "www.gutenberg.org",
      },
    ],
  },
  webpack: (config) => {
    // react-pdf uses canvas which requires this alias
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      canvas: false,
    };
    return config;
  },
};

export default nextConfig;
```

- [ ] **Step 3: Write failing tests for PdfReader**

Create `src/components/reader/__tests__/PdfReader.test.tsx`:

```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

// Mock react-pdf since it requires a browser PDF engine
vi.mock("react-pdf", () => ({
  Document: ({ onLoadSuccess, onLoadError, loading, children, ...props }: {
    onLoadSuccess?: (data: { numPages: number }) => void;
    onLoadError?: (error: Error) => void;
    loading?: React.ReactNode;
    children?: React.ReactNode;
    file: string;
  }) => {
    // Simulate successful load after render
    if (props.file === "error.pdf") {
      setTimeout(() => onLoadError?.(new Error("Failed to load")), 0);
    } else {
      setTimeout(() => onLoadSuccess?.({ numPages: 5 }), 0);
    }
    return <div data-testid="pdf-document">{loading}{children}</div>;
  },
  Page: ({ pageNumber }: { pageNumber: number; width?: number }) => (
    <div data-testid={`pdf-page-${pageNumber}`}>Page {pageNumber}</div>
  ),
  pdfjs: { GlobalWorkerOptions: { workerSrc: "" } },
}));

import PdfReader from "../PdfReader";

describe("PdfReader", () => {
  it("renders loading state initially", () => {
    render(<PdfReader url="test.pdf" />);
    expect(screen.getByText(/Đang tải/i)).toBeInTheDocument();
  });

  it("renders the pdf document component", () => {
    render(<PdfReader url="test.pdf" />);
    expect(screen.getByTestId("pdf-document")).toBeInTheDocument();
  });

  it("shows zoom controls", async () => {
    render(<PdfReader url="test.pdf" />);
    expect(screen.getByLabelText("Thu nhỏ")).toBeInTheDocument();
    expect(screen.getByLabelText("Phóng to")).toBeInTheDocument();
  });

  it("shows page navigation controls", () => {
    render(<PdfReader url="test.pdf" />);
    expect(screen.getByLabelText("Trang trước")).toBeInTheDocument();
    expect(screen.getByLabelText("Trang sau")).toBeInTheDocument();
  });

  it("disables previous button on first page", () => {
    render(<PdfReader url="test.pdf" />);
    const prevButton = screen.getByLabelText("Trang trước");
    expect(prevButton).toBeDisabled();
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run: `npm test -- src/components/reader/__tests__/PdfReader.test.tsx`
Expected: FAIL — current PdfReader is an iframe, has none of these elements.

- [ ] **Step 5: Implement PdfReader with react-pdf**

Replace `src/components/reader/PdfReader.tsx`:

```tsx
"use client";

import { useCallback, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

type PdfReaderProps = {
  url: string;
  title?: string;
};

const MIN_SCALE = 0.5;
const MAX_SCALE = 2.0;
const SCALE_STEP = 0.25;
const DEFAULT_SCALE = 1.0;

export function PdfReader({ url, title = "Tài liệu PDF" }: PdfReaderProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(DEFAULT_SCALE);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const onLoadSuccess = useCallback(({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    setIsLoading(false);
    setLoadError(null);
  }, []);

  const onLoadError = useCallback(() => {
    setLoadError("Không thể tải file PDF. Vui lòng thử lại sau.");
    setIsLoading(false);
  }, []);

  const goToPrevPage = () => setPageNumber((p) => Math.max(1, p - 1));
  const goToNextPage = () => setPageNumber((p) => Math.min(numPages, p + 1));
  const zoomIn = () => setScale((s) => Math.min(MAX_SCALE, s + SCALE_STEP));
  const zoomOut = () => setScale((s) => Math.max(MIN_SCALE, s - SCALE_STEP));

  const retry = () => {
    setLoadError(null);
    setIsLoading(true);
    setPageNumber(1);
    setNumPages(0);
  };

  const containerWidth = containerRef.current?.clientWidth ?? 800;
  const pageWidth = Math.floor(containerWidth * scale * 0.95);

  if (loadError) {
    return (
      <Card className="flex flex-col items-center justify-center gap-4 p-12 text-center">
        <AlertTriangle className="h-12 w-12 text-amber-400" />
        <p className="text-lg font-medium text-gray-100">{loadError}</p>
        <Button onClick={retry} variant="secondary" icon={<RotateCcw className="h-4 w-4" />}>
          Thử lại
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <Card className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={goToPrevPage}
            disabled={pageNumber <= 1}
            aria-label="Trang trước"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[80px] text-center text-sm text-gray-300">
            {isLoading ? "..." : `${pageNumber} / ${numPages}`}
          </span>
          <button
            onClick={goToNextPage}
            disabled={pageNumber >= numPages}
            aria-label="Trang sau"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={zoomOut}
            disabled={scale <= MIN_SCALE}
            aria-label="Thu nhỏ"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[48px] text-center text-sm text-gray-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            onClick={zoomIn}
            disabled={scale >= MAX_SCALE}
            aria-label="Phóng to"
            className="rounded-lg border border-white/10 p-2 text-gray-200 transition hover:border-violet-400/50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </Card>

      {/* PDF Document */}
      <Card className="overflow-auto p-4" ref={containerRef}>
        <Document
          file={url}
          onLoadSuccess={onLoadSuccess}
          onLoadError={onLoadError}
          loading={
            <div className="flex items-center justify-center gap-2 py-24 text-gray-300">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span>Đang tải {title}...</span>
            </div>
          }
        >
          <div className="flex justify-center">
            <Page
              pageNumber={pageNumber}
              width={pageWidth}
              renderTextLayer={true}
              renderAnnotationLayer={true}
            />
          </div>
        </Document>
      </Card>
    </div>
  );
}

export default PdfReader;
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npm test -- src/components/reader/__tests__/PdfReader.test.tsx`
Expected: ALL tests PASS

- [ ] **Step 7: Commit**

```bash
git add src/components/reader/PdfReader.tsx src/components/reader/__tests__/PdfReader.test.tsx next.config.ts package.json package-lock.json
git commit -m "feat(fr206): upgrade PdfReader with react-pdf, zoom, navigation, error handling"
```

---

## Task 3: getAdjacentChapters Server Action (FR-209 backend)

**Files:**
- Modify: `src/server/actions/chapters.actions.ts`
- Create: `src/server/actions/__tests__/chapters.actions.test.ts`

**Depends on:** Task 0

- [ ] **Step 1: Write failing tests for getAdjacentChapters**

Create `src/server/actions/__tests__/chapters.actions.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Supabase
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockLt = vi.fn();
const mockGt = vi.fn();
const mockOrder = vi.fn();
const mockLimit = vi.fn();
const mockMaybeSingle = vi.fn();

const chainMock = () => ({
  select: mockSelect.mockReturnThis(),
  eq: mockEq.mockReturnThis(),
  lt: mockLt.mockReturnThis(),
  gt: mockGt.mockReturnThis(),
  order: mockOrder.mockReturnThis(),
  limit: mockLimit.mockReturnThis(),
  maybeSingle: mockMaybeSingle,
});

const mockFrom = vi.fn(() => chainMock());

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServer: vi.fn(() =>
    Promise.resolve({ from: mockFrom }),
  ),
}));

// Must import AFTER mock setup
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
    // First call (prev) returns null, second call (next) returns chapter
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/server/actions/__tests__/chapters.actions.test.ts`
Expected: FAIL — `getAdjacentChapters` is not exported from chapters.actions

- [ ] **Step 3: Implement getAdjacentChapters**

Add to the bottom of `src/server/actions/chapters.actions.ts`:

```typescript
export type AdjacentChapter = {
  title: string;
  slug: string;
  is_premium: boolean;
  is_free_preview: boolean;
};

export type AdjacentChapters = {
  prev: AdjacentChapter | null;
  next: AdjacentChapter | null;
};

export async function getAdjacentChapters(
  bookId: string,
  currentOrder: number,
): Promise<ActionResult<AdjacentChapters>> {
  try {
    const supabase = await createSupabaseServer();

    const [prevRes, nextRes] = await Promise.all([
      supabase
        .from("chapters")
        .select("title, slug, is_premium, is_free_preview")
        .eq("book_id", bookId)
        .eq("is_published", true)
        .lt("chapter_order", currentOrder)
        .order("chapter_order", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("chapters")
        .select("title, slug, is_premium, is_free_preview")
        .eq("book_id", bookId)
        .eq("is_published", true)
        .gt("chapter_order", currentOrder)
        .order("chapter_order", { ascending: true })
        .limit(1)
        .maybeSingle(),
    ]);

    if (prevRes.error) throw new Error(prevRes.error.message);
    if (nextRes.error) throw new Error(nextRes.error.message);

    return {
      success: true,
      data: {
        prev: prevRes.data as AdjacentChapter | null,
        next: nextRes.data as AdjacentChapter | null,
      },
    };
  } catch {
    return { success: false, error: "Không thể lấy thông tin chương liền kề" };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/server/actions/__tests__/chapters.actions.test.ts`
Expected: ALL tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/server/actions/chapters.actions.ts src/server/actions/__tests__/chapters.actions.test.ts
git commit -m "feat(fr209): add getAdjacentChapters server action"
```

---

## Task 4: ChapterNavigation Component (FR-209 frontend)

**Files:**
- Create: `src/components/reader/ChapterNavigation.tsx`
- Create: `src/components/reader/__tests__/ChapterNavigation.test.tsx`
- Modify: `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`
- Modify: `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx`

**Depends on:** Task 3

- [ ] **Step 1: Write failing tests for ChapterNavigation**

Create `src/components/reader/__tests__/ChapterNavigation.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/reader/__tests__/ChapterNavigation.test.tsx`
Expected: FAIL — module not found

- [ ] **Step 3: Implement ChapterNavigation component**

Create `src/components/reader/ChapterNavigation.tsx`:

```tsx
import Link from "next/link";
import { ChevronLeft, ChevronRight, Lock, PartyPopper } from "lucide-react";
import Card from "@/components/ui/Card";
import type { AdjacentChapter } from "@/server/actions/chapters.actions";

type ChapterNavigationProps = {
  bookSlug: string;
  prev: AdjacentChapter | null;
  next: AdjacentChapter | null;
};

export default function ChapterNavigation({
  bookSlug,
  prev,
  next,
}: ChapterNavigationProps) {
  const showLockOnNext = next && next.is_premium && !next.is_free_preview;

  return (
    <Card className="mt-8 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Previous */}
        <div className="flex-1">
          {prev ? (
            <Link
              href={`/read/${bookSlug}/${prev.slug}`}
              aria-label="Chương trước"
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-200 transition hover:border-violet-400/50"
            >
              <ChevronLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
              <div className="text-left">
                <p className="text-xs text-gray-400">Chương trước</p>
                <p className="font-medium text-gray-100 line-clamp-1">{prev.title}</p>
              </div>
            </Link>
          ) : (
            <div />
          )}
        </div>

        {/* Next or Completion */}
        <div className="flex-1 text-right">
          {next ? (
            <Link
              href={`/read/${bookSlug}/${next.slug}`}
              aria-label="Chương tiếp theo"
              className="group inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-gray-200 transition hover:border-violet-400/50"
            >
              <div className="text-right">
                <p className="text-xs text-gray-400">
                  Chương tiếp theo
                  {showLockOnNext && (
                    <span className="ml-1.5 inline-flex items-center gap-1 text-amber-300">
                      <Lock className="inline h-3 w-3" />
                      <span>Premium — cần mua để đọc</span>
                    </span>
                  )}
                </p>
                <p className="font-medium text-gray-100 line-clamp-1">{next.title}</p>
              </div>
              <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
            </Link>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              <PartyPopper className="h-5 w-5" />
              <span>Bạn đã đọc hết sách này!</span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/reader/__tests__/ChapterNavigation.test.tsx`
Expected: ALL tests PASS

- [ ] **Step 5: Integrate into ReaderPage and ReaderRuntime**

**Edit `src/app/(main)/read/[bookSlug]/[chapterSlug]/page.tsx`** — add adjacent chapters fetch:

Add import at top:
```typescript
import { getChapterForReading, getAdjacentChapters } from "@/server/actions/chapters.actions";
```

Remove the old import line:
```typescript
import { getChapterForReading } from "@/server/actions/chapters.actions";
```

After the `progressResult` block (around line 31), add:

```typescript
  const adjacentResult = await getAdjacentChapters(book.id, chapter.chapter_order);
  const adjacentChapters = adjacentResult.success ? adjacentResult.data : { prev: null, next: null };
```

In the `<ReaderRuntime>` JSX, add these new props:

```tsx
    <ReaderRuntime
      chapterTitle={chapter.title}
      bookTitle={book.title}
      bookSlug={book.slug}
      bookId={book.id}
      chapterId={chapter.id}
      contentMarkdown={chapter.content_markdown}
      pdfFileUrl={chapter.pdf_file_url}
      initialPercent={initialPercent}
      isLoggedIn={Boolean(userId)}
      prevChapter={adjacentChapters.prev}
      nextChapter={adjacentChapters.next}
    />
```

**Edit `src/app/(main)/read/[bookSlug]/[chapterSlug]/reader-runtime.tsx`** — add ChapterNavigation:

Add import at top:
```typescript
import ChapterNavigation from "@/components/reader/ChapterNavigation";
import type { AdjacentChapter } from "@/server/actions/chapters.actions";
```

Add to `ReaderRuntimeProps` type:
```typescript
  prevChapter: AdjacentChapter | null;
  nextChapter: AdjacentChapter | null;
```

Add to the function destructuring:
```typescript
  prevChapter,
  nextChapter,
```

Add `<ChapterNavigation>` at the end of the JSX return, inside the `<div className="space-y-6">`, after the PDF/Markdown/empty conditional:

```tsx
      <ChapterNavigation
        bookSlug={bookSlug}
        prev={prevChapter}
        next={nextChapter}
      />
```

- [ ] **Step 6: Verify build compiles**

Run: `npx tsc --noEmit`
Expected: No type errors

- [ ] **Step 7: Commit**

```bash
git add src/components/reader/ChapterNavigation.tsx src/components/reader/__tests__/ChapterNavigation.test.tsx src/app/\(main\)/read/\[bookSlug\]/\[chapterSlug\]/page.tsx src/app/\(main\)/read/\[bookSlug\]/\[chapterSlug\]/reader-runtime.tsx
git commit -m "feat(fr209): add chapter prev/next navigation"
```

---

## Task 5: getBookReadingProgress Server Action (FR-208 backend)

**Files:**
- Modify: `src/server/actions/reading-progress.actions.ts`
- Create: `src/server/actions/__tests__/reading-progress.actions.test.ts`

**Depends on:** Task 0

- [ ] **Step 1: Write failing tests**

Create `src/server/actions/__tests__/reading-progress.actions.test.ts`:

```typescript
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockMaybeSingle = vi.fn();
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockOrder = vi.fn();
const mockLimit = vi.fn();

const chainMock = () => ({
  select: mockSelect.mockReturnThis(),
  eq: mockEq.mockReturnThis(),
  order: mockOrder.mockReturnThis(),
  limit: mockLimit.mockReturnThis(),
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/server/actions/__tests__/reading-progress.actions.test.ts`
Expected: FAIL — `getBookReadingProgress` is not exported

- [ ] **Step 3: Implement getBookReadingProgress**

Add to the bottom of `src/server/actions/reading-progress.actions.ts`:

```typescript
export type BookProgress = {
  chapterTitle: string;
  chapterSlug: string;
  percent: number;
  last_read_at: string;
};

export async function getBookReadingProgress(
  bookId: string,
): Promise<ActionResult<BookProgress | null>> {
  try {
    const supabase = await createSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: true, data: null };
    }

    const { data, error } = await supabase
      .from("reading_progress")
      .select("percent, last_read_at, chapters(title, slug)")
      .eq("user_id", user.id)
      .eq("book_id", bookId)
      .order("last_read_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return { success: true, data: null };

    const chapters = data.chapters as unknown as { title: string; slug: string } | null;
    if (!chapters) return { success: true, data: null };

    return {
      success: true,
      data: {
        chapterTitle: chapters.title,
        chapterSlug: chapters.slug,
        percent: Number(data.percent ?? 0),
        last_read_at: data.last_read_at,
      },
    };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Lỗi không xác định" };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/server/actions/__tests__/reading-progress.actions.test.ts`
Expected: ALL tests PASS

- [ ] **Step 5: Commit**

```bash
git add src/server/actions/reading-progress.actions.ts src/server/actions/__tests__/reading-progress.actions.test.ts
git commit -m "feat(fr208): add getBookReadingProgress server action"
```

---

## Task 6: ContinueReadingBadge + Book Detail Enhancements (FR-204, FR-208 frontend)

**Files:**
- Create: `src/components/books/ContinueReadingBadge.tsx`
- Create: `src/components/books/__tests__/ContinueReadingBadge.test.tsx`
- Modify: `src/app/(main)/books/[slug]/page.tsx`

**Depends on:** Task 5

- [ ] **Step 1: Write failing tests for ContinueReadingBadge**

Create `src/components/books/__tests__/ContinueReadingBadge.test.tsx`:

```tsx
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- src/components/books/__tests__/ContinueReadingBadge.test.tsx`
Expected: FAIL — module not found

- [ ] **Step 3: Implement ContinueReadingBadge**

Create `src/components/books/ContinueReadingBadge.tsx`:

```tsx
import Link from "next/link";
import { BookOpen } from "lucide-react";
import ProgressChip from "@/components/ui/ProgressChip";
import type { BookProgress } from "@/server/actions/reading-progress.actions";

type ContinueReadingBadgeProps = {
  bookSlug: string;
  progress: BookProgress | null;
};

export default function ContinueReadingBadge({
  bookSlug,
  progress,
}: ContinueReadingBadgeProps) {
  if (!progress) return null;

  return (
    <Link
      href={`/read/${bookSlug}/${progress.chapterSlug}`}
      className="flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 p-4 transition hover:border-cyan-400/50 hover:bg-cyan-500/15"
    >
      <BookOpen className="h-5 w-5 shrink-0 text-cyan-300" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-cyan-200">Tiếp tục đọc</p>
        <p className="truncate text-sm text-gray-300">{progress.chapterTitle}</p>
      </div>
      <ProgressChip percent={progress.percent} />
    </Link>
  );
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- src/components/books/__tests__/ContinueReadingBadge.test.tsx`
Expected: ALL tests PASS

- [ ] **Step 5: Update Book Detail Page**

Edit `src/app/(main)/books/[slug]/page.tsx`. Apply these changes:

**Add imports** at top:

```typescript
import { Lock, Unlock } from "lucide-react";
import { getBookReadingProgress } from "@/server/actions/reading-progress.actions";
import ContinueReadingBadge from "@/components/books/ContinueReadingBadge";
```

**After `isOwned` / `requiresPurchase` block** (around line 33), add:

```typescript
  const progressResult = await getBookReadingProgress(book.id);
  const readingProgress = progressResult.success ? progressResult.data : null;
```

**In the author section** (after `<p className="mt-2 text-gray-300">Tác giả: {author?.pen_name}</p>`), add author bio:

```tsx
          {author?.bio && (
            <p className="mt-2 text-sm text-gray-400 line-clamp-3">{author.bio}</p>
          )}
```

**Before the chapter list section** (`<section>` with "Danh sách chương"), add the continue reading badge:

```tsx
      {readingProgress && (
        <section>
          <ContinueReadingBadge bookSlug={book.slug} progress={readingProgress} />
        </section>
      )}
```

**In the chapter list mapping**, replace the badges section with Lucide icons. Replace this block:

```tsx
                <div className="flex gap-2">
                  {chapter.is_free_preview ? <Badge variant="free">Xem trước</Badge> : null}
                  {chapter.is_premium ? <Badge variant="premium">Premium</Badge> : null}
                </div>
```

With:

```tsx
                <div className="flex items-center gap-2">
                  {chapter.is_free_preview ? (
                    <span className="inline-flex items-center gap-1 text-green-400">
                      <Unlock className="h-4 w-4" />
                      <span className="text-xs">Miễn phí</span>
                    </span>
                  ) : chapter.is_premium ? (
                    <span className="inline-flex items-center gap-1 text-amber-400">
                      <Lock className="h-4 w-4" />
                      <span className="text-xs">Premium</span>
                    </span>
                  ) : null}
                </div>
```

**In the empty chapters message**, change text from "Chưa có chương khả dụng." to "Sách chưa có nội dung.":

```tsx
          <Card className="p-6 text-gray-300">Sách chưa có nội dung.</Card>
```

- [ ] **Step 6: Verify build compiles**

Run: `npx tsc --noEmit`
Expected: No type errors

- [ ] **Step 7: Run all tests**

Run: `npm test`
Expected: ALL tests PASS

- [ ] **Step 8: Commit**

```bash
git add src/components/books/ContinueReadingBadge.tsx src/components/books/__tests__/ContinueReadingBadge.test.tsx src/app/\(main\)/books/\[slug\]/page.tsx
git commit -m "feat(fr204,fr208): add continue reading badge, author bio, chapter lock icons"
```

---

## Task 7: Final Integration Test & Build Verification

**Files:** None new — verification only

**Depends on:** All previous tasks

- [ ] **Step 1: Run full test suite**

```bash
npm test
```

Expected: ALL tests PASS (should be ~30+ tests across all files)

- [ ] **Step 2: Run TypeScript type check**

```bash
npx tsc --noEmit
```

Expected: No type errors

- [ ] **Step 3: Run ESLint**

```bash
npm run lint
```

Expected: No errors (warnings OK)

- [ ] **Step 4: Run production build**

```bash
npm run build
```

Expected: Build succeeds with exit code 0

- [ ] **Step 5: Manual FR verification checklist**

Verify each FR against the acceptance criteria:

| FR | Check | Command/Manual |
|---|---|---|
| FR-205 | MarkdownRenderer sanitizes `<script>` tags | `npm test -- MarkdownRenderer` |
| FR-206 | PdfReader has zoom, page nav, error state | `npm test -- PdfReader` |
| FR-207 | checkChapterAccess logic unchanged | Existing code OK |
| FR-208 | getBookReadingProgress returns chapter info | `npm test -- reading-progress` |
| FR-209 | ChapterNavigation shows prev/next/completion | `npm test -- ChapterNavigation` |
| FR-204 | Book detail has author bio + chapter icons | Type check + visual |

- [ ] **Step 6: Final commit (if any lint/type fixes needed)**

```bash
git add -A
git commit -m "chore: final integration fixes for feature 2 refactor"
```
