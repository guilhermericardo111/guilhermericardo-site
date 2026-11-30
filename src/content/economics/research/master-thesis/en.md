---
title: "“One Size Fits All”? Monetary Policy, Inequality and the Core–Periphery Divide in the Euro Area"
subtitle: "Master’s dissertation in Economics · Iscte Business School · September 2025"
summary: "This dissertation examines how the European Central Bank’s (ECB) single monetary policy asymmetrically affects income inequality in core and peripheral euro area countries."
date: 2025-09-01
featured: true
researchType: dissertation
researchStatus: completed
researchQuestion: "How does the European Central Bank’s single monetary policy asymmetrically affect income inequality in core and peripheral euro area countries?"
tags: ["Inequality", "Monetary policy", "European Central Bank", "Core–Periphery", "Unconventional policy", "PVAR"]
fullText:
  label: "Read the full dissertation (Iscte repository)"
  href: "https://repositorio.iscte-iul.pt/entities/publication/e422107f-6834-4a17-ad78-0369ebf6805a"
---
## Abstract
This dissertation examines how the European Central Bank’s (ECB) single monetary policy asymmetrically affects income inequality in core and peripheral euro area countries. Using quarterly data from 2002 to 2022, we estimate several Panel Vector Autoregression (PVAR) specifications that combine three policy instruments – interest rates, the Wu and Xia shadow rate, and quantitative easing – with three inequality metrics: the Gini coefficient, the Bottom 50% income share, and the Top 1% income share. The analysis distinguishes between direct transmission effects and indirect effects via the financial and labor market channels, presenting results separately for core and periphery.

A key distinction is made between the full-sample interest rate model (2002Q1–2022Q4) and a post-crisis version (2012Q1–2022Q2). The former provides a long-run perspective, while the latter aligns with the ECB’s zero lower bound environment and enables comparison with unconventional monetary policy tools.

The findings reveal clear regional heterogeneity. In the full-sample model, monetary tightening reduces inequality in the core but increases it in the periphery through indirect channels. In the post-crisis model, this pattern reverses, with rate hikes widening inequality in the core and narrowing it in the periphery. Shadow rate shocks show weaker, mostly indirect effects, with opposite signs across regions. Quantitative easing strongly reduces inequality in the periphery but widens it in the core, with gains concentrated at the top.

Overall, the results show that a “one size fits all” monetary policy produces markedly different – and often opposing – distributional outcomes, underscoring the need for region-specific fiscal policies.

**Keywords:** Inequality; Monetary Policy; European Central Bank; Core–Periphery; Unconventional Policy

**JEL codes:** E52; E58

<div lang="pt">

## Resumo
Esta dissertação analisa como a política monetária única do Banco Central Europeu (BCE) afeta de forma assimétrica a desigualdade de rendimentos entre países centrais (core) e periféricos da área do euro. Com dados trimestrais de 2002 a 2022, estimam-se várias especificações de Panel Vector Autoregression (PVAR) que combinam três instrumentos de política – taxas de juro, a shadow rate de Wu e Xia e o Quantitative Easing – com três métricas de desigualdade: o coeficiente de Gini, a quota dos 50% mais baixos e a do 1% do topo. A análise distingue efeitos diretos e indiretos, através dos canais financeiro e laboral, apresentando resultados separadamente para core e periferia.

Uma distinção central é feita entre o modelo de taxas de juro da amostra completa (2002Q1–2022Q4) e uma versão pós-crise (2012Q1–2022Q2). O primeiro fornece uma perspetiva de longo prazo, enquanto o segundo permite comparação com políticas não convencionais.

Os resultados mostram heterogeneidade regional. No modelo completo, o aperto monetário reduz a desigualdade no core, mas aumenta-a na periferia. No pós-crise, o padrão inverte-se: subidas das taxas ampliam a desigualdade no core e reduzem-na na periferia. Os choques da shadow rate têm efeitos fracos e sobretudo indiretos, com sinais opostos entre regiões. Já o Quantitative Easing reduz a desigualdade na periferia, mas alarga-a no core, beneficiando o topo da distribuição.

Conclui-se que a política monetária de “one size fits all” gera resultados distintos – e por vezes opostos – reforçando a necessidade de políticas fiscais adaptadas às condições de cada região.

**Palavras-chave:** Desigualdade; Política Monetária; Banco Central Europeu; Core-Periferia; Política Monetária Não Convencional

</div>

## Data and variables
**Sample.** Eleven euro area countries: ten of the eleven founding members of the Economic and Monetary Union – Austria, Belgium, Finland, France, Germany, Ireland, Italy, the Netherlands, Portugal and Spain, excluding Luxembourg because of its small size and unique economic characteristics – plus Greece, reflecting its long-standing membership and relevance to euro area dynamics.

