import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  FileSearch,
  MessageSquareWarning,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useDebouncedValue } from '../hooks/useDebouncedValue.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RiskBadge } from '../components/RiskBadge.jsx';

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 300);
  const [platform, setPlatform] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // High-risk hero carousel state
  const [highRiskSellers, setHighRiskSellers] = useState([]);
  const [carouselIdx, setCarouselIdx] = useState(0);

  // Add Seller modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [formState, setFormState] = useState({
    businessName: '',
    platform: 'instagram',
    handle: '',
    phone: '',
    category: 'fashion',
  });
  const [createError, setCreateError] = useState('');
  const [existingSellerId, setExistingSellerId] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    params.set('limit', '60');
    if (debouncedQuery.trim()) params.set('q', debouncedQuery.trim());
    if (platform) params.set('platform', platform);
    if (riskLevel) params.set('riskLevel', riskLevel);

    apiRequest(`/api/sellers/search?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((data) => setSellers(data.sellers || []))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, platform, riskLevel]);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest('/api/sellers/search?riskLevel=HIGH&limit=50', {
      signal: controller.signal,
    })
      .then((data) => {
        setHighRiskSellers(data.sellers || []);
        setCarouselIdx(0);
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (highRiskSellers.length <= 1) return undefined;
    const timer = setInterval(() => {
      setCarouselIdx((prev) => (prev + 1) % highRiskSellers.length);
    }, 2800);
    return () => clearInterval(timer);
  }, [highRiskSellers.length, carouselIdx]);

  function showPrevHighRisk() {
    if (highRiskSellers.length === 0) return;
    setCarouselIdx((prev) => (prev - 1 + highRiskSellers.length) % highRiskSellers.length);
  }

  function showNextHighRisk() {
    if (highRiskSellers.length === 0) return;
    setCarouselIdx((prev) => (prev + 1) % highRiskSellers.length);
  }

  async function handleCreateSeller(e) {
    e.preventDefault();
    setCreateError('');
    setExistingSellerId('');
    setCreating(true);
    try {
      const data = await apiRequest('/api/sellers', {
        method: 'POST',
        body: JSON.stringify(formState),
      });
      setShowAddModal(false);
      navigate(`/sellers/${data.seller._id}`);
    } catch (err) {
      setCreateError(err.message);
      if (err.details?.existingSellerId) {
        setExistingSellerId(err.details.existingSellerId);
      }
    } finally {
      setCreating(false);
    }
  }

  const totalVerifiedReports = sellers.reduce(
    (sum, s) => sum + (s.verifiedReportCount || 0),
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-6 pb-8 pt-2">
      {/* GREENMIND-inspired Mint Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#C1DCDC] px-6 py-10 sm:px-12 sm:py-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-[#1E1E1E] sm:text-5xl">
              Verify Social Sellers
              <br />
              Before You Pay
            </h1>

            {/* 2-Column Stat Bar with vertical divider */}
            <div className="mt-7 flex items-center gap-8">
              <div className="border-r border-[#1E1E1E]/70 pr-8">
                <p className="text-2xl font-semibold text-[#1E1E1E] sm:text-3xl">
                  {sellers.length}+
                </p>
                <p className="text-xs font-medium text-[#1E1E1E]/75 sm:text-sm">
                  Indexed Sellers
                </p>
              </div>
              <div>
                <p className="text-2xl font-semibold text-[#1E1E1E] sm:text-3xl">
                  {totalVerifiedReports}+
                </p>
                <p className="text-xs font-medium text-[#1E1E1E]/75 sm:text-sm">
                  Verified Reports
                </p>
              </div>
            </div>

            {/* White Rounded Search Input with Mint Search Icon Button */}
            <div className="relative mt-8 max-w-md">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search @handle, phone, or shop..."
                className="w-full rounded-xl bg-white py-3.5 pl-4 pr-14 text-sm text-[#1E1E1E] placeholder-[#1E1E1E]/45 shadow-xs focus:outline-2 focus:outline-[#1E1E1E]"
              />
              <span className="pointer-events-none absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg bg-[#C1DCDC] text-[#1E1E1E]">
                <Search className="h-4 w-4" />
              </span>
            </div>
          </div>

          {/* Right Charcoal Backdrop High-Risk Slideshow */}
          <div className="relative flex justify-center lg:col-span-5">
            <div className="relative flex h-80 w-80 max-w-full items-center justify-center rounded-t-full rounded-bl-full bg-[#1E1E1E] p-6 text-white shadow-lg">
              {highRiskSellers.length > 0 ? (
                <div className="w-full overflow-hidden rounded-2xl bg-white text-[#1E1E1E] shadow-md">
                  <div
                    className="flex transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${carouselIdx * 100}%)` }}
                  >
                    {highRiskSellers.map((item) => (
                      <div key={item._id} className="w-full shrink-0 space-y-2.5 p-5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#1E1E1E]/55">
                          <span>High-Risk Alert</span>
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">
                            {item.riskScore}/100
                          </span>
                        </div>

                        <Link to={`/sellers/${item._id}`} className="group block">
                          <p className="truncate text-base font-bold text-[#1E1E1E] group-hover:underline">
                            {item.businessName}
                          </p>
                          <p className="truncate text-xs font-medium text-[#1E1E1E]/55">
                            {item.handle || item.phone} • {item.platform}
                          </p>
                        </Link>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E1E1E]/10">
                          <div
                            className="h-full rounded-full bg-rose-500"
                            style={{ width: `${Math.max(4, item.riskScore)}%` }}
                          />
                        </div>

                        <p className="line-clamp-2 min-h-[2rem] text-xs text-[#1E1E1E]/65">
                          {item.aiSummary?.summary ||
                            `${item.verifiedReportCount} verified scam report(s).`}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between border-t border-[#1E1E1E]/10 px-5 py-2.5">
                    <span className="text-[11px] font-medium text-[#1E1E1E]/55">
                      {carouselIdx + 1} / {highRiskSellers.length}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={showPrevHighRisk}
                        aria-label="Previous high-risk business"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C1DCDC]/60 text-[#1E1E1E] transition hover:bg-[#C1DCDC]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={showNextHighRisk}
                        aria-label="Next high-risk business"
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C1DCDC]/60 text-[#1E1E1E] transition hover:bg-[#C1DCDC]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full space-y-2 rounded-2xl bg-white p-5 text-[#1E1E1E] shadow-md">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#1E1E1E]/55">
                    Trust Snapshot
                  </span>
                  <p className="text-sm font-semibold">No high-risk alerts yet</p>
                  <p className="text-xs text-[#1E1E1E]/60">
                    Verified high-risk sellers will rotate here automatically.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Registry Header */}
      <section className="mt-14">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold text-[#1E1E1E] sm:text-3xl">
              Seller Trust Directory
            </h2>
            <p className="mt-1 text-sm text-[#1E1E1E]/55">
              Inspect verified evidence, risk tiers, and AI-assisted summaries before ordering.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-xs font-medium text-[#1E1E1E] focus:outline-none"
            >
              <option value="">All Platforms</option>
              <option value="instagram">Instagram</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telegram">Telegram</option>
              <option value="website">Website</option>
            </select>

            <select
              value={riskLevel}
              onChange={(e) => setRiskLevel(e.target.value)}
              className="rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-xs font-medium text-[#1E1E1E] focus:outline-none"
            >
              <option value="">All Risk Tiers</option>
              <option value="HIGH">High Risk</option>
              <option value="MEDIUM">Medium Risk</option>
              <option value="LOW">Low Risk</option>
            </select>

            <button
              onClick={() => (user ? setShowAddModal(true) : navigate('/login'))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C1DCDC] px-4 py-2 text-xs font-semibold text-[#1E1E1E] transition hover:bg-[#b0d1d1]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Seller
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 animate-pulse rounded-2xl bg-[#C1DCDC]/35"
              />
            ))}
          </div>
        ) : sellers.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[#1E1E1E]/20 p-12 text-center">
            <p className="text-sm text-[#1E1E1E]/70">No matching seller profiles found.</p>
            <button
              onClick={() => (user ? setShowAddModal(true) : navigate('/login'))}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#C1DCDC] px-5 py-2.5 text-sm font-medium text-[#1E1E1E] hover:bg-[#b0d1d1]"
            >
              Create Profile &amp; Submit Report <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {sellers.map((seller) => (
              <Link
                key={seller._id}
                to={`/sellers/${seller._id}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#1E1E1E]/10 bg-white p-6 transition hover:-translate-y-0.5 hover:border-[#1E1E1E]/25 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#C1DCDC]/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1E1E1E]">
                      {seller.platform}
                    </span>
                    {seller.verificationStatus === 'verified' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                    {seller.verificationStatus === 'flagged' && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> Flagged
                      </span>
                    )}
                  </div>

                  <h3 className="mt-4 text-lg font-semibold text-[#1E1E1E]">
                    {seller.businessName}
                  </h3>
                  <p className="mt-0.5 text-sm text-[#1E1E1E]/55">
                    {seller.handle || seller.phone}
                  </p>

                  {seller.aiSummary?.summary && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#1E1E1E]/65">
                      {seller.aiSummary.summary}
                    </p>
                  )}
                </div>

                <div className="mt-5 space-y-3 border-t border-[#1E1E1E]/10 pt-4">
                  <RiskBadge
                    riskLevel={seller.riskLevel}
                    riskScore={seller.riskScore}
                    showMeter
                  />
                  <div className="flex items-center justify-between text-xs text-[#1E1E1E]/60">
                    <span>
                      {seller.verifiedReportCount} report(s) • {seller.positiveReviewCount} positive
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1E1E1E] group-hover:translate-x-0.5 transition">
                      Inspect <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* GREENMIND-inspired 3-Column "About / How It Works" Row */}
      <section id="how-it-works" className="mt-20 text-center">
        <h2 className="text-2xl font-bold text-[#1E1E1E] sm:text-3xl">How SpyRate Works</h2>
        <p className="mt-2 text-sm text-[#1E1E1E]/55">
          Check trust signals before transferring via UPI, bank transfer, or DMs.
        </p>

        <div className="mt-12 grid gap-10 sm:grid-cols-3">
          <div className="flex flex-col items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#C1DCDC] text-[#1E1E1E]">
              <FileSearch className="h-8 w-8 stroke-[1.6]" />
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1E1E1E]">
              Normalized Seller Lookup
            </h3>
            <p className="mt-2 max-w-xs text-sm text-[#1E1E1E]/55">
              Handles and phone numbers (+91 / 0 / @) normalize automatically so sellers cannot hide behind duplicates.
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#C1DCDC] text-[#1E1E1E]">
              <MessageSquareWarning className="h-8 w-8 stroke-[1.6]" />
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1E1E1E]">
              Evidence-Backed Reports
            </h3>
            <p className="mt-2 max-w-xs text-sm text-[#1E1E1E]/55">
              Buyers attach chat or payment screenshots and report exact losses or verified positive deliveries.
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#C1DCDC] text-[#1E1E1E]">
              <ShieldCheck className="h-8 w-8 stroke-[1.6]" />
            </div>
            <h3 className="mt-5 text-base font-bold text-[#1E1E1E]">
              Moderated Risk Scoring
            </h3>
            <p className="mt-2 max-w-xs text-sm text-[#1E1E1E]/55">
              Reports enter a moderator queue before recalculating deterministic scores and Trust Brief summaries.
            </p>
          </div>
        </div>
      </section>

      {/* Add Seller Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#1E1E1E]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#1E1E1E]/10 bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#1E1E1E]">Add Seller Profile</h2>
            <p className="mt-1 text-xs text-[#1E1E1E]/55">
              Handles and phone numbers are normalized automatically to avoid duplicates.
            </p>

            <form onSubmit={handleCreateSeller} className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-medium text-[#1E1E1E]/75">
                  Business / Page Name
                </label>
                <input
                  required
                  value={formState.businessName}
                  onChange={(e) => setFormState({ ...formState, businessName: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E] focus:border-[#1E1E1E] focus:outline-none"
                  placeholder="e.g. Urban Sneakers Store"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[#1E1E1E]/75">Platform</label>
                  <select
                    value={formState.platform}
                    onChange={(e) => setFormState({ ...formState, platform: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                  >
                    <option value="instagram">Instagram</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="telegram">Telegram</option>
                    <option value="website">Website</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[#1E1E1E]/75">Category</label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                  >
                    <option value="fashion">Fashion</option>
                    <option value="electronics">Electronics</option>
                    <option value="digital_services">Digital Services</option>
                    <option value="beauty">Beauty</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#1E1E1E]/75">
                  Handle / Username
                </label>
                <input
                  value={formState.handle}
                  onChange={(e) => setFormState({ ...formState, handle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                  placeholder="@urbansneakers"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#1E1E1E]/75">
                  Phone Number (optional)
                </label>
                <input
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
                  placeholder="+91 9876543210"
                />
              </div>

              {createError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
                  <p>{createError}</p>
                  {existingSellerId && (
                    <Link
                      to={`/sellers/${existingSellerId}`}
                      className="mt-1 inline-block font-semibold text-[#1E1E1E] underline"
                    >
                      Open existing seller profile
                    </Link>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-[#1E1E1E]/20 px-4 py-2 text-xs font-medium text-[#1E1E1E]/75 hover:bg-[#1E1E1E]/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-[#1E1E1E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E1E1E]/90 disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Seller'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
