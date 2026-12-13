# Formulation Evidence Workbench · Builders application draft

[Live Vercel demo](https://formulation-evidence-workbench.vercel.app) · [GitHub source](https://github.com/aslamjawed/formulation-evidence-workbench)

## What I built

I work on specialty chemical and petrochemical formulation development. A routine R&D question is whether a new raw-material grade is worth testing as a substitute. The evidence can be spread across safety data sheets, technical data sheets, certificates of analysis and laboratory records. A declared ingredient range, a typical property and a lot-specific result can look similar in a spreadsheet even though they answer different questions.

I built a browser-based workbench that compares a reference material with alternatives, records where each value comes from, checks lot and test-method alignment, and turns unresolved items into a lab trial brief. The public example compares fictional silicone defoamer grades. The same workflow can support other specialty additives with comparable active-content, viscosity and performance data.

## Where Grok fits

The prototype generates a manual review packet for Grok with trial-grade IDs, evidence IDs, numeric readings and unresolved properties. In the next release I would use the xAI Responses API to propose structured evidence rows from selected excerpts and draft follow-up lab measurements or supplier questions. Each suggestion would cite an existing source ID and an exact excerpt. The app would validate the response and let the scientist review the evidence before accepting it.

I would evaluate Grok on a synthetic test set covering typical values versus measured values, SDS ranges, mismatched lots, changed methods, conflicting CoAs, ambiguous units and missing values. I would track correct evidence classification, traceable quotes, unsupported values and actionable follow-up questions. Calculation and gate decisions remain in the deterministic software.

## Demo script

1. Show the reference grade with a reviewed 30 wt% active assay and USD 12.00/kg active-equivalent cost.
2. Open the DF-28 TDS and DF-Blend SDS evidence. Explain why each still requires a lot-specific active result.
3. Open the DF-Blend trial brief and show the requested active assay and matched performance method.
4. Generate the Grok review packet and show how evidence IDs connect a suggested test to the workbench.
5. Show the automated tests and include the GitHub repository and live Vercel demo in the application.