**Core and periphery.** Countries are classified by their average Gini coefficient over 2002–2022. Those with an average below 30 are core (from lowest to highest Gini: Finland, Belgium, the Netherlands, Austria, Germany and France); those above 30 are periphery (Ireland, Portugal, Spain, Greece and Italy).

**Frequency.** Quarterly data, 2002Q1 to 2022Q4. Inequality measures were originally available only annually, so linear interpolation converts them into quarterly series.

**Variables**

- **Inequality:** the Gini coefficient, from the Standardized World Income Inequality Database (SWIID), as the primary indicator; and, from the World Inequality Database (WID), the income share of the Top 1% and of the Bottom 50%.
- **Conventional monetary policy:** the ECB deposit facility rate, as a proxy for the interest rate, based on quarterly averages.
- **Unconventional monetary policy:** the total size of the ECB’s balance sheet (as a proxy for quantitative easing), and the shadow interest rate developed by Wu and Xia, which extends the concept of interest rates into the negative lower bound period.
- **Labor market channel and macroeconomic control:** the unemployment rate, from Eurostat.
- **Financial asset price channel:** national stock market indices – ATX (Austria), BEL 20 (Belgium), OMX 30 (Finland), CAC 40 (France), DAX (Germany), ATHEX (Greece), ISEQ (Ireland), FTSE MIB (Italy), AEX (Netherlands), PSI 20 (Portugal) and IBEX 35 (Spain).

## Methodology
**Direct and indirect channels.** The direct channels are those where monetary policy impacts the Gini index directly – through interest rates (in the interest rate and shadow rate models) or through quantitative easing, captured by movements in the ECB’s balance sheet. The indirect channels involve variables influenced by monetary policy that then affect inequality: financial indexes represent the asset price channel, and the unemployment rate represents the labor market channel.

**Model.** A separate Panel Vector Autoregression (PVAR), following Abrigo and Love (2016), is estimated for each policy type, and separately for core and periphery countries. Combining four model variants, three inequality measures and two country groups gives 24 specifications. The baseline model is:

```
Y(i,t) = A1 · Y(i,t−1) + μ(i) + λ(t) + ε(i,t)
```

where Y(i,t) is the vector of endogenous variables for country i at time t: the monetary policy variable, the financial asset price index, the unemployment rate and the inequality variable. Variables are ordered by their expected speed of reaction to monetary policy shocks, with the monetary policy variable first and inequality last. Fixed effects are removed through forward orthogonal deviations (Arellano and Bover, 1995).

**Four model variants**

| Model | Time horizon |
|---|---|
| Interest rates – full sample | 2002Q1 to 2022Q4 |
| Interest rates – post-crisis | 2012Q1 to 2022Q2 |
| Shadow rates | 2012Q1 to 2022Q2 |
| Quantitative easing (QE) | 2012Q1 to 2022Q2 |

The post-crisis horizon starts in 2012, with the onset of the zero lower bound in the euro area, and matches that of the unconventional policy models. The QE model starts in 2012 to capture the early stages of balance sheet expansion, before the Asset Purchase Programme was announced in January 2015.

**Specification and diagnostics.** The endogenous variables are the first-differenced policy rate (or shadow rate), the log-differenced financial index, the first-differenced unemployment rate and the inequality measure (Gini, Top 1% or Bottom 50%), each estimated in a separate regression; the QE model uses the ECB’s total assets in log-first differences. The optimal lag length is chosen with the MBIC, MAIC and MQIC information criteria, favoring the lower lag when criteria diverge, and also considering the quality of the impulse response functions. Unit root tests (first and second generation) confirm that all variables are stationary, and model stability is verified by checking that all eigenvalues lie strictly within the unit circle.

**Interpreting the results.** Three tools complement the estimations: Granger causality tests (Wald tests), impulse response functions (IRFs) with bootstrapped 95% confidence intervals from 200 Monte Carlo simulations over a 10-quarter horizon, and forecast error variance decompositions (FEVDs).

## Results
*A summary of the results chapter. The tables, impulse response graphs and full discussion are in the complete dissertation.*

Results are presented for the four models, separately for core and periphery countries. For each model, the dissertation reports Granger causality tests, impulse response functions (IRFs) and forecast error variance decompositions (FEVDs), using the Gini coefficient as the main inequality measure, complemented by the income shares of the Top 1% and the Bottom 50%.

**At a glance: the effect on the Gini coefficient**

