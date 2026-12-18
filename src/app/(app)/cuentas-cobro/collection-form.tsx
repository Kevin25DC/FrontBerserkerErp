'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CustomerPicker } from '@/components/item-picker';
import { useToast } from '@/components/providers';
import { Field } from '@/components/ui';
import { api } from '@/lib/api';
import { amountInWords, DEBTOR_DOC_TYPES, documentError, dvFor, emailError, phoneError } from '@/lib/collection';
import { digitsToNumber, money, todayISO } from '@/lib/format';
import type { CollectionAccountDetail, CollectionDefaults, Customer } from '@/lib/types';

type Line = { key: number; description: string; quantity: string; value: number };
type Form = {
  debtor_type: 'empresa' | 'persona'; customer_id: number | null; customer_label: string;
  debtor_name: string; debtor_doc_type: string; debtor_document: string; debtor_contact: string;
  debtor_address: string; debtor_city: string; debtor_phone: string; debtor_email: string;
  issue_date: string; due_date: string; city: string; concept: string;
  issuer_name: string; issuer_document: string; bank: string; account_type: '' | 'ahorros' | 'corriente';
  account_number: string; account_holder: string; not_vat_responsible: boolean; notes: string;
};

let lineKey = 0;
const newLine = (l?: Partial<Line>): Line => ({ key: ++lineKey, description: '', quantity: '1', value: 0, ...l });
const qtyNumber = (q: string) => {
  const n = Number(String(q).replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

function fromAccount(a: CollectionAccountDetail): Form {
  return {
    debtor_type: a.debtor_type, customer_id: a.customer_id, customer_label: '', debtor_name: a.debtor_name,
    debtor_doc_type: a.debtor_doc_type, debtor_document: a.debtor_document, debtor_contact: a.debtor_contact,
    debtor_address: a.debtor_address, debtor_city: a.debtor_city, debtor_phone: a.debtor_phone, debtor_email: a.debtor_email,
    issue_date: a.issue_date, due_date: a.due_date ?? '', city: a.city, concept: a.concept, issuer_name: a.issuer_name,
    issuer_document: a.issuer_document, bank: a.bank, account_type: a.account_type, account_number: a.account_number,
    account_holder: a.account_holder, not_vat_responsible: a.not_vat_responsible, notes: a.notes,
  };
}

const EMPTY: Form = {
  debtor_type: 'empresa', customer_id: null, customer_label: '', debtor_name: '', debtor_doc_type: 'NIT', debtor_document: '',
  debtor_contact: '', debtor_address: '', debtor_city: '', debtor_phone: '', debtor_email: '', issue_date: todayISO(),
  due_date: '', city: '', concept: '', issuer_name: '', issuer_document: '', bank: '', account_type: '', account_number: '',
  account_holder: '', not_vat_responsible: true, notes: '',
};

export function CollectionForm({ account }: { account?: CollectionAccountDetail }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState<Form>(account ? fromAccount(account) : EMPTY);
  const [lines, setLines] = useState<Line[]>(account?.lines.length
    ? account.lines.map((l) => newLine({ description: l.description, quantity: String(Number(l.quantity)), value: Number(l.unit_value) }))
    : [newLine()]);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Cuenta nueva: quien cobra, ciudad y banco salen de la última cuenta emitida
  const { data: defaults } = useQuery({
    queryKey: ['collection-defaults'],
    queryFn: () => api<CollectionDefaults>('/collection-accounts/defaults'),
    enabled: !account,
  });
  useEffect(() => {
    if (defaults && !account) setForm((f) => ({ ...f, ...defaults }));
  }, [defaults, account]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const touch = (k: string) => setTouched((t) => ({ ...t, [k]: true }));
  const isCompany = form.debtor_type === 'empresa';
  const dv = dvFor(form.debtor_doc_type, form.debtor_document);

  const errors = {
    document: documentError(form.debtor_doc_type, form.debtor_document),
    email: emailError(form.debtor_email.trim()),
    phone: phoneError(form.debtor_phone.trim()),
  };

  const total = useMemo(() => lines.reduce((s, l) => s + qtyNumber(l.quantity) * l.value, 0), [lines]);

  function changeType(type: Form['debtor_type']) {
    setForm((f) => ({ ...f, debtor_type: type, debtor_doc_type: type === 'empresa' ? 'NIT' : 'CC' }));
  }

  function pickCustomer(c: Customer) {
    const company = c.id_type === 'NIT';
    setForm((f) => ({
      ...f, customer_id: c.id, customer_label: `${c.name} ${c.lastname}`.trim(), debtor_type: company ? 'empresa' : 'persona',
      debtor_name: `${c.name} ${c.lastname}`.trim(), debtor_doc_type: c.id_type === 'PP' || c.id_type === 'PPT' || c.id_type === 'CE' ? c.id_type : (company ? 'NIT' : 'CC'),
      debtor_document: c.cedula ?? '', debtor_address: c.address ?? '', debtor_city: c.city ?? '',
      debtor_phone: c.phone ?? '', debtor_email: (c.email ?? '').toLowerCase(),
    }));
    setTouched((t) => ({ ...t, document: true, email: true, phone: true }));
  }

  const setLine = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const removeLine = (key: number) => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== key) : [newLine()]));

  const save = useMutation({
    mutationFn: () => {
      const body = {
        ...form,
        debtor_email: form.debtor_email.trim().toLowerCase(),
        debtor_contact: isCompany ? form.debtor_contact : '',
        debtor_dv: dv,
        due_date: form.due_date || null,
        lines: lines
          .filter((l) => l.description.trim() || l.value)
          .map((l) => ({ description: l.description, quantity: l.quantity.trim() ? qtyNumber(l.quantity) : null, unit_value: l.value })),
      };
      return account
        ? api<CollectionAccountDetail>(`/collection-accounts/${account.id}`, { method: 'PUT', json: body })
        : api<CollectionAccountDetail>('/collection-accounts', { json: body });
    },
    onSuccess: (a) => {
      toast.success(`Cuenta de cobro ${a.code} guardada por ${money(a.total)}.`);
      qc.invalidateQueries({ queryKey: ['collection-accounts'] });
      qc.invalidateQueries({ queryKey: ['collection-defaults'] });
      qc.invalidateQueries({ queryKey: ['collection-account', String(a.id)] });
      router.push(`/cuentas-cobro/${a.id}`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ document: true, email: true, phone: true });
    const problems: string[] = [];
    if (form.debtor_name.trim().length < 3) problems.push(isCompany ? 'la razón social' : 'el nombre completo');
    if (errors.document) problems.push('el documento');
    if (errors.email) problems.push('el correo');
    if (errors.phone) problems.push('el teléfono');
    if (!form.city.trim()) problems.push('la ciudad donde se expide');
    if (form.concept.trim().length < 5) problems.push('el concepto');
    if (!lines.some((l) => l.description.trim() && l.value > 0)) problems.push('al menos un ítem con descripción y valor');
    if (problems.length) return toast.error(`Falta o está mal: ${problems.join(', ')}.`);
    save.mutate();
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="panel">
        <h2 className="panel-title"><i className="bi bi-person-vcard" /> 1. ¿A quién le cobras?</h2>
        <div className="form-grid">
          <div className="field">
            <span className="label">Tipo</span>
            <div style={{ display: 'flex', gap: 8 }} role="radiogroup" aria-label="Tipo de deudor">
              {(['empresa', 'persona'] as const).map((t) => (
                <button key={t} type="button" role="radio" aria-checked={form.debtor_type === t}
                  className={`btn ${form.debtor_type === t ? 'btn-primary' : ''}`} style={{ flex: 1 }} onClick={() => changeType(t)}>
                  <i className={`bi ${t === 'empresa' ? 'bi-building' : 'bi-person'}`} /> {t === 'empresa' ? 'Empresa' : 'Persona natural'}
                </button>
              ))}
            </div>
          </div>
          <Field label="Traer datos de un cliente (opcional)">
            <CustomerPicker value={form.customer_label} onPick={pickCustomer} />
          </Field>
          <Field label={isCompany ? 'Razón social *' : 'Nombre completo *'} full>
            <input className="input" maxLength={200} value={form.debtor_name} onChange={(e) => set('debtor_name', e.target.value)}
              placeholder={isCompany ? 'Ej. Soluciones Andinas S.A.S.' : 'Ej. Juan Carlos Pérez Gómez'} />
          </Field>
          <Field label="Tipo de documento *">
            <select className="select" value={form.debtor_doc_type} onChange={(e) => set('debtor_doc_type', e.target.value)}>
              {DEBTOR_DOC_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label={form.debtor_doc_type === 'NIT' ? 'NIT * (sin DV)' : 'Número *'} error={touched.document ? errors.document : ''}
            help={form.debtor_doc_type === 'NIT' && dv ? <>Dígito de verificación: <strong>{dv}</strong></> : undefined}>
            <input className="input" maxLength={20} inputMode={form.debtor_doc_type === 'NIT' || form.debtor_doc_type === 'CC' ? 'numeric' : 'text'}
              value={form.debtor_document} onChange={(e) => set('debtor_document', e.target.value.trim())} onBlur={() => touch('document')} />
          </Field>
          {isCompany ? (
            <Field label="Persona de contacto">
              <input className="input" maxLength={150} value={form.debtor_contact} onChange={(e) => set('debtor_contact', e.target.value)} placeholder="Ej. Ana Pérez – Contabilidad" />
            </Field>
          ) : null}
          <Field label="Correo electrónico" error={touched.email ? errors.email : ''}>
            <input className="input" type="email" maxLength={150} placeholder="nombre@empresa.com" value={form.debtor_email}
              onChange={(e) => set('debtor_email', e.target.value)} onBlur={() => { touch('email'); set('debtor_email', form.debtor_email.trim().toLowerCase()); }} />
          </Field>
          <Field label="Teléfono" error={touched.phone ? errors.phone : ''}>
            <input className="input" maxLength={20} inputMode="tel" value={form.debtor_phone} onChange={(e) => set('debtor_phone', e.target.value)} onBlur={() => touch('phone')} />
          </Field>
          <Field label="Dirección"><input className="input" maxLength={255} value={form.debtor_address} onChange={(e) => set('debtor_address', e.target.value)} /></Field>
          <Field label="Ciudad"><input className="input" maxLength={100} value={form.debtor_city} onChange={(e) => set('debtor_city', e.target.value)} /></Field>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title"><i className="bi bi-card-checklist" /> 2. ¿Qué le cobras?</h2>
        <div className="form-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          <Field label="Fecha *"><input className="input" type="date" value={form.issue_date} onChange={(e) => set('issue_date', e.target.value)} /></Field>
          <Field label="Pagar antes de"><input className="input" type="date" min={form.issue_date} value={form.due_date} onChange={(e) => set('due_date', e.target.value)} /></Field>
          <Field label="Ciudad donde se expide *"><input className="input" maxLength={100} value={form.city} onChange={(e) => set('city', e.target.value)} /></Field>
          <Field label="Por concepto de *" full>
            <textarea className="textarea" maxLength={1000} value={form.concept} onChange={(e) => set('concept', e.target.value)}
              placeholder="Ej. Mantenimiento preventivo de 10 equipos celulares, mes de diciembre de 2026" />
          </Field>
        </div>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="table">
            <thead><tr><th style={{ width: '52%' }}>Descripción</th><th style={{ width: 110 }}>Cantidad</th><th style={{ width: 170 }}>Valor unitario</th><th className="num">Subtotal</th><th /></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.key}>
                  <td><input className="input" maxLength={255} value={l.description} placeholder="Ej. Cambio de pantalla Samsung A54" onChange={(e) => setLine(l.key, { description: e.target.value })} /></td>
                  <td><input className="input" inputMode="decimal" value={l.quantity} onChange={(e) => setLine(l.key, { quantity: e.target.value.replace(/[^0-9.,]/g, '') })} /></td>
                  <td><div className="input-group"><span className="addon">$</span><input className="input" inputMode="numeric" value={l.value ? l.value.toLocaleString('es-CO') : ''} onChange={(e) => setLine(l.key, { value: digitsToNumber(e.target.value) })} /></div></td>
                  <td className="num money">{money(qtyNumber(l.quantity) * l.value)}</td>
                  <td className="num"><button type="button" className="btn btn-icon btn-ghost-danger" title="Quitar" onClick={() => removeLine(l.key)}><i className="bi bi-trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => setLines((ls) => [...ls, newLine()])}><i className="bi bi-plus-circle" /> Agregar ítem</button>
          <div style={{ textAlign: 'right' }}>
            <div className="muted small">Total a cobrar</div>
            <div style={{ fontSize: 26, fontWeight: 700 }}>{money(total)}</div>
            <div className="muted small" style={{ maxWidth: 420 }}>{amountInWords(Math.round(total * 100) / 100)}</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h2 className="panel-title"><i className="bi bi-bank" /> 3. ¿Quién cobra y dónde le pagan?</h2>
        <div className="form-grid">
          <Field label="Nombre de quien cobra *"><input className="input" maxLength={200} value={form.issuer_name} onChange={(e) => set('issuer_name', e.target.value)} /></Field>
          <Field label="Documento de quien cobra *"><input className="input" maxLength={30} value={form.issuer_document} placeholder="Ej. NIT 1045737528" onChange={(e) => set('issuer_document', e.target.value)} /></Field>
          <Field label="Banco"><input className="input" maxLength={100} value={form.bank} placeholder="Ej. Bancolombia" onChange={(e) => set('bank', e.target.value)} /></Field>
          <Field label="Tipo de cuenta">
            <select className="select" value={form.account_type} onChange={(e) => set('account_type', e.target.value as Form['account_type'])}>
              <option value="">—</option><option value="ahorros">Ahorros</option><option value="corriente">Corriente</option>
            </select>
          </Field>
          <Field label="Número de cuenta"><input className="input" maxLength={30} inputMode="numeric" value={form.account_number} onChange={(e) => set('account_number', e.target.value)} /></Field>
          <Field label="Titular de la cuenta"><input className="input" maxLength={200} value={form.account_holder} onChange={(e) => set('account_holder', e.target.value)} /></Field>
          <label className="full" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={form.not_vat_responsible} onChange={(e) => set('not_vat_responsible', e.target.checked)} />
            Incluir en el documento la declaración de <strong>no responsable de IVA</strong>
          </label>
          <Field label="Observaciones" full><textarea className="textarea" maxLength={1000} value={form.notes} onChange={(e) => set('notes', e.target.value)} /></Field>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" className="btn" onClick={() => router.push(account ? `/cuentas-cobro/${account.id}` : '/cuentas-cobro')}>Cancelar</button>
        <button className="btn btn-primary" disabled={save.isPending}>{save.isPending ? <span className="spinner" /> : <i className="bi bi-check-lg" />} {account ? 'Guardar cambios' : 'Crear cuenta de cobro'}</button>
      </div>
    </form>
  );
}
