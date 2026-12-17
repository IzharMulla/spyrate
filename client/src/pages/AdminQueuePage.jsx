import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { apiRequest } from '../lib/api.js';

export function AdminQueuePage() {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState({});
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest(`/api/admin/reports?status=${statusFilter}`)
      .then((data) => setReports(data.reports || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  async function handleDecision(reportId, decision) {
    setBusyId(reportId);
    try {
      await apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision,
          moderationNote: notesById[reportId] || '',
        }),
      });
      setReports((prev) => prev.filter((item) => item._id !== reportId));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#C1DCDC] p-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1E1E1E]">Moderator Review Queue</h1>
          <p className="mt-1 text-xs text-[#1E1E1E]/70">
            Verifying a report triggers deterministic risk recalculation &amp; Trust Brief refresh.
          </p>
        </div>

        <div className="flex gap-2">
          {['pending', 'verified', 'rejected'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-[#1E1E1E] text-white'
                  : 'bg-white text-[#1E1E1E] hover:bg-white/80'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="mt-8 text-sm text-[#1E1E1E]/55">Loading moderation queue...</p>
      ) : reports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#1E1E1E]/20 p-10 text-center text-sm text-[#1E1E1E]/55">
          No {statusFilter} reports in queue.
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {reports.map((rep) => (
            <div
              key={rep._id}
              className="rounded-2xl border border-[#1E1E1E]/10 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Link
                    to={`/sellers/${rep.seller?._id}`}
                    className="text-base font-bold text-[#1E1E1E] underline decoration-[#C1DCDC] decoration-2 underline-offset-4 hover:opacity-80"
                  >
                    {rep.seller?.businessName || 'Unknown Seller'}
                  </Link>
                  <span className="ml-2 text-xs text-[#1E1E1E]/55">
                    ({rep.seller?.platform} • {rep.seller?.handle || rep.seller?.phone})
                  </span>
                </div>
                <span className="rounded-md bg-[#C1DCDC]/60 px-2.5 py-0.5 text-xs font-medium text-[#1E1E1E]">
                  {rep.category.replaceAll('_', ' ')} • Rs. {rep.amountLost || 0}
                </span>
              </div>

              <p className="mt-2.5 text-sm text-[#1E1E1E]">{rep.description}</p>
              <p className="mt-1 text-xs text-[#1E1E1E]/55">
                Submitted by: {rep.reporter?.name} ({rep.reporter?.email})
              </p>

              {rep.evidenceUrls?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {rep.evidenceUrls.map((url, idx) => (
                    <a key={idx} href={url} target="_blank" rel="noreferrer">
                      <img
                        src={url}
                        alt="Evidence"
                        className="h-20 w-20 rounded-xl border border-[#1E1E1E]/15 object-cover"
                      />
                    </a>
                  ))}
                </div>
              )}

              {statusFilter === 'pending' && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#1E1E1E]/10 pt-3">
                  <input
                    type="text"
                    placeholder="Optional moderation note..."
                    value={notesById[rep._id] || ''}
                    onChange={(e) =>
                      setNotesById({ ...notesById, [rep._id]: e.target.value })
                    }
                    className="flex-1 rounded-lg border border-[#1E1E1E]/15 bg-[#F7F9F9] px-3 py-1.5 text-xs text-[#1E1E1E]"
                  />
                  <button
                    disabled={busyId === rep._id}
                    onClick={() => handleDecision(rep._id, 'verified')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" /> Verify
                  </button>
                  <button
                    disabled={busyId === rep._id}
                    onClick={() => handleDecision(rep._id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
