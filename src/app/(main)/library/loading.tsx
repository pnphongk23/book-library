import Card from "@/components/ui/Card";

export default function LibraryLoading() {
  return (
    <div className="space-y-6">
      <Card className="h-20 animate-pulse" />
      <Card className="h-48 animate-pulse" />
      <Card className="h-48 animate-pulse" />
    </div>
  );
}
