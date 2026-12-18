import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import type { LinkItem } from '../services/api';
import { copyToClipboard, downloadCanvasAsPng } from '../utils/linkHelpers';

interface QrModalProps {
  link: LinkItem | null;
  onClose: () => void;
}

export function QrModal({ link, onClose }: QrModalProps) {
  const [copied, setCopied] = useState(false);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!link) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [link, onClose]);

  if (!link) return null;

  const handleCopy = async () => {
    const ok = await copyToClipboard(link.shortUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const canvas = qrContainerRef.current?.querySelector('canvas') ?? null;
    downloadCanvasAsPng(canvas, `campuslink-${link.shortCode}.png`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="qr-modal-title" className="truncate text-lg font-bold text-slate-900">
              /{link.shortCode}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-600">{link.shortUrl}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR modal"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div
          ref={qrContainerRef}
          className="my-6 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-5"
        >
          <QRCodeCanvas
            value={link.shortUrl}
            size={200}
            level="M"
            marginSize={2}
          />
        </div>

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Link
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}
