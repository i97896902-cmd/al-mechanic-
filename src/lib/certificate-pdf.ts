import { jsPDF } from 'jspdf';

type Opts = {
  studentName: string;
  certificateTitle: string;
  reason?: string;
  dateStr?: string;
  platformName?: string;
  signerName?: string;
};

/**
 * Generate an elegant landscape A4 certificate as a PDF.
 * Uses jsPDF built-in font (Helvetica) — Arabic renders as glyphs.
 * The student name is drawn as-is; if it contains Arabic characters
 * we fall back to a browser-rendered PNG via a temporary canvas so
 * shaping is preserved.
 */
export async function generateCertificatePdf(opts: Opts): Promise<Blob> {
  const {
    studentName,
    certificateTitle,
    reason = '',
    dateStr = new Date().toLocaleDateString('ar-EG'),
    platformName = 'الميكانيكي — منصة الفيزياء',
    signerName = 'مستر أحمد العطار',
  } = opts;

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  // Background
  doc.setFillColor(248, 250, 252);
  doc.rect(0, 0, W, H, 'F');

  // Outer border (indigo)
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(6);
  doc.rect(24, 24, W - 48, H - 48);
  // Inner border
  doc.setDrawColor(191, 219, 254);
  doc.setLineWidth(1.5);
  doc.rect(40, 40, W - 80, H - 80);

  // Header ribbon
  doc.setFillColor(37, 99, 235);
  doc.rect(40, 40, W - 80, 44, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(platformName, W / 2, 70, { align: 'center' });

  // Render Arabic/rich text as PNG via canvas so shaping is preserved.
  const drawText = (text: string, y: number, size: number, color: string, weight: 'normal' | 'bold' = 'normal') => {
    const canvas = document.createElement('canvas');
    const scale = 3;
    canvas.width = (W - 100) * scale;
    canvas.height = size * 2 * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Cairo","Tajawal","Arial",sans-serif`;
    ctx.fillText(text, (W - 100) / 2, size);
    const data = canvas.toDataURL('image/png');
    doc.addImage(data, 'PNG', 50, y, W - 100, size * 2, undefined, 'FAST');
  };

  // Title
  drawText('شهادة تقدير', 120, 42, '#0f172a', 'bold');
  drawText('تُمنح هذه الشهادة إلى', 200, 20, '#475569', 'normal');
  drawText(studentName, 240, 44, '#1d4ed8', 'bold');

  // Underline for name
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(1);
  doc.line(W / 2 - 160, 302, W / 2 + 160, 302);

  drawText(`تقديراً لحصوله على: ${certificateTitle}`, 320, 22, '#334155', 'bold');
  if (reason) drawText(reason, 360, 16, '#64748b', 'normal');

  // Footer signatures
  drawText(`تاريخ الإصدار: ${dateStr}`, H - 120, 14, '#64748b', 'normal');
  drawText(`توقيع: ${signerName}`, H - 90, 14, '#64748b', 'normal');

  // Small watermark seal circle
  doc.setDrawColor(37, 99, 235);
  doc.setLineWidth(2);
  doc.circle(W - 110, H - 110, 34);
  doc.setFontSize(9);
  doc.setTextColor(37, 99, 235);
  doc.text('ELATTAR', W - 110, H - 108, { align: 'center' });
  doc.text('PHYSICS', W - 110, H - 96, { align: 'center' });

  return doc.output('blob');
}

export async function downloadCertificatePdf(filename: string, opts: Opts) {
  const blob = await generateCertificatePdf(opts);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
