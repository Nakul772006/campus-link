import { type FormEvent, useState } from 'react';
import { AlertCircle, CalendarClock, Link as LinkIcon, Sparkles, X } from 'lucide-react';
import { API_BASE_URL, createLink, type LinkItem } from '../services/api';

interface LinkFormProps {
  onCreated: (link: LinkItem) => Promise<void> | void;
}

const ALIAS_SUGGESTIONS = ['notes', 'timetable', 'placement', 'fest', 'assignment'];
const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,30}$/;

function getHostPrefix(): string {
  return API_BASE_URL.replace(/^https?:\/\//, '');
}

function getMinDateTimeLocal(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}

export function LinkForm({ onCreated }: LinkFormProps) {
  const [originalUrl, setOriginalUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const hostPrefix = getHostPrefix();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const rawUrl = originalUrl.trim();
    if (!rawUrl) {
      setError('Please enter a URL to shorten.');
      return;
    }

    // Add https:// automatically when the user omits a protocol scheme.
    const candidateUrl = rawUrl.includes('://') ? rawUrl : `https://${rawUrl}`;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(candidateUrl);
    } catch {
      setError('Please enter a valid web URL.');
      return;
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      setError('Only http:// and https:// URLs are allowed.');
      return;
    }

    const trimmedAlias = customAlias.trim().toLowerCase();
    if (trimmedAlias && !ALIAS_REGEX.test(trimmedAlias)) {
      setError(
        'Custom alias must be 3 to 30 characters using only letters, numbers, hyphens, and underscores.'
      );
      return;
    }

    let expiryIso: string | undefined;
    if (expiresAt) {
      const parsedExpiry = new Date(expiresAt);
      if (Number.isNaN(parsedExpiry.getTime()) || parsedExpiry.getTime() <= Date.now()) {
        setError('Expiry date must be in the future.');
        return;
      }
      expiryIso = parsedExpiry.toISOString();
    }

    setSubmitting(true);
    try {
      const created = await createLink({
        originalUrl: candidateUrl,
        ...(trimmedAlias ? { customAlias: trimmedAlias } : {}),
        ...(expiryIso ? { expiresAt: expiryIso } : {}),
      });

      setOriginalUrl('');
      setCustomAlias('');
      setExpiresAt('');
      await onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create short link.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <div>
          <label
            htmlFor="originalUrl"
            className="mb-1.5 block text-sm font-medium text-slate-900"
          >
            Long URL <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <LinkIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="originalUrl"
              type="url"
              required
              value={originalUrl}
              onChange={(e) => setOriginalUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 focus:outline-none"
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Missing <span className="font-mono">https://</span> will be added automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <label
              htmlFor="customAlias"
              className="mb-1.5 block text-sm font-medium text-slate-900"
            >
              Custom alias <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50/60 focus-within:border-emerald-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-600/15">
              <span className="flex shrink-0 items-center border-r border-slate-200 bg-slate-100 px-3 text-xs font-medium text-slate-500">
                {hostPrefix}/
              </span>
              <input
                id="customAlias"
                type="text"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                placeholder="cs-notes-sem4"
                maxLength={30}
                className="w-full min-w-0 bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                <Sparkles className="h-3 w-3 text-emerald-600" />
                Quick:
              </span>
              {ALIAS_SUGGESTIONS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setCustomAlias(chip)}
                  className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="expiresAt"
              className="mb-1.5 block text-sm font-medium text-slate-900"
            >
              Expiry date &amp; time{' '}
              <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <CalendarClock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="expiresAt"
                  type="datetime-local"
                  value={expiresAt}
                  min={getMinDateTimeLocal()}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-3 pl-10 text-sm text-slate-900 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 focus:outline-none"
                />
              </div>
              {expiresAt && (
                <button
                  type="button"
                  onClick={() => setExpiresAt('')}
                  aria-label="Clear expiry date"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Leave empty to keep the link active indefinitely.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:ring-2 focus:ring-emerald-600/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            {submitting ? 'Creating...' : 'Create Short Link'}
          </button>
        </div>
      </form>
    </section>
  );
}