| Policy shock | Core | Periphery |
|---|---|---|
| Interest rate hike, full sample (2002–2022) | Inequality falls, briefly | No significant direct effect |
| Interest rate hike, post-crisis (2012–2022) | Inequality rises | Inequality falls |
| Shadow rate shock (2012–2022) | Weak decline | Weak, modest increase |
| Quantitative easing (2012–2022) | Inequality rises | Inequality falls |

**Interest rates – full sample (2002Q1–2022Q4)**

- In the core, interest rates Granger-cause inequality, a direct relationship. In the periphery, inequality is Granger-caused only by the two indirect channels: financial indexes and the unemployment rate.
- Core: an interest rate hike leads to an immediate decline in the Gini coefficient, which fades by the fourth period. The income shares of both the Bottom 50% and the Top 1% increase, but the Bottom 50% rises more strongly and earlier, so the income distribution narrows temporarily. The Gini coefficient is largely self-driven (84.37% of its own variation), with interest rates contributing 8.9%, financial indexes 0.6% and unemployment 0.07%.
- Periphery: there is no significant Gini response to interest rate shocks. Inequality is more sensitive to labor market dynamics: unemployment explains 63.08% of the variance of the Gini coefficient, financial indexes 3.7% and interest rates 1.37%. Unemployment shocks weigh on the Bottom 50%, and financial market shocks raise the Top 1% share while lowering the Bottom 50% share.

**Interest rates – post-crisis (2012Q1–2022Q2)**

- The direction of the effects reverses. In the core, a rate hike now leads to an immediate and persistent rise in the Gini coefficient. In the periphery, the same shock produces a sustained decline.
- In the core, interest rates explain 3.8% of the Gini variance (financial indexes 6.2%, unemployment 1.4%). In the periphery they explain 4.2% (financial indexes 10.5%, unemployment 6.9%), so the periphery’s direct sensitivity to interest rates has increased while the weight of the unemployment channel has decreased.
- Income shares, core: interest rates Granger-cause both the Bottom 50% and the Top 1% shares, and a contractionary shock lowers the Bottom 50% share while raising the Top 1% share, so hikes now widen inequality, with gains going to the highest earners. Interest rate shocks account for 8.7% of the variation in the Bottom 50% share and 4.2% in the Top 1% share.
- Income shares, periphery: interest rates Granger-cause the Bottom 50% share but not the Top 1% share. A hike produces a sustained increase in the Bottom 50% share and a small, short-lived decline in the Top 1% share. The confidence intervals are wide, so the dissertation advises treating the strength of this evidence with caution.
- The dissertation suggests the shift may be partly explained by the economic and institutional changes that followed the euro area crisis, which reshaped financial markets, labor conditions and household finances.

**Shadow rates (2012Q1–2022Q2)**

- The shadow rate does not Granger-cause the Gini coefficient in either group, while the indirect channels do: unemployment in the core, and both financial assets and unemployment in the periphery.
- The direct effect is weak, with wide confidence intervals, especially in the periphery. In the core, a shadow rate shock leads to a decline in the Gini coefficient; in the periphery, it leads to an increase.
- Over a 10-period horizon, the shadow rate accounts for 17.98% of the Gini variance in the core, more than financial markets (3%) and unemployment (4.47%), so its influence grows over time. In the periphery, unemployment accounts for 31.4% of the Gini variance and financial index shocks for 24.3%, against 3.6% for the shadow rate.
- Income shares: in the core, an unemployment shock lowers the Bottom 50% share and slightly raises the Top 1% share, while financial asset shocks lower both; the shadow rate itself has a marginally positive direct effect on both. In the periphery, unemployment and financial index shocks lower the Bottom 50% share and, to a lesser extent and with lower significance, the Top 1% share. Inequality rises not because the top earners benefit, but because economic conditions disproportionately harm lower-income groups.

**Quantitative easing (2012Q1–2022Q2)**

- Expansion of the ECB’s balance sheet Granger-causes the Gini coefficient in both regions, so the direct channel of QE matters across the euro area. Unemployment is a second driver in the core, and financial market shocks in the periphery.
- Core: an expansionary QE shock increases the Gini coefficient. Periphery: the same stimulus produces a statistically significant decrease.
- QE shocks account for 53% of the Gini variance in the periphery, more than its own past values (14.7%), against 6.4% in the core, where it is nonetheless the most important external driver, followed by unemployment at 2.4%.
- Income shares, core: QE leads to a decline in the Bottom 50% share and a slight increase in the Top 1% share, suggesting mild regressive effects. It explains 3.18% of the Bottom 50% variation and 1.13% of the Top 1%.
- Income shares, periphery: QE leads to a statistically significant increase in the Bottom 50% share, explaining 45.7% of its variation, while the Top 1% share rises slightly (QE explains 2.4% of its variation). The net effect is equalizing.
- Indirect channels: in the core, a positive unemployment shock slightly reduces the Gini coefficient, which may reflect a compositional effect, and financial index shocks have virtually no effect. In the periphery, rising unemployment marginally increases inequality, and rising financial asset prices are associated with higher inequality, although the overall effect of QE there remains inequality-reducing.
- The income share estimates have wider confidence intervals than the Gini estimates in both regions, so the direction is clear but the estimates are somewhat less precise.

