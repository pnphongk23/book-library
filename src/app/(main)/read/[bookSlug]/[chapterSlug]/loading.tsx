import Card from "@/components/ui/Card";

export default function ReaderLoading() {
  return (
    <div className="space-y-6">
      <Card className="h-24 animate-pulse" />
      <Card className="h-[70vh] animate-pulse" />
    </div>
  );
}
