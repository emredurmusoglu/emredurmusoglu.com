import { EvdeApp } from "@/components/evde/EvdeApp";
import { dayKey } from "@/lib/date";
import { listBoxingDays, listHomeWorkouts } from "@/lib/evde/dal";

// Sıradaki antrenman her açılışta bugüne göre hesaplanıyor.
export const dynamic = "force-dynamic";

export default async function EvdePage() {
  const now = new Date();
  const [history, boxingDays] = await Promise.all([listHomeWorkouts(), listBoxingDays(now)]);
  return <EvdeApp history={history} boxingDays={boxingDays} today={dayKey(now)} />;
}
