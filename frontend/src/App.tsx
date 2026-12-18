import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Link2,
  QrCode,
  RefreshCw,
  Search,
  Tag,
  X,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { LinkCard } from './components/LinkCard';
import { LinkForm } from './components/LinkForm';
import { QrModal } from './components/QrModal';
import { StatsCards } from './components/StatsCards';
import {
  deleteLink,
  getLinks,
  getStats,
  type LinkItem,
  type StatsData,
} from './services/api';
import {
  copyToClipboard,
  downloadCanvasAsPng,
  formatDateTime,
  isLinkExpired,
} from './utils/linkHelpers';

type FilterStatus = 'all' | 'active' | 'expired';
type SortOption = 'newest' | 'clicks';

const INITIAL_STATS: StatsData = {
  totalLinks: 0,
  totalClicks: 0,
  activeLinks: 0,
  expiredLinks: 0,
};

const HERO_FEATURES = [
  { label: 'Custom alias', icon: Tag },
  { label: 'QR code', icon: QrCode },
  { label: 'Click tracking', icon: BarChart3 },
  { label: 'Expiry control', icon: Clock },
];

function App() {
  const [links, setLinks] = useState<LinkItem[]>([]);
  const [stats, setStats] = useState<StatsData>(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [createdLink, setCreatedLink] = useState<LinkItem | null>(null);
  const [copiedCreated, setCopiedCreated] = useState(false);
  const createdQrRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [qrLink, setQrLink] = useState<LinkItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LinkItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const loadDashboard = async (isBackgroundRefresh = false) => {
    if (isBackgroundRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError('');

    try {
      const [fetchedLinks, fetchedStats] = await Promise.all([
        getLinks(),
        getStats(),
      ]);
      setLinks(fetchedLinks);
      setStats(fetchedStats);

      // Keep the result card synced if it still exists in the list.
      setCreatedLink((prev) => {
        if (!prev) return null;
        return fetchedLinks.find((item) => item.id === prev.id) ?? prev;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Backend is not reachable. Start the backend server and try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const [fetchedLinks, fetchedStats] = await Promise.all([
          getLinks(),
          getStats(),
        ]);
        if (!active) return;
        setLinks(fetchedLinks);
        setStats(fetchedStats);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Backend is not reachable. Start the backend server and try again.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, []);

  const handleCreated = async (newLink: LinkItem) => {
    setCreatedLink(newLink);
    setCopiedCreated(false);
    await loadDashboard(true);
  };

  const handleCopyCreated = async () => {
    if (!createdLink) return;
    const ok = await copyToClipboard(createdLink.shortUrl);
    if (ok) {
      setCopiedCreated(true);
      window.setTimeout(() => setCopiedCreated(false), 1800);
    }
  };

  const handleDownloadCreatedQr = () => {
    if (!createdLink) return;
    const canvas = createdQrRef.current?.querySelector('canvas') ?? null;
    downloadCanvasAsPng(canvas, `campuslink-${createdLink.shortCode}.png`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError('');

    try {
      const deletedId = deleteTarget.id;
      await deleteLink(deletedId);
      setDeleteTarget(null);
      setCreatedLink((prev) => (prev?.id === deletedId ? null : prev));
      await loadDashboard(true);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Failed to delete link.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredLinks = links
    .filter((link) => {
      const expired = isLinkExpired(link.expiresAt);
      if (filterStatus === 'active' && expired) return false;
      if (filterStatus === 'expired' && !expired) return false;

      if (!normalizedQuery) return true;
      return (
        link.shortCode.toLowerCase().includes(normalizedQuery) ||
        link.originalUrl.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'clicks') {
        return b.clicks - a.clicks;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Link2 className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                CampusLink
              </span>
              <span className="block text-xs text-slate-500">
                Smart links for campus sharing
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span className="hidden sm:inline">Azure Cosmos DB Connected</span>
            <span className="sm:hidden">Cosmos DB</span>
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero Section */}
        <section className="max-w-3xl space-y-4">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Share campus links without the long URL mess.
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            Create short links with custom names, QR codes, expiry dates and click
            tracking for notes, timetables, events and placements.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            {HERO_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <span
                  key={feature.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs"
                >
                  <Icon className="h-3.5 w-3.5 text-emerald-600" />
                  {feature.label}
                </span>
              );
            })}
          </div>
        </section>

        {/* Create Link Form */}
        <LinkForm onCreated={handleCreated} />

        {/* Created Link Result Card */}
        {createdLink && (
          <section
            aria-label="Created short link"
            className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0 flex-1 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    Link Ready
                  </span>
                  <span className="text-xs text-slate-500">
                    Alias: <strong className="text-slate-800">/{createdLink.shortCode}</strong>
                  </span>
                </div>

                <div>
                  <p className="break-all text-lg font-bold text-slate-900 sm:text-xl">
                    {createdLink.shortUrl}
                  </p>
                  <p
                    title={createdLink.originalUrl}
                    className="mt-1 truncate text-sm text-slate-600"
                  >
                    {createdLink.originalUrl}
                  </p>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                  <span>
                    Clicks: <strong className="text-slate-900">{createdLink.clicks}</strong>
                  </span>
                  <span>
                    Expiry:{' '}
                    <strong className="text-slate-900">
                      {createdLink.expiresAt
                        ? isLinkExpired(createdLink.expiresAt)
                          ? `Expired (${formatDateTime(createdLink.expiresAt)})`
                          : formatDateTime(createdLink.expiresAt)
                        : 'No expiry'}
                    </strong>
                  </span>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCopyCreated}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
                  >
                    {copiedCreated ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy URL
                      </>
                    )}
                  </button>

                  <a
                    href={createdLink.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open
                  </a>

                  <button
                    type="button"
                    onClick={handleDownloadCreatedQr}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <Download className="h-4 w-4" />
                    Download QR PNG
                  </button>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-center">
                <div
                  ref={createdQrRef}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3"
                >
                  <QRCodeCanvas
                    value={createdLink.shortUrl}
                    size={136}
                    level="M"
                    marginSize={2}
                  />
                </div>
                <span className="mt-1.5 text-xs text-slate-500">Scan to open</span>
              </div>
            </div>
          </section>
        )}

        {/* Stats Section */}
        <StatsCards stats={stats} loading={loading} />

        {/* Dashboard Section */}
        <section aria-label="Links dashboard" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Your Links
            </h2>

            <button
              type="button"
              onClick={() => void loadDashboard(true)}
              disabled={refreshing || loading}
              className="inline-flex items-center justify-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-600' : ''}`}
              />
              Refresh
            </button>
          </div>

          {/* Search, Filter, and Sort Controls */}
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by alias, short code, or original URL..."
                aria-label="Search links"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/15 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div
                role="group"
                aria-label="Filter links by status"
                className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1"
              >
                {(['all', 'active', 'expired'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setFilterStatus(status)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium capitalize transition ${
                      filterStatus === status
                        ? 'bg-emerald-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort links"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-600 focus:outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="clicks">Most clicks</option>
              </select>
            </div>
          </div>

          {/* Loading / Error / Empty / Grid States */}
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <RefreshCw className="mx-auto h-6 w-6 animate-spin text-emerald-600" />
              <p className="mt-2 text-sm text-slate-600">Loading your campus links...</p>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
              <AlertTriangle className="mx-auto h-8 w-8 text-rose-500" />
              <p className="mt-2 text-sm font-medium text-slate-900">{error}</p>
              <button
                type="button"
                onClick={() => void loadDashboard(false)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
              >
                <RefreshCw className="h-4 w-4" />
                Retry
              </button>
            </div>
          ) : links.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Link2 className="mx-auto h-8 w-8 text-slate-400" />
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                No links created yet
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Paste a long campus URL above to create your first short link and QR code.
              </p>
            </div>
          ) : filteredLinks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <Search className="mx-auto h-7 w-7 text-slate-400" />
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                No matching links
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Try clearing your search term or switching the status filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredLinks.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  onOpenQr={setQrLink}
                  onRequestDelete={(item) => {
                    setDeleteError('');
                    setDeleteTarget(item);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* QR Code Modal */}
      {qrLink && (
        <QrModal
          key={qrLink.id}
          link={qrLink}
          onClose={() => setQrLink(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          onClick={() => !deleting && setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="delete-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Delete short link?
              </h2>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                aria-label="Close delete confirmation"
                className="rounded-xl p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to delete{' '}
              <strong className="text-slate-900">/{deleteTarget.shortCode}</strong>?
              This action cannot be undone and the short link will stop redirecting.
            </p>

            {deleteError && (
              <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
