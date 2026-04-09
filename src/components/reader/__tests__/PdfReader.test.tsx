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
