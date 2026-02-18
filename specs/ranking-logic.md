# Ranking Logic — Fund Recommendation Algorithm

## Overview

L'algorithme prend un **profil client** et retourne une **liste de fonds classée** par pertinence.

---

## Input: Client Profile

```typescript
interface ClientProfile {
  riskTolerance: 'low' | 'medium' | 'high';
  timeHorizon: 'short' | 'medium' | 'long';  // <3yr, 3-10yr, 10yr+
  objective: 'growth' | 'income' | 'balanced';
}
```

---

## Step 1: Filter — Eligibility

Éliminer les fonds incompatibles avec le profil.

### Risk Tolerance Mapping

| Client Risk | Eligible Fund Risk Levels |
|-------------|---------------------------|
| `low`       | 1, 2                      |
| `medium`    | 2, 3, 4                   |
| `high`      | 3, 4, 5                   |

### Time Horizon Mapping

| Horizon   | Eligible Categories |
|-----------|---------------------|
| `short`   | fixed_income, money_market, balanced |
| `medium`  | All categories |
| `long`    | All categories (prefer equity) |

### Objective Mapping

| Objective   | Primary Categories | Secondary |
|-------------|-------------------|-----------|
| `growth`    | *_equity, emerging_markets | balanced |
| `income`    | fixed_income, dividend_income | balanced |
| `balanced`  | balanced | dividend_income, fixed_income |

---

## Step 2: Score — Ranking

Chaque fonds éligible reçoit un **score composite** (0-100).

### Scoring Formula

```
Score = (Performance × 0.40) + (Fees × 0.25) + (Risk_Fit × 0.20) + (Track_Record × 0.15)
```

### Component Scores (0-100 each)

#### Performance Score (40%)
```
perf_score = normalize(
  (returns.5yr × 0.5) + (returns.3yr × 0.3) + (returns.1yr × 0.2)
)
```
- Compare to category average
- Top performer in category = 100, bottom = 0

#### Fees Score (25%)
```
fees_score = 100 - (mer × 30)
```
- MER 0% = 100, MER 3%+ = 10
- Lower is better

#### Risk Fit Score (20%)
```
risk_fit = 100 - (|client_risk - fund_risk| × 20)
```
- Perfect match = 100
- 1 level off = 80
- 2 levels off = 60

#### Track Record Score (15%)
```
track_record = min(fund_age_years × 10, 100)
```
- 10+ years = 100
- 5 years = 50
- 1 year = 10

---

## Step 3: Sort & Return

1. Sort by composite score (descending)
2. Return top N funds (default: 5)
3. Include **justification** for each fund

### Justification Template

```typescript
interface FundRecommendation {
  fund: Fund;
  score: number;
  rank: number;
  justification: string;  // e.g., "Strong 5-year performance (+8.2%), reasonable MER (1.2%), well-suited for medium-risk growth portfolio."
  pros: string[];
  cons: string[];
}
```

---

## Example

**Input:**
```json
{
  "riskTolerance": "medium",
  "timeHorizon": "long",
  "objective": "growth"
}
```

**Process:**
1. Filter: Risk levels 2-4, all categories, prefer equity
2. Score: Weight toward equity funds with strong 5yr returns
3. Output: Top 5 funds

**Output:**
```json
[
  {
    "rank": 1,
    "fund": { "name": "Fidelity Canadian Growth Fund", ... },
    "score": 87,
    "justification": "Top-quartile 5-year returns in Canadian Equity, moderate MER, established track record since 2005.",
    "pros": ["Strong performance", "Experienced management"],
    "cons": ["Higher MER than index alternatives"]
  },
  ...
]
```

---

## Edge Cases

| Scenario | Handling |
|----------|----------|
| No funds match filters | Relax risk tolerance by 1 level, re-filter |
| Tie scores | Sort by MER (lower first), then AUM (higher first) |
| Missing data (e.g., no 5yr return) | Use available data, adjust weights |
| New fund (<1yr) | Penalize in track_record, but don't exclude |

---

## Future Enhancements (V2+)

- [ ] Sharpe ratio integration
- [ ] Category-relative performance (vs benchmark)
- [ ] Morningstar/FundGrade ratings
- [ ] Holdings overlap detection (diversification)
- [ ] Tax efficiency scoring

---

## Implementation Notes

Pour le MVP, cette logique peut être implémentée en ~100 lignes de TypeScript.

```typescript
// Pseudo-code
function recommendFunds(profile: ClientProfile, funds: Fund[]): FundRecommendation[] {
  return funds
    .filter(f => isEligible(f, profile))
    .map(f => ({ fund: f, score: calculateScore(f, profile) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((f, i) => ({ ...f, rank: i + 1, justification: generateJustification(f) }));
}
```
