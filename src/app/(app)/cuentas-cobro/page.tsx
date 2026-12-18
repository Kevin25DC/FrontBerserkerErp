'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { DownloadButton } from '@/components/download-button';
import { useToast } from '@/components/providers';
import { Empty, Kpi, LoadingRows, PageHeader, Pagination } from '@/components/ui';
import { api } from '@/lib/api';
import { debtorDocFull } from '@/lib/collection';
import { date, money } from '@/lib/format';
import { useDebounced } from '@/lib/hooks';
import type { CollectionPage } from '@/lib/types';
import { CollectionStatusBadge } from './status';

const PAGE_SIZE = 25;

export default function CuentasCobroPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebounced(q);
  const { data, isLoading } = useQuery({
    queryKey: ['collection-accounts', search, status, page],
    queryFn: () => api<CollectionPage>('/collection-accounts', { query: { q: search, status, page, page_size: PAGE_SIZE } }),
    placeholderData: keepPreviousData,
  });
  const action = useMutation({
    mutationFn: ({ id, kind }: { id: number; kind: 'paid' | 'cancel' }) => api(`/collection-accounts/${id}/${kind}`, { method: 'POST' }),
    onSuccess: (_, v) => {
      toast.success(v.kind === 'paid' ? 'Cuenta de cobro marcada como pagada.' : 'Cuenta de cobro anulada.');
      qc.invalidateQueries({ queryKey: ['collection-accounts'] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const s = data?.summary;
  return (
    <>
      <PageHeader title="Cuentas de cobro" subtitle="Cobros a empresas o personas. No mueven inventario ni la cartera de facturas."
        actions={<Link href="/cuentas-cobro/nueva" className="btn btn-primary"><i className="bi bi-plus-lg" /> Nueva cuenta de cobro</Link>} />
      <div className="kpi-grid">
        <Kpi icon="bi-hourglass-split" tone="info" label="Pendientes" value={s ? s.pending_count : '—'} />
        <Kpi icon="bi-cash-stack" label="Por cobrar" value={s ? money(s.pending_total) : '—'} />
        <Kpi icon="bi-exclamation-triangle" tone="warning" label="Vencidas" value={s ? s.overdue_count : '—'} />
      </div>
      <div className="panel flush">
        <div className="toolbar">
          <div style={{ display: 'flex', gap: 8, flex: 1, flexWrap: 'wrap' }}>
            <input className="input" style={{ maxWidth: 380 }} placeholder="Buscar por empresa, persona, documento, concepto o número…"
              value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
            <select className="select" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Todos los estados</option><option value="pendiente">Pendientes</option><option value="pagada">Pagadas</option><option value="anulada">Anuladas</option>
            </select>
          </div>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>No.</th><th>A cargo de</th><th>Concepto</th><th>Fecha</th><th>Pagar antes de</th><th className="num">Valor</th><th>Estado</th><th className="num">Acciones</th></tr></thead>
            <tbody>
              {isLoading ? <LoadingRows cols={8} /> : data?.items.length ? data.items.map((x) => (
                <tr key={x.id}>
                  <td className="strong nowrap"><Link href={`/cuentas-cobro/${x.id}`} style={{ color: 'inherit' }}>{x.code}</Link></td>
                  <td>
                    <i className={`bi ${x.debtor_type === 'empresa' ? 'bi-building' : 'bi-person'} muted`} title={x.debtor_type === 'empresa' ? 'Empresa' : 'Persona natural'} /> {x.debtor_name}
                    <div className="small muted">{debtorDocFull(x.debtor_doc_type, x.debtor_document, x.debtor_dv)}</div>
                  </td>
                  <td title={x.concept}>{x.concept.length > 45 ? `${x.concept.slice(0, 45)}…` : x.concept}</td>
                  <td>{date(x.issue_date)}</td>
                  <td>{date(x.due_date)}</td>
                  <td className="num money">{money(x.total)}</td>
                  <td><CollectionStatusBadge cc={x} /></td>
                  <td className="num nowrap">
                    <Link href={`/cuentas-cobro/${x.id}`} className="btn btn-icon" title="Ver"><i className="bi bi-eye" /></Link>{' '}
                    <DownloadButton href={`/api/pdf/collection/${x.id}`} className="btn btn-icon" title="PDF" fallbackName={`Cuenta_de_cobro_${x.code}.pdf`}><i className="bi bi-file-earmark-arrow-down" /></DownloadButton>{' '}
                    {x.status === 'pendiente' ? <>
                      <Link href={`/cuentas-cobro/${x.id}/editar`} className="btn btn-icon" title="Editar"><i className="bi bi-pencil" /></Link>{' '}
                      <button className="btn btn-primary btn-sm" disabled={action.isPending}
                        onClick={() => confirm(`¿Marcar ${x.code} como pagada? Confirma que ya recibiste ${money(x.total)}.`) && action.mutate({ id: x.id, kind: 'paid' })}>Pagada</button>{' '}
                      <button className="btn btn-icon btn-ghost-danger" title="Anular" disabled={action.isPending}
                        onClick={() => confirm(`¿Anular ${x.code}? Ya no se podrá editar ni cobrar.`) && action.mutate({ id: x.id, kind: 'cancel' })}><i className="bi bi-x-lg" /></button>
                    </> : null}
                  </td>
                </tr>
              )) : <tr><td colSpan={8}><Empty icon="bi-file-earmark-ruled">No hay cuentas de cobro{search || status ? ' con ese filtro' : ''}.</Empty></td></tr>}
            </tbody>
          </table>
        </div>
        {data ? <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onPage={setPage} /> : null}
      </div>
    </>
  );
}