## Conclusion
This study investigates how the ECB’s single monetary policy asymmetrically affects inequality in core and peripheral euro area countries. To address this question, we estimate 24 PVAR model specifications, combining three types of monetary policy – interest rates (estimated for the full sample and a post-crisis sub-sample), the Wu and Xia shadow rate, and quantitative easing – with three inequality metrics (Gini coefficient, Bottom 50% income share, and Top 1% income share) across two regional groups: core and periphery.

The results reveal clear asymmetries in the distributional effects of monetary policy. In the full-sample interest rate model, monetary tightening reduces inequality in the core, primarily through direct channels, while in the periphery the direct channel is negligible and both indirect channels – financial asset prices and unemployment – act to increase inequality. In contrast, the post-crisis interest rate model shows not only persistent heterogeneity between regions but also a marked shift relative to the full-sample results: higher interest rates now widen inequality in the core and reduce it in the periphery, effectively reversing the earlier pattern.

We started the unconventional monetary policy analysis by examining the shadow rate model, which serves as a proxy for the ECB’s policy stance during the zero lower bound period. The results show that its direct effect on inequality is relatively weak in both core and peripheral euro area countries, although the direction differs: in the core, shadow rate shocks lead to a gradual decline in the Gini coefficient, while in the periphery they result in a modest increase. In both regions, however, the main drivers of inequality are indirect channels – particularly financial markets and the labor market – which tend to amplify disparities, most notably by reducing the income share of the Bottom 50%. In the core, the influence of the shadow rate becomes more noticeable over the medium term, as indicated by the FEVDs, but it still remains secondary to these indirect effects. Overall, these findings indicate that, unlike in the post-crisis interest rate model where the direct effects on inequality were more pronounced, the shadow rate’s influence is weaker and relies more heavily on indirect transmission mechanisms.

The QE results confirm yet another layer of regional asymmetry. In the periphery, asset purchases and liquidity injections act as a powerful equalizing force, lowering inequality through both a decline in the Gini coefficient and an increase in the Bottom 50% income share, while the Top 1% remains broadly unaffected. In the core, however, the same policy widens inequality, as the Bottom 50% share falls and the Top 1% share rises, pointing to an upward redistribution of income. These patterns suggest that QE transmits primarily through labor market and credit channels in the periphery, benefiting lower-income households, whereas in the core the gains accrue disproportionately to wealthier groups through asset price channels. This stark contrast reinforces the broader conclusion that the ECB’s single monetary policy can have fundamentally different – and even opposing – distributional consequences across regions.

This work contributes to the literature by examining how three different types of monetary policy affect inequality in a core–periphery framework within the Euro Area. Unconventional monetary policy, which remains relatively underexplored in this setting, is assessed not only through its effects on the Gini coefficient but also using Piketty’s income percentiles, adding robustness and depth to the findings. The results consistently reveal that the distributional effects of monetary policy are heterogeneous across regions, with structural and institutional differences playing a central role. Peripheral countries tend to be more affected by indirect channels – financial markets and the labor market – likely due to their greater dependence on labor income and higher wealth concentration at the top. In contrast, in the core, the direct transmission channel exerts a stronger influence, suggesting that monetary policy impacts these economies more immediately through interest rate changes.

The main limitation of this study is the lack of quarterly inequality data, which can reduce the robustness of the results. Future research would benefit from higher-frequency data to better match the timing of monetary policy variables. Further studies could also explore a broader set of income and wealth distribution metrics, investigate other potential transmission channels such as housing markets and fiscal interactions, and assess whether similar patterns emerge in other monetary unions or regions with comparable core–periphery dynamics.

From a policy perspective, the findings highlight that monetary policy alone is unlikely to deliver consistent and equitable outcomes across all regions. Since its distributional effects vary sharply between the core and the periphery, policymakers should consider complementing monetary interventions with targeted fiscal policies tailored to each country’s structural conditions. National fiscal measures – such as progressive taxation or social transfers – could help counteract the regressive effects of monetary tightening in some regions while reinforcing its progressive effects in others. In this sense, the evidence presented here reinforces a simple but important lesson for the Euro Area: when it comes to addressing inequality, one size does *not* fit all.
