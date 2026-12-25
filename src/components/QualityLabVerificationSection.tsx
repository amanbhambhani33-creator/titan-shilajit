import React, { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  ShieldCheck,
  FlaskConical,
  Mountain,
  Calendar,
  Building2,
  Hash,
  ExternalLink,
  AlertCircle,
  ZoomIn,
  X,
  CheckCircle2,
} from 'lucide-react';
import { Product } from '../types';

export interface CoaTestRow {
  group: string;
  parameter: string;
  specification: string;
  result: string;
  method: string;
}

export interface GenuineLabReportInfo {
  slug: string;
  available: boolean;
  fileName: string;
  fileSizeBytes: number;
  updatedAt?: string;
  downloadUrl: string;
  previewUrl: string;
  previewImageUrl?: string;
  reportNumber?: string;
  batchNumber?: string;
  batchSize?: string;
  mfgDate?: string;
  expDate?: string;
  reportDate?: string;
  labName?: string;
  labAddress?: string;
  labPhone?: string;
  labEmail?: string;
  reportType?: string;
  botanicalName?: string;
  specification?: string;
  coaNote?: string;
  remarks?: string;
  title?: string;
  productName?: string;
  testResults?: CoaTestRow[];
}

interface QualityLabVerificationSectionProps {
  product: Product;
}

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const QualityLabVerificationSection: React.FC<QualityLabVerificationSectionProps> = ({ product }) => {
  const [report, setReport] = useState<GenuineLabReportInfo | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isZoomOpen, setIsZoomOpen] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadLabReports = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/lab-reports', { signal: controller.signal });
        if (!res.ok) {
          if (active) setReport(null);
          return;
        }
        const data = await res.json().catch(() => ({}));
        const reportsMap: Record<string, GenuineLabReportInfo> = data?.reports || {};
        const candidateKeys = [
          String(product.slug || '').trim().toLowerCase(),
          String(product.id || '').trim().toLowerCase(),
        ].filter(Boolean);

        let matched: GenuineLabReportInfo | null = null;
        for (const key of candidateKeys) {
          if (reportsMap[key] && reportsMap[key].available) {
            matched = reportsMap[key];
            break;
          }
        }
        if (active) {
          setReport(matched);
        }
      } catch {
        if (active) setReport(null);
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadLabReports();
    return () => {
      active = false;
      controller.abort();
    };
  }, [product.slug, product.id]);

  useEffect(() => {
    if (!isZoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isZoomOpen]);

  const hasGenuinePdf = Boolean(report && report.available && report.downloadUrl);
  const hasPreviewImage = Boolean(report && report.previewImageUrl);

  return (
    <section
      id="quality-lab-verification"
      aria-labelledby="quality-lab-verification-heading"
      className="mb-16 rounded-xl bg-white border border-[#E8E6DE] shadow-xs overflow-hidden"
    >
      {/* Top Editorial Header Strip */}
      <div className="px-5 sm:px-8 py-6 bg-[#F7F5EF] border-b border-[#E8E6DE] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#254735]">
            <FlaskConical className="w-4 h-4 text-[#B89A63]" />
            <span>Batch Transparency &amp; Certificate of Analysis</span>
          </div>
          <h2
            id="quality-lab-verification-heading"
            className="font-serif text-2xl sm:text-3xl font-normal text-[#292D29] leading-tight"
          >
            Quality &amp; Laboratory Verification
          </h2>
          <p className="text-xs sm:text-sm text-[#747970] max-w-2xl leading-relaxed">
            Inspect batch test results and download the Certificate of Analysis (COA) issued for{' '}
            <strong className="text-[#292D29] font-semibold">{product.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg bg-white border border-[#E8E6DE] shrink-0 self-start md:self-auto">
          <ShieldCheck className="w-4 h-4 text-[#254735]" />
          <span className="text-xs font-semibold text-[#292D29] whitespace-nowrap">
            {hasGenuinePdf ? 'COA Report Available' : isLoading ? 'Checking Certificate...' : 'Awaiting Report PDF'}
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Genuine COA Preview Card */}
        <div className="lg:col-span-7 space-y-3">
          <div className="rounded-lg border border-[#E8E6DE] bg-[#F7F5EF] overflow-hidden">
            {/* Document Bar */}
            <div className="px-4 py-3 bg-white border-b border-[#E8E6DE] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-md bg-[#254735]/10 text-[#254735] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#292D29] truncate">
                    {report?.title || `${product.name} — Certificate of Analysis`}
                  </p>
                  <p className="text-[11px] text-[#747970] truncate">
                    {hasGenuinePdf
                      ? `${report?.reportType || 'COA Document'} • ${report?.fileName}${report?.fileSizeBytes ? ` • ${formatFileSize(report.fileSizeBytes)}` : ''}`
                      : 'Official Certificate of Analysis (PDF)'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {hasPreviewImage && (
                  <button
                    type="button"
                    onClick={() => setIsZoomOpen(true)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#254735] hover:underline whitespace-nowrap"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Zoom</span>
                  </button>
                )}
                {hasGenuinePdf && report?.previewUrl && (
                  <a
                    href={report.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#254735] hover:underline whitespace-nowrap"
                  >
                    <span>Open Full PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            {/* Preview Viewport */}
            {isLoading ? (
              <div className="h-[300px] sm:h-[360px] flex flex-col items-center justify-center p-6 text-center bg-[#F7F5EF]">
                <div className="w-9 h-9 rounded-full border-2 border-[#254735] border-t-transparent animate-spin mb-3" />
                <p className="text-xs font-medium text-[#747970]">Checking verified Certificate of Analysis...</p>
              </div>
            ) : hasPreviewImage && report?.previewImageUrl ? (
              <button
                type="button"
                onClick={() => setIsZoomOpen(true)}
                className="block w-full bg-[#EFECE4] p-3 sm:p-4 text-left group cursor-zoom-in"
                aria-label={`Zoom ${product.name} Certificate of Analysis`}
              >
                <img
                  src={report.previewImageUrl}
                  alt={`${product.name} Certificate of Analysis (${report.reportNumber || report.batchNumber || 'COA'})`}
                  loading="lazy"
                  className="w-full max-h-[480px] object-contain mx-auto rounded-md border border-[#E8E6DE] bg-white shadow-xs transition-transform duration-200 group-hover:scale-[1.01]"
                />
                <p className="text-[11px] text-[#747970] text-center mt-2">
                  Tap certificate to zoom full screen
                </p>
              </button>
            ) : hasGenuinePdf && report?.previewUrl ? (
              <div className="bg-[#F7F5EF]">
                <iframe
                  src={`${report.previewUrl}#toolbar=0&navpanes=0`}
                  title={`${product.name} Laboratory Test Certificate Preview`}
                  className="w-full h-[340px] sm:h-[410px] border-0 bg-white"
                />
              </div>
            ) : (
              <div className="p-6 sm:p-10 min-h-[290px] flex flex-col items-center justify-center text-center bg-[#F7F5EF]">
                <div className="w-14 h-14 rounded-xl bg-white border border-[#E8E6DE] flex items-center justify-center text-[#254735] mb-4 shadow-xs">
                  <FileText className="w-7 h-7 text-[#B89A63]" />
                </div>
                <h3 className="font-serif text-lg sm:text-xl text-[#292D29] mb-2">
                  Laboratory Certificate Preview
                </h3>
                <p className="text-xs sm:text-sm text-[#747970] max-w-md leading-relaxed mb-4">
                  The Certificate of Analysis for <strong className="text-[#292D29]">{product.name}</strong> has not been uploaded yet. Once attached, it will appear here for live preview and download.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-white border border-[#E8E6DE] text-[11px] font-semibold text-[#747970]">
                  <AlertCircle className="w-3.5 h-3.5 text-[#B89A63] shrink-0" />
                  <span>Only authentic, business-supplied certificates are displayed here</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Product & Batch Applicability + Download Button */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-5">
          <div className="p-5 sm:p-6 rounded-lg bg-[#F7F5EF] border border-[#E8E6DE] space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#254735] block mb-1">
                Certificate Applicability
              </span>
              <h3 className="font-serif text-xl text-[#292D29] leading-snug">
                {report?.productName || product.name}
              </h3>
              {report?.botanicalName && (
                <p className="text-xs italic text-[#747970] mt-0.5">
                  Botanical Name: {report.botanicalName}
                </p>
              )}
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                <Mountain className="w-4 h-4 text-[#B89A63] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                    Sourcing Altitude
                  </span>
                  <span className="font-semibold text-[#292D29]">{product.elevation}</span>
                </div>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                <FlaskConical className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                    Bioactive Profile
                  </span>
                  <span className="font-semibold text-[#292D29]">{product.fulvicAcidContent}</span>
                </div>
              </div>

              {report?.reportNumber && (
                <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                  <FileText className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                      Analytical Report No.
                    </span>
                    <span className="font-mono font-bold text-[#292D29]">{report.reportNumber}</span>
                  </div>
                </div>
              )}

              {report?.batchNumber && (
                <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                  <Hash className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                      Applicable Batch {report.batchSize ? `(${report.batchSize})` : ''}
                    </span>
                    <span className="font-mono font-bold text-[#292D29]">{report.batchNumber}</span>
                  </div>
                </div>
              )}

              {(report?.mfgDate || report?.reportDate) && (
                <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                  <Calendar className="w-4 h-4 text-[#B89A63] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                      {report.mfgDate && report.expDate ? 'Mfg / Exp Date' : 'Report Date'}
                    </span>
                    <span className="font-semibold text-[#292D29]">
                      {report.mfgDate && report.expDate
                        ? `Mfg: ${report.mfgDate} • Exp: ${report.expDate}`
                        : report.reportDate}
                    </span>
                  </div>
                </div>
              )}

              {report?.labName && (
                <div className="flex items-start gap-2.5 p-3 rounded-md bg-white border border-[#E8E6DE]">
                  <Building2 className="w-4 h-4 text-[#254735] shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#747970] block">
                      Issued By
                    </span>
                    <span className="font-semibold text-[#292D29] block">{report.labName}</span>
                    {report.labAddress && (
                      <span className="text-[11px] text-[#747970] block leading-snug mt-0.5">
                        {report.labAddress}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Download Action Box */}
          <div className="p-5 sm:p-6 rounded-lg bg-white border border-[#E8E6DE] space-y-3">
            {hasGenuinePdf && report ? (
              <>
                <a
                  id="download-lab-report-btn"
                  href={report.downloadUrl}
                  download={`Titan-Shilajit-${report.slug}-Lab-Report.pdf`}
                  className="w-full py-3.5 px-5 rounded-lg bg-[#254735] hover:bg-[#1d392a] text-white font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 shadow-sm transition-colors min-h-[46px]"
                >
                  <FileText className="w-4 h-4 text-[#B89A63] shrink-0" />
                  <span>Download COA Report (PDF)</span>
                  <Download className="w-4 h-4 shrink-0" />
                </a>
                <p className="text-[11px] text-[#747970] text-center leading-relaxed">
                  {report.reportType || 'Certificate of Analysis'} for{' '}
                  <strong className="text-[#292D29]">{product.name}</strong>
                  {report.batchNumber ? ` (Batch ${report.batchNumber})` : ''}.
                </p>
              </>
            ) : (
              <>
                <button
                  id="download-lab-report-btn"
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="w-full py-3.5 px-5 rounded-lg bg-[#E8E6DE] text-[#747970] font-bold text-xs uppercase tracking-[0.16em] flex items-center justify-center gap-2.5 cursor-not-allowed min-h-[46px]"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Download Lab Report</span>
                  <Download className="w-4 h-4 shrink-0" />
                </button>
                <p className="text-[11px] text-[#747970] text-center leading-relaxed">
                  Official certificate PDF download will unlock as soon as the business uploads the verified laboratory PDF for this product.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Structured COA Test Results Table */}
      {hasGenuinePdf && Array.isArray(report?.testResults) && report.testResults.length > 0 && (
        <div className="px-5 sm:px-8 pb-8">
          <div className="rounded-lg border border-[#E8E6DE] overflow-hidden">
            <div className="px-4 py-3 bg-[#F7F5EF] border-b border-[#E8E6DE] flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-[#254735]">
                Reported Test Parameters ({report.reportNumber})
              </h3>
              <span className="text-[11px] text-[#747970]">
                Specification: {report.specification || 'Inhouse'} • Results per {report.labName}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#E8E6DE] text-[10px] uppercase tracking-wider text-[#747970]">
                    <th className="py-2.5 px-4 font-bold">Parameter</th>
                    <th className="py-2.5 px-4 font-bold">Specification</th>
                    <th className="py-2.5 px-4 font-bold">Result</th>
                    <th className="py-2.5 px-4 font-bold">Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E6DE] bg-white">
                  {report.testResults.map((row, idx) => {
                    const prevGroup = idx > 0 ? report.testResults![idx - 1].group : null;
                    const showGroup = row.group !== prevGroup;
                    return (
                      <React.Fragment key={`${row.group}-${row.parameter}`}>
                        {showGroup && (
                          <tr className="bg-[#F7F5EF]/70">
                            <td
                              colSpan={4}
                              className="py-1.5 px-4 text-[10px] font-bold uppercase tracking-widest text-[#254735]"
                            >
                              {row.group}
                            </td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-2.5 px-4 font-medium text-[#292D29]">{row.parameter}</td>
                          <td className="py-2.5 px-4 text-[#747970]">{row.specification}</td>
                          <td className="py-2.5 px-4 font-semibold text-[#254735] whitespace-nowrap">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#254735] shrink-0" />
                              {row.result}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-[#747970] whitespace-nowrap">
                            {row.method}
                          </td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {(report.coaNote || report.remarks) && (
              <div className="px-4 py-3 bg-[#F7F5EF] border-t border-[#E8E6DE] text-[11px] text-[#747970] space-y-1">
                {report.coaNote && (
                  <p>
                    <strong className="text-[#292D29]">Note:</strong> {report.coaNote}
                  </p>
                )}
                {report.remarks && (
                  <p>
                    <strong className="text-[#292D29]">Remarks:</strong> {report.remarks}{' '}
                    Testing results reflect the in-house Certificate of Analysis issued by {report.labName || 'the manufacturer'}.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Certificate Lightbox Modal */}
      {isZoomOpen && report?.previewImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} Certificate of Analysis Full Preview`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setIsZoomOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[92vh] bg-white rounded-xl overflow-hidden shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#F7F5EF] border-b border-[#E8E6DE] flex items-center justify-between gap-3">
              <p className="text-xs font-bold text-[#292D29] truncate">
                {report.title || product.name} {report.reportNumber ? `• ${report.reportNumber}` : ''}
              </p>
              <button
                type="button"
                onClick={() => setIsZoomOpen(false)}
                className="p-1.5 rounded-md hover:bg-[#E8E6DE] text-[#292D29] transition-colors"
                aria-label="Close certificate preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-auto bg-[#EFECE4] p-3 flex-1">
              <img
                src={report.previewImageUrl}
                alt={`${product.name} Certificate of Analysis Full View`}
                className="w-full h-auto max-w-3xl mx-auto rounded border border-[#E8E6DE] bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
