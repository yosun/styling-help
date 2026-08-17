# STYLING.HELP: System Architecture & XPRIZE Design

## 1. System Overview

```
                                      STYLING.HELP
                           AI-Native Professional Styling Access
                                          │
    ┌─────────────────────────────────────┼─────────────────────────────────────┐
    ▼                                     ▼                                     ▼
[Gemini Consultation]           [Live Search Grounding]                 [Apparel Realization]
- Dynamic Ambiguity Analysis    - Google Search Grounding (`googleSearch`) - YouCam S2S v2.0 Apparel VTO
- Material Unknowns Discovery   - Class A: Editorial Inspiration        - Binary S3 Registration
- Explicit Assumption Engine    - Class B: Real Purchasable Products    - Asynchronous Polling
- Invariant Accumulation        - Class C: Local Tailoring Guild        - Virtual Drape Rendering
    │                                     │                                     │
    └─────────────────────────────────────┼─────────────────────────────────────┘
                                          ▼
                               [The Living Look State]
                              Lt+1 = F(Lt, ΔI, C)
                                          │
    ┌─────────────────────────────────────┴─────────────────────────────────────┐
    ▼                                                                           ▼
[Professional Style Brief]                                             [Stylist Portal & Payments]
- KEEP / AVOID Constraints                                             - Stripe £25 Review Checkout
- Verified Reference Provenance                                        - Guild Review Dashboard
- Sourced Real Products                                                - Alteration Recommendations
- "Questions for the Professional"                                     - Signed Expert Feedback
```

---

## 2. Mathematical Formalization of the Living Look

The central primitive of Styling.Help is the **`LivingLook`**, which statefully evolves under conversational refinements rather than being regenerated from scratch:

$$L_{t+1} = F(L_t, \Delta I, C)$$

where:
- **$L_t$**: The current Living Look state at iteration $t$ (containing user intent, occasion, chosen strategic direction, candidate products, and aesthetic axes).
- **$\Delta I$**: The incremental natural language intent delta (*"Less traditional"*, *"Make it stranger"*, *"Budget is £300 now"*).
- **$C$**: The set of accumulated invariant constraints ($C_{\text{preserve}} = \{\text{jacket}, \text{eyewear}\}$ and $C_{\text{negative}} = \{\text{no black suiting}, \text{no synthetic shine}\}$).

---

## 3. Subsystem Contracts & Failure Protocol

1. **Gemini Consultation Operator (`geminiService.ts`)**:
   - Model: Gemini 3 (`gemini-2.5-flash` / `gemini-3.7-flash`).
   - Tools: `{ googleSearch: {} }` for Search Grounding.
   - When Gemini is unavailable, returns clear diagnostic error. No silent fake mock masquerading as Gemini.
   - Test fixtures are explicitly stamped `TEST_FIXTURE`.

2. **YouCam Apparel VTO (`youcamClient.ts`)**:
   - Tasks: `POST https://yce-api-01.makeupar.com/s2s/v2.0/task/cloth`
   - Files: `POST https://yce-api-01.makeupar.com/s2s/v2.0/file`
   - Provider contract: Returns `provider: 'youcam_vto'` on success with AWS S3 rendered image URL and task ID. Returns `provider: 'local_preview_fallback'` on timeout or error with clear diagnostic text.

3. **Professional Handoff & Transaction (`proReviewStore.ts`)**:
   - Tier 1: Rapid Look Review (£25) — 4 questions answered + alteration measurements.
   - Tier 2: Bespoke Consultation (£75) — Senior occasion stylist review & sourcing guidance.
   - All orders trackable in real-time in the Stylist Portal.

4. **AI Operations Trace (`OperationsTraceDrawer.tsx`)**:
   - In-memory ring buffer tracking all execution events with millisecond timestamps, latency, prompt tokens, search queries, grounding citations, and VTO metrics.
