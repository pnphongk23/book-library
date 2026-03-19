import Card from "@/components/ui/Card";

export default function AuthorLoading() {
  return (
    <div className="space-y-6">
      <Card className="h-36 animate-pulse" />
      <Card className="h-64 animate-pulse" />
    </div>
  );
}
