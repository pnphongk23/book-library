import Card from "@/components/ui/Card";

export default function BookDetailLoading() {
  return (
    <div className="space-y-8">
      <Card className="h-72 animate-pulse" />
      <Card className="h-40 animate-pulse" />
      <Card className="h-64 animate-pulse" />
    </div>
  );
}
