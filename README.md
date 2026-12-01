# ledger-fx

> A precision multi-currency expense ledger and debt settlement engine engineered with **Crisp Swiss Utility (Modern Fintech Ledger)** design principles, zero-drift integer arithmetic, and greedy bipartite debt minimization.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Passing-059669?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F172A.svg)](LICENSE)

---

## 1. System Philosophy & Architecture

Splitting shared expenses across borders typically breaks down due to three core failure modes:
1. **IEEE 754 Floating-Point Drift:** Rounding decimals directly in JavaScript (e.g. `0.1 + 0.2 !== 0.3`) causes disappearing or duplicated cents over time.
2. **Volatile Exchange Rate Conversions:** Multi-currency ledgers become unreadable when original transaction currencies are mixed with settlement conversions without visual separation.
3. **Complex Debt Graphs:** Without simplification, an $N$-person group creates up to $\frac{N(N-1)}{2}$ reciprocal debts, creating friction and confusion.

`ledger-fx` enforces strict mathematical invariants to ensure zero-drift accounting while providing a clean, distraction-free fintech utility interface.

```
┌──────────────────────────────────────────────────────────────────────────┐
│                             LEDGER WORKSPACE                             │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌─────────────────────────────────────┐   ┌────────────────────────────────┐
│         LEFT COLUMN (7 COLS)        │   │     RIGHT COLUMN (5 COLS)      │
│  - Expense Entry Form               │   │  - Participant Net Balances    │
│    (Equal & Custom Splits)          │   │    (Visual Credit/Debt Bars)   │
│  - High-Density Expense Ledger      │   │  - Settlement Plan             │
│    (Original FX + Base Conversion)  │   │    (Greedy Minimal Transfers)  │
└─────────────────────────────────────┘   └────────────────────────────────┘
```

---

## 2. Design System: Crisp Swiss Utility

The interface follows the **Crisp Swiss Utility** aesthetic: high-contrast surfaces, subtle 1px hairline borders instead of heavy drop shadows, generous whitespace, and strict tabular numeric alignment.

### Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Canvas** | `#F8FAFC` | Warm neutral background for the application workspace |
| **Surface** | `#FFFFFF` | Pure white cards with subtle hairline borders (`#E2E8F0`) |
| **Primary Text** | `#0F172A` | Deep slate for headers, primary figures, and table data |
| **Metadata** | `#475569` | Muted slate for exchange rates, timestamps, and secondary captions |
| **Positive Accent** | `#059669` | Emerald green for positive net balances (*"Owed to you"*) |
| **Debt Accent** | `#E11D48` | Muted rose for negative net balances (*"You owe"*) |
| **Action Accent** | `#2563EB` | Crisp cobalt blue for primary CTA buttons and active controls |

### Typography & Numeric Alignment

The typography system pairs **Plus Jakarta Sans** for neutral UI legibility with **JetBrains Mono** for monospaced numeric figures:

- **UI & Headings:** `Plus Jakarta Sans` / `Inter`
- **Amounts, Rates & Balances:** `JetBrains Mono`

Every currency figure, exchange rate, and balance badge implements the required numeric utility rule:

```css
.amount {
  font-family: 'JetBrains Mono', monospace;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
```
*Benefit: Tabular digits guarantee decimal points vertically align in ledgers and settlement lists, allowing users to scan totals effortlessly.*

### Visual Rhythm & Currency Badges
- Original transaction currencies are rendered as uppercase pills (e.g. `USD`, `EUR`, `NGN`, `CHF`) adjacent to amounts.
- Converted base-currency equivalents and active exchange rate multipliers (e.g. `@ 1.0800`) are visually separated to prevent ambiguity.

---

## 3. Mathematical Foundations & Algorithms

### A. Zero-Drift Subunit Arithmetic
All internal monetary calculations are converted to integer minor units (e.g. cents, kobo, subunits):

$$\text{minorUnits} = \text{round}(\text{amount} \times 10^{\text{decimals}})$$

When dividing an amount equally among $K$ participants:
1. Base share: $\lfloor \text{totalMinor} / K \rfloor$
2. Remainder: $\text{totalMinor} \pmod K$
3. Deterministic reconciliation: The remainder pennies are assigned deterministically to the first participants so that:
$$\sum_{i=1}^K \text{share}_i \equiv \text{totalMinor}$$

### B. Greedy Bipartite Debt Simplification
To eliminate redundant circular transactions, the settlement engine optimizes the debt graph:

