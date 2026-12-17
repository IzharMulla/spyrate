const RISK_STYLES = {
  HIGH: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
    label: 'High Risk',
  },
  MEDIUM: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    bar: 'bg-amber-500',
    label: 'Medium Risk',
  },
  LOW: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-600',
    label: 'Low Risk',
  },
};

export function RiskBadge({ riskLevel = 'LOW', riskScore = 0, showMeter = false }) {
  const style = RISK_STYLES[riskLevel] || RISK_STYLES.LOW;

  return (
    <div className="flex flex-col gap-2">
      <span
        className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
      >
        <span>{style.label}</span>
        <span className="opacity-75">• {riskScore}/100</span>
      </span>

      {showMeter && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#1E1E1E]/10">
          <div
            className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
            style={{ width: `${Math.max(4, riskScore)}%` }}
          />
        </div>
      )}
    </div>
  );
}
