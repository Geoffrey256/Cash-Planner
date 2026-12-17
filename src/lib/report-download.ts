import { csvCell, type buildReport } from "./finance-report";
import { formatUGX } from "./format";
type Report = ReturnType<typeof buildReport>;
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: filename }); return; } catch (e) { if ((e as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a"); link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function reportCSV(report: Report, start: string, end: string, scope: string) {
  const rows: (string | number)[][] = [["Cash Flow Compass", start, end, scope], ["Currency", "UGX"], ["Actual inflow", report.inflow], ["Actual outflow", report.outflow], ["Net cash flow", report.net], ["Overlapping plans - full horizon totals", "Not prorated"], ["Planned inflow", report.plannedIn], ["Planned outflow", report.plannedOut], ["Household opening pot", report.openingPot], ["Household closing pot", report.closingPot], [], ["Date", "Description", "Category", "Scope", "Kind", "Inflow UGX", "Outflow UGX"]];
  report.lines.forEach(l => rows.push([l.date, l.name, l.category, l.scope, l.kind, l.inflow, l.outflow]));
  rows.push([], ["Household funding (internal transfers - excluded from cash flow)"], ["Date", "Notes", "Amount UGX"]);
  report.funding.forEach(f => rows.push([f.funded_on, f.notes ?? "", f.amount]));
  rows.push([], ["Plans overlapping period (full horizon totals)"], ["Plan", "Start", "End", "Direction", "Planned UGX", "Progress UGX"]);
  report.plans.forEach(p => rows.push([p.name, p.planned_on ?? "", p.ends_on ?? "", p.direction, p.planned_amount, p.actual_amount]));
  return new Blob(["\uFEFF" + rows.map(r => r.map(csvCell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
}
export async function reportPDF(report: Report, start: string, end: string, scope: string) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let page = doc.addPage([595, 842]); let y = 790;
  function line(text: string, size = 10) {
    const safe = text.replace(/[^\x20-\x7E]/g, " ");
    const words = safe.split(" "); let current = "";
    for (const word of words) {
      if (font.widthOfTextAtSize(`${current} ${word}`, size) > 505 && current) { draw(current, size); current = word; } else current = `${current} ${word}`.trim();
    }
    draw(current, size);
  }
  function draw(text: string, size: number) { if (y < 45) { page = doc.addPage([595, 842]); y = 790; } page.drawText(text, { x: 45, y, size, font, color: rgb(0.1, 0.2, 0.16) }); y -= size + 8; }
  line("Cash Flow Compass", 22); line(`${start} to ${end} | ${scope} | UGX`, 12);
  line(`Actual inflow: ${formatUGX(report.inflow)}   Actual outflow: ${formatUGX(report.outflow)}`);
  line(`Net cash flow: ${formatUGX(report.net)}`, 14);
  line(`Household pot: opening ${formatUGX(report.openingPot)} | closing ${formatUGX(report.closingPot)}`);
  line("Actual cash movements", 14);
  if (!report.lines.length) line("No recorded movements in this period.");
  report.lines.forEach(l => line(`${l.date} | ${l.name} | ${l.scope} | ${l.kind} | IN ${formatUGX(l.inflow)} | OUT ${formatUGX(l.outflow)}`));
  line("Household funding - internal transfers, excluded from cash flow", 12);
  report.funding.forEach(f => line(`${f.funded_on} | ${formatUGX(f.amount)} | ${f.notes ?? ""}`));
  line("Plans overlapping period - full horizon totals, not prorated", 12);
  line(`Planned inflow ${formatUGX(report.plannedIn)} | Planned outflow ${formatUGX(report.plannedOut)}`);
  report.plans.forEach(p => line(`${p.name} | ${p.planned_on} to ${p.ends_on ?? p.planned_on} | ${p.direction} | ${formatUGX(p.planned_amount)} | Progress ${formatUGX(p.actual_amount)}`));
  line("Cash flow includes received income, expenses and debt repayments only. Household funding and plan progress are not additional income or expenses. Investment/project snapshots and loan principal are not dated cash movements. Record their actual cash movements in Cash in or Cash out once.");
  doc.setTitle(`Cash Flow Compass ${start} to ${end}`);
  const bytes = await doc.save(); return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
