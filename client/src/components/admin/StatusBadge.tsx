import { Badge } from '@/components/ui/misc';
import { QUOTE_STATUSES } from '@/config/site';

export function StatusBadge({ status }: { status: string }) {
  const s = QUOTE_STATUSES.find((x) => x.value === status);
  return <Badge tone={s?.tone ?? 'gray'}>{s?.label ?? status}</Badge>;
}
