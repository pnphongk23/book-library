import Card from "@/components/ui/Card";

export default function HistoryLoading() {
  return (
    <div className="space-y-4">
      <Card className="h-20 animate-pulse" />
      <Card className="h-24 animate-pulse" />
      <Card className="h-24 animate-pulse" />
    </div>
  );
}
