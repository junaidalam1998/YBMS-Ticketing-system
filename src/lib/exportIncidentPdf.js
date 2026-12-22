import { jsPDF } from 'jspdf';

function pdfSafe(value) {
  return String(value ?? '')
    .replace(/[—–]/g, '-')
    .replace(/→/g, '->')
    .replace(/·/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\x7E]/g, '');
}

function formatDateTime(isoString) {
  if (!isoString) return '-';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return pdfSafe(isoString);
  return pdfSafe(date.toLocaleString());
}

function wrapText(doc, text, x, y, maxWidth, lineHeight) {
  const lines = doc.splitTextToSize(pdfSafe(text || '-'), maxWidth);
  lines.forEach((line) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(line, x, y);
    y += lineHeight;
  });
  return y;
}

function changeSummary(details) {
  const changes = details?.changes;
  if (!changes || typeof changes !== 'object') {
    return pdfSafe(JSON.stringify(details || {}));
  }
  return Object.entries(changes)
    .map(([field, value]) => `${field}: ${value?.from ?? '-'} -> ${value?.to ?? '-'}`)
    .join('; ');
}

export async function exportIncidentPdf({
  organizationName,
  ticket,
  updates,
  auditLogs,
  assigneeName,
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const left = 16;
  const width = 178;
  let y = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(pdfSafe(organizationName || 'YBMS Operations'), left, y);
  y += 7;
  doc.setFontSize(12);
  doc.text('Official Incident Record', left, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Generated ${pdfSafe(new Date().toLocaleString())}`, left, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(pdfSafe(`Ticket #${ticket.id}: ${ticket.title || 'Untitled incident'}`), left, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  [
    `Site: ${ticket.site_name || 'Unassigned Site'}`,
    `Unit / Zone: ${ticket.unit_zone || '-'}`,
    `Severity: ${ticket.severity || '-'}`,
    `Status: ${ticket.status || '-'}`,
    `Reported by: ${ticket.created_by || '-'}`,
    `Assigned to: ${assigneeName || 'Unassigned'}`,
    `Opened: ${formatDateTime(ticket.created_at)}`,
  ].forEach((line) => {
    doc.text(pdfSafe(line), left, y);
    y += 5;
  });

  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.text('Initial report', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  y = wrapText(doc, ticket.description || 'No description recorded.', left, y, width, 5);

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.text('Chronological updates', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  if (!updates?.length) {
    doc.text('No timeline updates recorded.', left, y);
    y += 6;
  } else {
    updates.forEach((item) => {
      y = wrapText(
        doc,
        `${formatDateTime(item.created_at)} | ${item.author_email || 'Staff'}: ${item.update_text}`,
        left,
        y,
        width,
        5
      );
      y += 1;
    });
  }

  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.text('Resolution summary', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  y = wrapText(doc, ticket.resolution_summary || 'No resolution summary recorded.', left, y, width, 5);

  y += 4;
  doc.setFont('helvetica', 'bold');
  doc.text('System paper trail', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  if (!auditLogs?.length) {
    doc.text('No system audit events recorded for this ticket.', left, y);
  } else {
    auditLogs.forEach((entry) => {
      y = wrapText(
        doc,
        `${formatDateTime(entry.created_at)} | ${entry.actor_email || 'system'} | ${entry.action}: ${changeSummary(entry.details)}`,
        left,
        y,
        width,
        5
      );
      y += 1;
    });
  }

  doc.save(`YBMS-Incident-Ticket-${ticket.id}.pdf`);
}
