import { useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  MousePointerClick,
  QrCode,
  Trash2,
} from 'lucide-react';
import type { LinkItem } from '../services/api';
import {
  copyToClipboard,
  formatDateTime,
  formatShortDate,
  isLinkExpired,
} from '../utils/linkHelpers';

interface LinkCardProps {
  link: LinkItem;
  onOpenQr: (link: LinkItem) => void;
  onRequestDelete: (link: LinkItem) => void;
}

export function LinkCard({ link, onOpenQr, onRequestDelete }: LinkCardProps) {
  const [copied, setCopied] = useState(false);
  const expired = isLinkExpired(link.expiresAt);

  const handleCopy = async () => {
    const ok = await copyToClipboard(link.shortUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-slate-900">
              /{link.shortCode}
            </h3>
            <p className="mt-0.5 truncate text-xs font-medium text-emerald-700">
              {link.shortUrl}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              expired
                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
            }`}
          >
            {expired ? 'Expired' : 'Active'}
          </span>
        </div>

        <p
          title={link.originalUrl}
          className="mt-3 truncate text-sm text-slate-600"
        >
          {link.originalUrl}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <MousePointerClick className="h-3.5 w-3.5 text-slate-400" />
              Clicks
            </span>
            <span className="font-semibold text-slate-900">{link.clicks}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Created</span>
            <span>{formatShortDate(link.createdAt)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Expires
            </span>
            <span>{link.expiresAt ? formatDateTime(link.expiresAt) : 'No expiry'}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy short URL for ${link.shortCode}`}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </>
          )}
        </button>

        <a
          href={link.shortUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${link.shortCode}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open
        </a>

        <button
          type="button"
          onClick={() => onOpenQr(link)}
          aria-label={`Show QR code for ${link.shortCode}`}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
        >
          <QrCode className="h-3.5 w-3.5" />
          QR
        </button>

        <button
          type="button"
          onClick={() => onRequestDelete(link)}
          aria-label={`Delete ${link.shortCode}`}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </article>
  );
}
