# Formulation Evidence Workbench

A browser-based tool for deciding which specialty chemical raw-material candidates are ready for a lab trial. The demo uses fictional grades, documents and lab readings from a silicone defoamer substitution in a waterborne formulation.

[Live Vercel demo](https://formulation-evidence-workbench.vercel.app)

## Run locally

Requires Node.js 20 or newer. No dependencies or credentials are needed.

```bash
npm test
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Use `npm run build` to produce the standalone `dist/index.html`, which also opens directly in a modern browser.

## Try the demo

| Step | Expected result |
| --- | --- |
| Inspect the comparison | The incumbent DF-30 meets all three gates. USD 3.60/kg as supplied at 30 wt% active gives USD 12.00/kg active. |
| Open E04 under DF-28 | Its TDS gives a typical value of 28 wt%. The value is indicative. Lot-specific active cost remains unavailable. |
| Open E07 under DF-Blend | The SDS shows a 15–40 wt% ingredient disclosure. The active assay still requires verification. |
| Open the trial brief for DF-Blend | The brief requests an active assay and a matched bench performance test. |
| Add DF-28 active-content evidence | Enter a reviewed CoA result of 28 wt% for lot B2811, matching method `Supplier active assay A-01`. Provide a synthetic source title, revision, locator and quote. The grade now meets the gates and its active-equivalent cost is USD 10.89/kg. |
| Export the project | JSON preserves evidence, gates, inputs and review status. Import it to resume. CSV exports comparison rows and source IDs. The text brief exports the selected candidate's follow-up tasks and supporting excerpts. |

## Evidence and calculations

- Each source records a grade, property, evidence type, value or range, method, lot when applicable, source title, revision, locator, excerpt and reviewer flag.
- A gate uses a reviewed single-value CoA or laboratory result for the selected lot and same method label. A conflict holds that property for review. The app compares method text after normalizing case and spacing. Reviewers confirm the underlying methods and conditions are comparable.
- TDS/PDS values and supplier specifications provide context. SDS ingredient ranges describe disclosures. Neither establishes the measured active content of a selected lot.
- Active-equivalent cost = delivered price per kg as supplied ÷ measured active weight fraction. Comparisons assume a common USD and mass basis. This is a concentrate cost calculation. Equivalent performance and effective treatment cost still depend on dose-response and matched tests.
- The prototype uses three configurable gates and supports an incumbent and up to three candidates. It accepts manually entered excerpts and saved JSON project files. PDF parsing, automatic unit conversion, digital signatures, and LIMS/ERP integration are outside this release.
- Inputs remain local to the open browser page. Save a project before closing the tab. The public build contains only synthetic records.

## Grok integration

The **Trial brief** tab creates an optional manual prompt with grade IDs, screening criteria, evidence IDs, numeric values or ranges and review status. It omits supplier names, product names, lot identifiers, prices, method labels and raw excerpts. Numeric results may still be commercially sensitive. Users can inspect the full packet before transferring it.

The planned API release would use an authenticated server route and the [xAI Responses API](https://docs.x.ai/developers/rest-api-reference/inference/responses). The user would explicitly select excerpts for extraction. The route would request structured evidence suggestions containing source IDs, quoted spans, properties, values, units and qualifiers. It would reject unknown source IDs, quotes absent from the submitted excerpt and invalid fields, then show the remaining suggestions for human review. Pass/fail, evidence eligibility and costs remain deterministic. The current build makes no AI calls. See [BUILDERS.md](BUILDERS.md) for the integration proposal, evaluation plan and demo script.

## GitHub and Vercel

The included GitHub Actions workflow runs tests and builds. Import the repository into [Vercel](https://vercel.com/new) to build and serve `dist` using the included `vercel.json`. A direct static deployment of the built `index.html` is also supported. No environment variables are required for the demo.

| Path | Purpose |
| --- | --- |
| `site/engine.js` | Evidence validation, lot and method matching, screening, costs, exports and review packet |
| `site/app.js` | Comparison, source editor, trial brief and project files |
| `site/index.html`, `site/style.css` | Responsive browser interface |
| `test/engine.test.js` | Tests for evidence and calculation rules |
| `BUILDERS.md` | Builder application text and demonstration script |
