'use client';

import { useQuery } from '@tanstack/react-query';
import { use } from 'react';
import { PageHeader, Spinner } from '@/components/ui';
import { api } from '@/lib/api';
import type { CollectionAccountDetail } from '@/lib/types';
import { CollectionForm } from '../../collection-form';

export default function EditarCuentaCobroPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, error } = useQuery({
    queryKey: ['collection-account', id],
    queryFn: () => api<CollectionAccountDetail>(`/collection-accounts/${id}`),
  });
  if (error) return <div className="alert danger">{(error as Error).message}</div>;
  if (!data) return <Spinner />;
  if (data.status !== 'pendiente') return <div className="alert warning">La cuenta de cobro {data.code} está {data.status} y no se puede editar.</div>;
  return (
    <>
      <PageHeader back={{ href: `/cuentas-cobro/${id}`, label: data.code }} title={`Editar ${data.code}`} />
      <CollectionForm account={data} />
    </>
  );
}
