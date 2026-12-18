/**
 * Cuenta de cobro: reglas del formulario. Son las MISMAS de la API
 * (api/app/services/collection_rules.py); aquí solo sirven para avisar mientras se escribe.
 */
import { nitDv } from '@/lib/nit';

export const DEBTOR_DOC_TYPES = [
  { value: 'NIT', label: 'NIT' },
  { value: 'CC', label: 'Cédula de ciudadanía' },
  { value: 'CE', label: 'Cédula de extranjería' },
  { value: 'PPT', label: 'Permiso por protección temporal' },
  { value: 'PP', label: 'Pasaporte' },
] as const;

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;

/** '' si está bien (el correo es opcional). */
export function emailError(v: string): string {
  if (!v) return '';
  if (/\s/.test(v)) return 'El correo no puede tener espacios.';
  if ((v.match(/@/g) || []).length !== 1) return 'El correo debe tener una sola @ (ej. nombre@empresa.com).';
  const [user, domain] = v.split('@');
  if (!user) return 'Falta lo que va antes de la @ (ej. nombre@empresa.com).';
  if (!domain.includes('.')) return 'Falta el dominio completo después de la @ (ej. @gmail.com).';
  if (v.length > 150 || !EMAIL_RE.test(v)) return 'El correo no es válido. Escríbelo completo, ej. nombre@empresa.com.';
  return '';
}

export function documentError(type: string, v: string): string {
  if (!v) return 'Escribe el número de documento.';
  if (type === 'NIT') return /^\d{6,15}$/.test(v) ? '' : 'El NIT solo lleva números (6 a 15), sin puntos, guiones ni el DV.';
  if (type === 'CC') return /^\d{5,10}$/.test(v) ? '' : 'La cédula solo lleva números (5 a 10), sin puntos ni guiones.';
  return /^[A-Za-z0-9]{4,20}$/.test(v) ? '' : 'Solo letras y números (4 a 20).';
}

export function phoneError(v: string): string {
  if (!v) return '';
  return /^\d{7,12}$/.test(v.replace(/[\s\-()+]/g, '')) ? '' : 'El teléfono debe tener entre 7 y 12 números.';
}

/** DV que corresponde al NIT escrito ('' si el NIT aún no es válido). */
export const dvFor = (type: string, number: string) => (type === 'NIT' && /^\d{6,15}$/.test(number) ? nitDv(number) : '');

/** 'NIT 890903938-8' · 'CC 1045737528' */
export const debtorDocFull = (type: string, number: string, dv?: string) =>
  `${type} ${number}${type === 'NIT' && dv ? `-${dv}` : ''}`;

// ---------------------------------------------------------------- valor en letras (para ver el total en vivo)
const U = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE',
  'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIÚN', 'VEINTIDÓS',
  'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
const D = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
const C = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS',
  'OCHOCIENTOS', 'NOVECIENTOS'];

function underThousand(n: number): string {
  if (!n) return '';
  if (n === 100) return 'CIEN';
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts = c ? [C[c]] : [];
  if (r < 30) { if (r) parts.push(U[r]); } else parts.push(D[Math.floor(r / 10)] + (r % 10 ? ` Y ${U[r % 10]}` : ''));
  return parts.join(' ');
}

function numberToWords(n: number): string {
  if (n === 0) return 'CERO';
  const m = Math.floor(n / 1e6);
  const r = n % 1e6;
  const k = Math.floor(r / 1000);
  const u = r % 1000;
  const parts: string[] = [];
  if (m) parts.push(m === 1 ? 'UN MILLÓN' : `${numberToWords(m)} MILLONES`);
  if (k) parts.push(k === 1 ? 'MIL' : `${underThousand(k)} MIL`);
  if (u) parts.push(underThousand(u));
  return parts.join(' ');
}

export function amountInWords(value: number): string {
  const pesos = Math.floor(value);
  const cents = Math.round((value - pesos) * 100);
  let t = pesos === 1 ? 'UN PESO' : `${numberToWords(pesos)}${pesos && pesos % 1e6 === 0 ? ' DE PESOS' : ' PESOS'}`;
  if (cents) t += ` CON ${numberToWords(cents)} CENTAVOS`;
  return `${t} M/CTE`;
}
