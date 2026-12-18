'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { use } from 'react';
import { DocPreview } from '@/components/doc-preview';
import { collectionDoc } from '@/components/doc-templates';
import { DownloadButton } from '@/components/download-button';
import { useToast } from '@/components/providers';
import { PageHeader, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import { money } from '@/lib/format';
import type { CollectionAccountDetail } from '@/lib/types';
import { CollectionStatusBadge } from '../status';

export default function CuentaCobroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const qc = useQueryClient();
  const toast = useToast();
  const { data: cc, error } = useQuery({
    queryKey: ['collection-account', id],
    queryFn: () => api<CollectionAccountDetail>(`/collection-accounts/${id}`),
  });
  const action = useMutation({
    mutationFn: (kind: 'paid' | 'cancel') => api<CollectionAccountDetail>(`/collection-accounts/${id}/${kind}`, { method: 'POST' }),
    onSuccess: (updated, kind) => {
      toast.success(kind === 'paid' ? 'Cuenta de cobro marcada como pagada.' : 'Cuenta de cobro anulada.');
      qc.setQueryData(['collection-account', id], updated);
      qc.invalidateQueries({ queryKey: ['collection-accounts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  if (error) return <div className="alert danger">{(error as Error).message}</div>;
  if (!cc) return <Spinner />;
  return (
    <>
      <PageHeader back={{ href: '/cuentas-cobro', label: 'Cuentas de cobro' }} title={cc.code}
        subtitle={<>{cc.debtor_name} · {money(cc.total)} · <CollectionStatusBadge cc={cc} /></>}
        actions={<>
          <DownloadButton href={`/api/pdf/collection/${cc.id}`} className="btn btn-primary" loadingLabel="Descargando…" fallbackName={`Cuenta_de_cobro_${cc.code}.pdf`}>
            <i className="bi bi-file-earmark-arrow-down" /> Descargar PDF
          </DownloadButton>
          {cc.status === 'pendiente' ? <>
            <Link href={`/cuentas-cobro/${cc.id}/editar`} className="btn"><i className="bi bi-pencil" /> Editar</Link>
            <button className="btn" disabled={action.isPending}
              onClick={() => confirm(`¿Marcar ${cc.code} como pagada? Confirma que ya recibiste ${money(cc.total)}.`) && action.mutate('paid')}>
              <i className="bi bi-check2-circle" /> Marcar pagada
            </button>
            <button className="btn btn-ghost-danger" disabled={action.isPending}
              onClick={() => confirm(`¿Anular ${cc.code}? Ya no se podrá editar ni cobrar.`) && action.mutate('cancel')}>
              <i className="bi bi-x-lg" /> Anular
            </button>
          </> : null}
        </>} />
      <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
        <DocPreview title={cc.code} doc={collectionDoc(cc, { logo: '/logo-doc.png', firma: '/firma-doc.png' })} />
      </div>
    </>
  );
}
