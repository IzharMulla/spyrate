import { env } from '../config/env.js';

const CATEGORY_LABELS = {
  blocked_after_payment: 'Blocked buyer after receiving payment',
  non_delivery: 'Payment taken with no order delivery',
  impersonation: 'Account impersonation reported',
  fake_tracking: 'Suspicious or invalid tracking numbers',
  fake_product: 'Counterfeit or mismatched items sent',
};

function buildRuleFallbackSummary(seller, verifiedReports) {
  const scamReports = verifiedReports.filter((r) => r.type === 'scam_report');
  const positiveReviews = verifiedReports.filter((r) => r.type === 'positive_review');

  if (scamReports.length === 0 && positiveReviews.length === 0) {
    return {
      summary: 'No verified community reports yet. Exercise standard precaution and prefer escrow or cash-on-delivery.',
      redFlags: [],
      source: 'rule_fallback',
      updatedAt: new Date(),
    };
  }

  const totalLoss = scamReports.reduce((sum, r) => sum + (Number(r.amountLost) || 0), 0);
  const categoryCounts = new Map();
  for (const report of scamReports) {
    categoryCounts.set(report.category, (categoryCounts.get(report.category) || 0) + 1);
  }

  const redFlags = Array.from(categoryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat, count]) => `${CATEGORY_LABELS[cat] || cat} (${count}x)`);

  if (totalLoss > 0) {
    redFlags.push(`Total reported loss: Rs. ${totalLoss.toLocaleString('en-IN')}`);
  }

  const summary =
    scamReports.length > 0
      ? `${seller.businessName} has ${scamReports.length} verified scam report(s) and ${positiveReviews.length} positive review(s), placing it in the ${seller.riskLevel} risk tier.`
      : `${seller.businessName} currently has ${positiveReviews.length} verified positive review(s) and no confirmed scam reports.`;

  return {
    summary,
    redFlags,
    source: 'rule_fallback',
    updatedAt: new Date(),
  };
}

export async function generateSellerAiSummary(seller, verifiedReports) {
  if (!env.geminiApiKey || verifiedReports.length === 0) {
    return buildRuleFallbackSummary(seller, verifiedReports);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const snippets = verifiedReports.slice(0, 8).map((r) => ({
      type: r.type,
      category: r.category,
      amountLost: r.amountLost,
      description: r.description.slice(0, 300),
    }));

    const prompt = [
      'You are a trust-and-safety analyst summarizing social-commerce seller reports.',
      'Return ONLY valid JSON matching: {"summary": string, "redFlags": string[]}.',
      'Keep summary under 2 sentences and redFlags to at most 4 concise bullet strings.',
      `Seller: ${seller.businessName} (${seller.platform}), Risk Score: ${seller.riskScore}/100 (${seller.riskLevel}).`,
      `Verified Reports: ${JSON.stringify(snippets)}`,
    ].join('\n');

    const model = encodeURIComponent(env.geminiModel);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.geminiApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API HTTP ${response.status}`);
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawText);

    if (typeof parsed?.summary !== 'string' || !Array.isArray(parsed?.redFlags)) {
      throw new Error('Unexpected Gemini JSON shape');
    }

    return {
      summary: parsed.summary.slice(0, 500),
      redFlags: parsed.redFlags.slice(0, 4).map((item) => String(item).slice(0, 140)),
      source: 'gemini',
      updatedAt: new Date(),
    };
  } catch (err) {
    console.warn('AI summary fallback activated:', err.message);
    return buildRuleFallbackSummary(seller, verifiedReports);
  } finally {
    clearTimeout(timeout);
  }
}
