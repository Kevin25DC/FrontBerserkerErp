import { Badge } from '@/components/ui';
import type { CollectionAccount } from '@/lib/types';

export function CollectionStatusBadge({ cc }: { cc: Pick<CollectionAccount, 'status' | 'is_overdue'> }) {
  if (cc.is_overdue) return <Badge tone="warning">Vencida</Badge>;
  if (cc.status === 'pagada') return <Badge tone="success">Pagada</Badge>;
  if (cc.status === 'anulada') return <Badge tone="neutral">Anulada</Badge>;
  return <Badge tone="info">Pendiente</Badge>;
}
