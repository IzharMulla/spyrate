import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles, Upload, ShieldAlert, Quote } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';

export function SellerProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Report submission form state
  const [type, setType] = useState('scam_report');
  const [category, setCategory] = useState('non_delivery');
  const [amountLost, setAmountLost] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState({ type: '', text: '' });

  useEffect(() => {
    setLoading(true);
    apiRequest(`/api/sellers/${id}`)
      .then((data) => setProfile(data))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleReportSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setSubmitStatus({ type: '', text: '' });

    try {
      const formData = new FormData();
      formData.append('type', type);
      formData.append(
        'category',
        type === 'positive_review' ? 'genuine_experience' : category
      );
      formData.append('amountLost', type === 'positive_review' ? '0' : amountLost || '0');
      formData.append('description', description);
      for (const file of files) {
        formData.append('evidence', file);
      }

      const res = await apiRequest(`/api/sellers/${id}/reports`, {
        method: 'POST',
        body: formData,
      });

      setSubmitStatus({
        type: 'success',
        text: res.message || 'Submitted! A moderator will verify it shortly.',
      });
      setDescription('');
      setAmountLost('');
      setFiles([]);
    } catch (err) {
      setSubmitStatus({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-8 text-sm text-[#1E1E1E]/60">
        Loading seller intelligence...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-6xl p-8">
        <p className="text-sm text-rose-700">{error || 'Seller not found'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-[#1E1E1E] underline">
          Back to search
        </Link>
      </div>
    );
  }

  const { seller, reports, analytics } = profile;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-6 py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E1E1E]/60 hover:text-[#1E1E1E]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Lookup
      </Link>

      {/* Seller Overview Card */}
      <div className="rounded-3xl border border-[#1E1E1E]/10 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#C1DCDC] px-2.5 py-0.5 text-xs font-semibold uppercase text-[#1E1E1E]">
                {seller.platform}
              </span>
              <span className="text-xs font-medium capitalize text-[#1E1E1E]/55">
                {seller.category.replaceAll('_', ' ')}
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-[#1E1E1E] sm:text-3xl">
              {seller.businessName}
            </h1>
            <p className="mt-1 text-sm text-[#1E1E1E]/60">
              {seller.handle && <span>{seller.handle}</span>}
              {seller.handle && seller.phone && <span> • </span>}
              {seller.phone && <span>{seller.phone}</span>}
            </p>
          </div>

          <div className="w-full sm:w-60">
            <RiskBadge riskLevel={seller.riskLevel} riskScore={seller.riskScore} showMeter />
            <p className="mt-2 text-xs text-[#1E1E1E]/55">
              {seller.verifiedReportCount} verified report(s) • {seller.positiveReviewCount} positive
            </p>
          </div>
        </div>

        {/* Soft Mint Trust Intelligence Brief */}
        <div className="mt-6 rounded-2xl bg-[#C1DCDC] p-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E1E1E]">
              <Sparkles className="h-3.5 w-3.5" /> Trust Intelligence Brief
            </span>
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-[#1E1E1E]/75">
              Engine: {seller.aiSummary?.source || 'pending'}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-[#1E1E1E]">
            {seller.aiSummary?.summary || 'No verified activity summarized yet.'}
          </p>
          {seller.aiSummary?.redFlags?.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {seller.aiSummary.redFlags.map((flag, idx) => (
                <li
                  key={idx}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[#1E1E1E]"
                >
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* MongoDB Aggregation Summary */}
        {analytics?.categoryBreakdown?.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            <div className="rounded-lg border border-[#1E1E1E]/10 bg-[#F7F9F9] px-3 py-2 text-xs">
              <span className="text-[#1E1E1E]/60">Reported Loss: </span>
              <span className="font-semibold text-rose-700">
                Rs. {Number(analytics.totalLoss || 0).toLocaleString('en-IN')}
              </span>
            </div>
            {analytics.categoryBreakdown.map((item) => (
              <div
                key={item._id}
                className="rounded-lg border border-[#1E1E1E]/10 bg-[#F7F9F9] px-3 py-2 text-xs text-[#1E1E1E]/80"
              >
                {item._id.replaceAll('_', ' ')}: <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reports Feed + Submission Form */}
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-xl font-bold text-[#1E1E1E]">
            Verified Community Reports ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1E1E1E]/20 p-8 text-sm text-[#1E1E1E]/60">
              No verified reports yet for this seller.
            </div>
          ) : (
            reports.map((rep) => (
              <article
                key={rep._id}
                className="rounded-2xl bg-[#C1DCDC]/45 p-6"
              >
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold ${
                      rep.type === 'positive_review'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {rep.category.replaceAll('_', ' ')}
                  </span>
                  <span className="font-medium text-[#1E1E1E]/70">
                    {rep.amountLost > 0 ? `Lost Rs. ${rep.amountLost}` : 'Verified'}
                  </span>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#1E1E1E]">
                  {rep.description}
                </p>

                {rep.evidenceUrls?.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {rep.evidenceUrls.map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noreferrer">
                        <img
                          src={url}
                          alt="Report evidence"
                          className="h-20 w-20 rounded-xl border border-[#1E1E1E]/15 bg-white object-cover"
                        />
                      </a>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center gap-2 text-xs text-[#1E1E1E]/60">
                  <Quote className="h-4 w-4 text-[#1E1E1E]" />
                  <span className="font-semibold text-[#1E1E1E]">
                    {rep.reporter?.name || 'Community member'}
                  </span>
                  <span>• {new Date(rep.createdAt).toLocaleDateString()}</span>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Submit Report Form */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#1E1E1E]/10 bg-white p-6">
            <h2 className="text-lg font-bold text-[#1E1E1E]">Submit Report or Review</h2>
            <p className="mt-1 text-xs text-[#1E1E1E]/55">
              Submissions enter the moderation queue before affecting the seller&apos;s score.
            </p>

            {!user ? (
              <div className="mt-4 rounded-xl bg-[#C1DCDC]/45 p-5 text-sm">
                <p className="text-[#1E1E1E]/80">
                  Log in to submit a report with screenshot evidence.
                </p>
                <Link
                  to="/login"
                  className="mt-3 inline-block rounded-lg bg-[#1E1E1E] px-4 py-2 text-xs font-semibold text-white"
                >
                  Login to Report
                </Link>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('scam_report')}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      type === 'scam_report'
                        ? 'border-rose-300 bg-rose-50 text-rose-800'
                        : 'border-[#1E1E1E]/15 text-[#1E1E1E]/60'
                    }`}
                  >
                    Scam Report
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('positive_review')}
                    className={`rounded-lg border py-2 text-xs font-semibold transition ${
                      type === 'positive_review'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                        : 'border-[#1E1E1E]/15 text-[#1E1E1E]/60'
                    }`}
                  >
                    Positive Review
                  </button>
                </div>

                {type === 'scam_report' && (
                  <>
                    <div>
                      <label className="text-xs font-medium text-[#1E1E1E]/75">
                        Issue Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                      >
                        <option value="non_delivery">Non-delivery after payment</option>
                        <option value="blocked_after_payment">Blocked after payment</option>
                        <option value="fake_tracking">Fake tracking number</option>
                        <option value="fake_product">Counterfeit / wrong item</option>
                        <option value="impersonation">Impersonation scam</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-[#1E1E1E]/75">
                        Amount Lost (INR)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={amountLost}
                        onChange={(e) => setAmountLost(e.target.value)}
                        placeholder="0"
                        className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="text-xs font-medium text-[#1E1E1E]/75">
                    What happened? (min 15 chars)
                  </label>
                  <textarea
                    required
                    minLength={15}
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Share order date, payment method, and communication details..."
                    className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                  />
                </div>

                <div>
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#1E1E1E]/25 bg-[#F7F9F9] p-3 text-xs font-medium text-[#1E1E1E]/75 hover:border-[#1E1E1E]">
                    <Upload className="h-4 w-4" />
                    <span>
                      {files.length > 0
                        ? `${files.length} screenshot(s) selected`
                        : 'Attach screenshot evidence (up to 3)'}
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 3))}
                    />
                  </label>
                </div>

                {submitStatus.text && (
                  <div
                    className={`rounded-lg p-2.5 text-xs ${
                      submitStatus.type === 'success'
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border border-rose-200 bg-rose-50 text-rose-800'
                    }`}
                  >
                    {submitStatus.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#1E1E1E] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1E1E1E]/90 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit for Verification'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
