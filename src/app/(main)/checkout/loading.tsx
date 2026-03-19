import Card from "@/components/ui/Card";

export default function CheckoutLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="h-64 animate-pulse" />
      <Card className="h-40 animate-pulse" />
    </div>
  );
}