1. **Calculate Net Balances:**
   $$\text{Net}_i = \text{Total Paid in Base}_i - \text{Total Owed in Base}_i$$
   *(Invariant: $\sum \text{Net}_i = 0$)*
2. **Partition & Sort:**
   - **Debtors** ($\text{Net} < 0$) sorted descending by absolute debt.
   - **Creditors** ($\text{Net} > 0$) sorted descending by credit amount.
3. **Greedy Matching:**
   At each step, match the largest debtor with the largest creditor:
   $$\text{Transfer} = \min(|\text{Debtor}|, \text{Creditor})$$
   Deduct $\text{Transfer}$ from both and repeat until all balances are $0$.
   
*Result: An $N$-person group settles all balances in at most $N-1$ clean transfers.*

---

## 4. System Implementation & State Pipeline

The system is organized into modular services and hooks adhering to strict separation of concerns:

```
src/
├── types/
│   └── splitter.ts          # TypeScript interfaces (Expense, Participant, FX Map, Session)
├── services/
│   └── fxRates.ts           # FX fetcher (open.er-api.com) & cross-rate fallback matrix
├── utils/
│   ├── money.ts             # Integer subunit conversion, remainder reconciliation, formatters
│   ├── settlement.ts        # Net balance calculation & greedy debt settlement engine
│   └── splitter.test.ts     # Automated Vitest test suite for math and algorithms
├── hooks/
│   └── useSplitterState.ts  # Session hook, localStorage persistence, participant safety guards
├── components/
│   ├── SessionHeader.tsx    # Base currency selector, FX status pill, rates modal, participant modal
│   ├── ExpenseForm.tsx      # Multi-currency expense form (equal & custom splits)
│   ├── ExpenseList.tsx      # High-density tabular ledger with participant filter and memo search
│   ├── BalancesPanel.tsx    # Participant balance cards with relative visual debit/credit bars
│   └── SettlementList.tsx   # Minimal transfer instruction cards + copyable clipboard summary
├── App.tsx                  # Two-column responsive layout
├── main.tsx                 # Root React entry point
└── index.css                # Tailwind directives & Swiss utility styling
```

---

## 5. User Workflows

1. **Configure Session & Base Currency:**
   - Add/manage participants (minimum 2; protected against removing participants with active expenses).
   - Select base settlement currency (`USD`, `EUR`, `GBP`, `NGN`, `CAD`, `AUD`, `CHF`, `JPY`, `INR`, `SGD`).
2. **Log Shared Expenses:**
   - Enter memo, amount, currency, payer, and participants.
   - Choose split mode: **Equal Split** (automatic remainder allocation) or **Custom Amounts** (real-time validation preventing discrepancies).
3. **Inspect Real-Time Ledger & Balances:**
   - Ledger displays original currency badges, converted base equivalents, and individual shares.
   - Balances panel displays net debtor/creditor state with visual proportional indicators.
4. **Execute Settlement:**
   - Review simplified transfer pairs (`Debtor pays Creditor`).
   - Click **"Copy Summary"** to generate a formatted text summary ready for messaging channels.
5. **Manage FX Overrides:**
   - Check the FX status indicator (`Live FX`, `Fallback FX`, or `Manual Rates`).
   - Open the Rate Matrix modal to inspect or manually override conversion rates at any time.

---

## 6. Verification & Automated Tests

Automated tests in `src/utils/splitter.test.ts` verify mathematical accuracy:
- ✅ **Unit Conversion:** Verified major-to-minor unit conversion across varying decimal scales (USD 2 decimals vs JPY 0 decimals).
- ✅ **Three-Way Odd Split:** Verified splitting `$10.00` three ways produces `[$3.34, $3.33, $3.33]` summing to `$10.00` with 0 drift.
- ✅ **Custom Split Validation:** Verified validation checks catch both under- and over-allocated sums down to the cent.
- ✅ **Multi-Currency Settlement:** Verified equal splits across foreign currencies (e.g. USD + EUR) convert accurately and resolve to minimal transfer pairs.

Run the test suite:
```bash
npm test
```

Build the production bundle:
```bash
npm run build
```

---

## 7. Local Development

