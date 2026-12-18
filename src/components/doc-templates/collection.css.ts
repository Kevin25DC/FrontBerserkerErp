// Copia del CSS de VisualPos/templates/cuenta_cobro/cc_pdf.html
const css = `
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #263238; background: #fff; font-size: 13px; }
    .page { max-width: 800px; margin: 0 auto; position: relative; }
    .header {
      background: linear-gradient(135deg, #e8f4f8 0%, #ffffff 100%);
      padding: 26px 36px 18px; border-bottom: 3px solid #1e88e5;
      display: flex; justify-content: space-between; align-items: center;
    }
    .logo { width: 300px; height: 80px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .logo img { transform: translateX(20px) scale(0.2); transform-origin: center; }
    .title { text-align: right; }
    .title h2 { font-size: 30px; font-weight: 700; color: #1e88e5; letter-spacing: 2px; line-height: 1.05; margin-bottom: 6px; }
    .title .number { font-size: 14px; font-weight: 600; color: #455a64; }
    .body { padding: 18px 36px 10px; }
    .place-date { margin-bottom: 14px; font-size: 14px; }
    .label { font-size: 11px; text-transform: uppercase; color: #78909c; letter-spacing: .6px; margin-bottom: 3px; }
    .party { margin-bottom: 12px; }
    .party .name { font-size: 17px; font-weight: 700; color: #1f2937; }
    .party .doc { font-size: 13px; color: #455a64; }
    .party .extra { font-size: 12px; color: #607d8b; margin-top: 2px; }
    .owes { font-size: 13px; font-weight: 700; letter-spacing: 1px; color: #1e88e5; margin: 6px 0 10px; }
    .amount { background: #f7fafc; border-left: 4px solid #1e88e5; border-radius: 6px; padding: 12px 16px; margin: 12px 0; }
    .amount .words { font-size: 14px; font-weight: 700; color: #1f2937; }
    .amount .number { font-size: 22px; font-weight: 700; color: #1e88e5; margin-top: 2px; }
    .concept { margin-bottom: 12px; font-size: 13px; line-height: 1.5; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
    thead th { background: #1e88e5; color: #fff; font-size: 11px; text-align: left; padding: 9px 10px; letter-spacing: .5px; }
    thead th.num, td.num { text-align: right; }
    tbody td { padding: 9px 10px; border-bottom: 1px solid #eceff1; }
    .total-row td { font-weight: 700; font-size: 14px; border-bottom: none; background: #f7fafc; }
    .grid { display: flex; gap: 18px; margin-top: 12px; }
    .block { flex: 1; background: #f7fafc; border-radius: 8px; padding: 12px 14px; font-size: 12px; }
    .block p { margin-bottom: 3px; }
    .declaration { font-size: 11.5px; color: #455a64; margin-top: 12px; line-height: 1.45; }
    .signature { margin-top: 8px; width: 300px; font-size: 12px; page-break-inside: avoid; }
    .signature-line { border-bottom: 1px solid #37474f; width: 240px; margin-bottom: 6px; padding-bottom: 3px; display: flex; align-items: flex-end; }
    .signature-line img { display: block; width: 200px; height: 90px; object-fit: contain; transform: scale(1.08); transform-origin: left bottom; }
    .signature strong { display: block; font-size: 13px; }
    .footer { margin: 12px 36px 0; padding-top: 10px; border-top: 1px solid #eceff1; font-size: 11px; color: #78909c; }
    .stamp { position: absolute; top: 300px; left: 50%; transform: translateX(-50%) rotate(-18deg); font-size: 80px; font-weight: 800; letter-spacing: 8px; opacity: .12; pointer-events: none; }
    .stamp.anulada { color: #b71c1c; }
    .stamp.pagada { color: #2e7d32; }
`;

export default css;
