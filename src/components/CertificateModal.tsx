import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { Award, Download, X, Loader2, FileText } from 'lucide-react';

export type CertificatePayload = {
  id: string;
  serial: string;
  title: string;
  reason: string;
  color: string;
  studentName: string;
  awardedAt: string; // ISO
};

export default function CertificateModal({ cert, onClose }: { cert: CertificatePayload; onClose: () => void }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState<null | 'png' | 'pdf'>(null);

  const capture = async () => {
    if (!cardRef.current) return null;
    return html2canvas(cardRef.current, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
  };

  const downloadPng = async () => {
    setDownloading('png');
    try {
      const canvas = await capture();
      if (!canvas) return;
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `${cert.serial}-${cert.studentName}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(null);
    }
  };

  const downloadPdf = async () => {
    setDownloading('pdf');
    try {
      const canvas = await capture();
      if (!canvas) return;
      const img = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const ratio = canvas.width / canvas.height;
      let w = pageW - 40; let h = w / ratio;
      if (h > pageH - 40) { h = pageH - 40; w = h * ratio; }
      pdf.addImage(img, 'PNG', (pageW - w) / 2, (pageH - h) / 2, w, h);
      pdf.save(`${cert.serial}-${cert.studentName}.pdf`);
    } finally {
      setDownloading(null);
    }
  };

  const dateStr = new Date(cert.awardedAt).toLocaleDateString('ar-EG', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h3 className="text-white font-display font-bold text-lg">شهادتك</h3>
          <div className="flex items-center gap-2 flex-wrap">
            <button onClick={downloadPdf} disabled={downloading !== null} className="btn-primary px-4 py-2 text-sm">
              {downloading === 'pdf' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              {downloading === 'pdf' ? 'جاري...' : 'تحميل PDF'}
            </button>
            <button onClick={downloadPng} disabled={downloading !== null} className="btn-secondary px-4 py-2 text-sm">
              {downloading === 'png' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {downloading === 'png' ? 'جاري...' : 'تحميل PNG'}
            </button>
            <button onClick={onClose} className="w-9 h-9 rounded-xl bg-white/10 text-white hover:bg-white/20 flex items-center justify-center">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* The certificate — kept as inline styles so html2canvas rasterizes it consistently */}
        <div
          ref={cardRef}
          dir="rtl"
          style={{
            aspectRatio: '1.414 / 1',
            background: '#ffffff',
            padding: '48px',
            border: `10px solid ${cert.color}`,
            borderRadius: 24,
            fontFamily: '"Sora","Manrope",system-ui,sans-serif',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
          }}
        >
          {/* Corner ribbons */}
          <div style={{ position: 'absolute', inset: 12, border: `2px solid ${cert.color}`, borderRadius: 16, pointerEvents: 'none', opacity: 0.35 }} />
          <div style={{ position: 'absolute', top: -60, left: -60, width: 180, height: 180, background: cert.color, opacity: 0.08, borderRadius: '50%' }} />
          <div style={{ position: 'absolute', bottom: -80, right: -80, width: 220, height: 220, background: cert.color, opacity: 0.08, borderRadius: '50%' }} />

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'space-between', textAlign: 'center', position: 'relative' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 64, height: 64, borderRadius: 16, background: cert.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 900, fontSize: 28, boxShadow: `0 8px 20px ${cert.color}55` }}>
                ⚛
              </div>
              <div style={{ fontSize: 14, letterSpacing: 4, color: '#64748b', fontWeight: 700 }}>منصة الميكانيكي</div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>مستر أحمد العطار — الفيزياء</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: 20, color: '#475569', fontWeight: 600 }}>شهادة تقدير</div>
              <div style={{ fontSize: 36, fontWeight: 900, color: cert.color }}>{cert.title}</div>
              <div style={{ fontSize: 15, color: '#64748b' }}>تُمنح هذه الشهادة إلى</div>
              <div style={{ fontSize: 32, fontWeight: 800, color: '#0f172a', borderBottom: `3px solid ${cert.color}`, paddingBottom: 6, minWidth: 320 }}>
                {cert.studentName}
              </div>
              <div style={{ fontSize: 15, color: '#475569', maxWidth: 640, lineHeight: 1.7 }}>
                {cert.reason}
              </div>
            </div>

            <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 12, color: '#64748b' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>الرقم التسلسلي</div>
                <div style={{ fontFamily: 'monospace', direction: 'ltr' }}>{cert.serial}</div>
              </div>
              <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{ width: 180, borderTop: '2px solid #cbd5e1', paddingTop: 6, fontWeight: 700, color: '#0f172a' }}>
                  مستر أحمد العطار
                </div>
                <div style={{ fontSize: 11 }}>مؤسس المنصة</div>
              </div>
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontWeight: 700, color: '#0f172a' }}>تاريخ الإصدار</div>
                <div>{dateStr}</div>
              </div>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-white/60 mt-3 flex items-center justify-center gap-1.5">
          <Award className="w-3.5 h-3.5" /> شهادة رقمية موثّقة من منصة الميكانيكي
        </p>
      </div>
    </div>
  );
}