```bash
# Clone the repository
git clone https://github.com/Aneminyene/ledger-fx.git
cd ledger-fx

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## 8. License

This project is licensed under the [MIT License](LICENSE).

> A precision multi-currency expense ledger and debt settlement engine engineered with **Crisp Swiss Utility (Modern Fintech Ledger)** design principles, zero-drift integer arithmetic, and greedy bipartite debt minimization.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Tests-Passing-059669?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-0F172A.svg)](LICENSE)

---

## 1. System Philosophy & Architecture

Splitting shared expenses across borders typically breaks down due to three core failure modes:
1. **IEEE 754 Floating-Point Drift:** Rounding decimals directly in JavaScript (e.g. `0.1 + 0.2 !== 0.3`) causes disappearing or duplicated cents over time.
2. **Volatile Exchange Rate Conversions:** Multi-currency ledgers become unreadable when original transaction currencies are mixed with settlement conversions without visual separation.
3. **Complex Debt Graphs:** Without simplification, an $N$-person group creates up to $\frac{N(N-1)}{2}$ reciprocal debts, creating friction and confusion.

`ledger-fx` enforces strict mathematical invariants to ensure zero-drift accounting while providing a clean, distraction-free fintech utility interface.

```
┌──────────────────────────────────────────────────────────────────────────┐
│                             LEDGER WORKSPACE                             │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
           ┌─────────────────────────┴─────────────────────────┐
           ▼                                                   ▼
┌─────────────────────────────────────┐   ┌────────────────────────────────┐
│         LEFT COLUMN (7 COLS)        │   │     RIGHT COLUMN (5 COLS)      │
│  - Expense Entry Form               │   │  - Participant Net Balances    │
│    (Equal & Custom Splits)          │   │    (Visual Credit/Debt Bars)   │
│  - High-Density Expense Ledger      │   │  - Settlement Plan             │
│    (Original FX + Base Conversion)  │   │    (Greedy Minimal Transfers)  │
└─────────────────────────────────────┘   └────────────────────────────────┘
```

---

## 2. Design System: Crisp Swiss Utility

The interface follows the **Crisp Swiss Utility** aesthetic: high-contrast surfaces, subtle 1px hairline borders instead of heavy drop shadows, generous whitespace, and strict tabular numeric alignment.

### Color Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| **Canvas** | `#F8FAFC` | Warm neutral background for the application workspace |
| **Surface** | `#FFFFFF` | Pure white cards with subtle hairline borders (`#E2E8F0`) |
| **Primary Text** | `#0F172A` | Deep slate for headers, primary figures, and table data |
| **Metadata** | `#475569` | Muted slate for exchange rates, timestamps, and secondary captions |
| **Positive Accent** | `#059669` | Emerald green for positive net balances (*"Owed to you"*) |
| **Debt Accent** | `#E11D48` | Muted rose for negative net balances (*"You owe"*) |
| **Action Accent** | `#2563EB` | Crisp cobalt blue for primary CTA buttons and active controls |

### Typography & Numeric Alignment

The typography system pairs **Plus Jakarta Sans** for neutral UI legibility with **JetBrains Mono** for monospaced numeric figures:

- **UI & Headings:** `Plus Jakarta Sans` / `Inter`
- **Amounts, Rates & Balances:** `JetBrains Mono`

Every currency figure, exchange rate, and balance badge implements the required numeric utility rule:

```css
.amount {
  font-family: 'JetBrains Mono', monospace;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}
```
*Benefit: Tabular digits guarantee decimal points vertically align in ledgers and settlement lists, allowing users to scan totals effortlessly.*

### Visual Rhythm & Currency Badges
- Original transaction currencies are rendered as uppercase pills (e.g. `USD`, `EUR`, `NGN`, `CHF`) adjacent to amounts.
- Converted base-currency equivalents and active exchange rate multipliers (e.g. `@ 1.0800`) are visually separated to prevent ambiguity.

---

## 3. Mathematical Foundations & Algorithms

### A. Zero-Drift Subunit Arithmetic
All internal monetary calculations are converted to integer minor units (e.g. cents, kobo, subunits):

$$\text{minorUnits} = \text{round}(\text{amount} \times 10^{\text{decimals}})$$

When dividing an amount equally among $K$ participants:
1. Base share: $\lfloor \text{totalMinor} / K \rfloor$
2. Remainder: $\text{totalMinor} \pmod K$
3. Deterministic reconciliation: The remainder pennies are assigned deterministically to the first participants so that:
$$\sum_{i=1}^K \text{share}_i \equiv \text{totalMinor}$$

### B. Greedy Bipartite Debt Simplification
To eliminate redundant circular transactions, the settlement engine optimizes the debt graph:

