import BookForm from "@/components/admin/BookForm";

export default function NewBookPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Thêm sách mới</h1>
      <BookForm />
    </div>
  );
}