1. **Calculate Net Balances:**
   $$\text{Net}_i = \text{Total Paid in Base}_i - \text{Total Owed in Base}_i$$
   *(Invariant: $\sum \text{Net}_i = 0$)*
2. **Partition & Sort:**
   - **Debtors** ($\text{Net} < 0$) sorted descending by absolute debt.
   - **Creditors** ($\text{Net} > 0$) sorted descending by credit amount.
3. **Greedy Matching:**
   At each step, match the largest debtor with the largest creditor:
   $$\text{Transfer} = \min(|\text{Debtor}|, \text{Creditor})$$
   Deduct $\text{Transfer}$ from both and repeat until all balances are $0$.
   
*Result: An $N$-person group settles all balances in at most $N-1$ clean transfers.*

---

## 4. System Implementation & State Pipeline

The system is organized into modular services and hooks adhering to strict separation of concerns:

```
src/
├── types/
│   └── splitter.ts          # TypeScript interfaces (Expense, Participant, FX Map, Session)
├── services/
│   └── fxRates.ts           # FX fetcher (open.er-api.com) & cross-rate fallback matrix
├── utils/
│   ├── money.ts             # Integer subunit conversion, remainder reconciliation, formatters
│   ├── settlement.ts        # Net balance calculation & greedy debt settlement engine
│   └── splitter.test.ts     # Automated Vitest test suite for math and algorithms
├── hooks/
│   └── useSplitterState.ts  # Session hook, localStorage persistence, participant safety guards
├── components/
│   ├── SessionHeader.tsx    # Base currency selector, FX status pill, rates modal, participant modal
│   ├── ExpenseForm.tsx      # Multi-currency expense form (equal & custom splits)
│   ├── ExpenseList.tsx      # High-density tabular ledger with participant filter and memo search
│   ├── BalancesPanel.tsx    # Participant balance cards with relative visual debit/credit bars
│   └── SettlementList.tsx   # Minimal transfer instruction cards + copyable clipboard summary
├── App.tsx                  # Two-column responsive layout
├── main.tsx                 # Root React entry point
└── index.css                # Tailwind directives & Swiss utility styling
```

---

## 5. User Workflows

1. **Configure Session & Base Currency:**
   - Add/manage participants (minimum 2; protected against removing participants with active expenses).
   - Select base settlement currency (`USD`, `EUR`, `GBP`, `NGN`, `CAD`, `AUD`, `CHF`, `JPY`, `INR`, `SGD`).
2. **Log Shared Expenses:**
   - Enter memo, amount, currency, payer, and participants.
   - Choose split mode: **Equal Split** (automatic remainder allocation) or **Custom Amounts** (real-time validation preventing discrepancies).
3. **Inspect Real-Time Ledger & Balances:**
   - Ledger displays original currency badges, converted base equivalents, and individual shares.
   - Balances panel displays net debtor/creditor state with visual proportional indicators.
4. **Execute Settlement:**
   - Review simplified transfer pairs (`Debtor pays Creditor`).
   - Click **"Copy Summary"** to generate a formatted text summary ready for messaging channels.
5. **Manage FX Overrides:**
   - Check the FX status indicator (`Live FX`, `Fallback FX`, or `Manual Rates`).
   - Open the Rate Matrix modal to inspect or manually override conversion rates at any time.

---

## 6. Verification & Automated Tests

Automated tests in `src/utils/splitter.test.ts` verify mathematical accuracy:
- ✅ **Unit Conversion:** Verified major-to-minor unit conversion across varying decimal scales (USD 2 decimals vs JPY 0 decimals).
- ✅ **Three-Way Odd Split:** Verified splitting `$10.00` three ways produces `[$3.34, $3.33, $3.33]` summing to `$10.00` with 0 drift.
- ✅ **Custom Split Validation:** Verified validation checks catch both under- and over-allocated sums down to the cent.
- ✅ **Multi-Currency Settlement:** Verified equal splits across foreign currencies (e.g. USD + EUR) convert accurately and resolve to minimal transfer pairs.

Run the test suite:
```bash
npm test
```

Build the production bundle:
```bash
npm run build
```

---

## 7. Local Development

```bash
# Clone the repository
git clone https://github.com/Aneminyene/ledger-fx.git
cd ledger-fx

# Install dependencies
npm install

# Start development server
npm run dev
```

---

## 8. License

This project is licensed under the [MIT License](LICENSE).
