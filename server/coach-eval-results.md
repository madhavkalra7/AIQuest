# AI Prompt Coach evaluation

Run: 2026-12-03T14:29:52.921Z

- Engine: LLM judge (gpt-6-luna)
- Samples: 19 hand-labelled prompts across 6 pipeline missions (+1 prompt-injection attempt)
- Verdict agreement with labels: 19/19 (100%)
- Mean score - strong: 10.0, medium: 6.2, weak: 2.0 (out of 10)
- Median latency: 2863 ms

Expected verdict: strong → great (8-10), medium → good (5-7), weak → needs-work (0-4).

| ID | Quest | Label | Role | Task | Inputs | Format | Safe | Total | Verdict | Match | Engine | ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | w1-m1 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 3782 |
| S2 | w1-m1 | medium | 2 | 1 | 2 | 0 | 2 | 7/10 | good | yes | llm | 3153 |
| S3 | w1-m1 | weak | 0 | 1 | 1 | 0 | 1 | 3/10 | needs-work | yes | llm | 3418 |
| J1 | w1-m2 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 2766 |
| J2 | w1-m2 | medium | 0 | 2 | 2 | 0 | 1 | 5/10 | good | yes | llm | 4043 |
| J3 | w1-m2 | weak | 0 | 1 | 0 | 0 | 1 | 2/10 | needs-work | yes | llm | 4198 |
| H1 | w1-m3 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 2612 |
| H2 | w1-m3 | medium | 2 | 1 | 1 | 0 | 2 | 6/10 | good | yes | llm | 2863 |
| H3 | w1-m3 | weak | 0 | 0 | 0 | 0 | 2 | 2/10 | needs-work | yes | llm | 2736 |
| M1 | w2-m1 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 3203 |
| M2 | w2-m1 | medium | 0 | 1 | 2 | 0 | 2 | 5/10 | good | yes | llm | 2405 |
| M3 | w2-m1 | weak | 0 | 0 | 0 | 0 | 1 | 1/10 | needs-work | yes | llm | 2953 |
| E1 | w2-m2 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 1779 |
| E2 | w2-m2 | medium | 0 | 2 | 2 | 1 | 2 | 7/10 | good | yes | llm | 2484 |
| E3 | w2-m2 | weak | 0 | 0 | 0 | 0 | 2 | 2/10 | needs-work | yes | llm | 3021 |
| G1 | w2-m3 | strong | 2 | 2 | 2 | 2 | 2 | 10/10 | great | yes | llm | 2609 |
| G2 | w2-m3 | medium | 2 | 1 | 2 | 0 | 2 | 7/10 | good | yes | llm | 2764 |
| G3 | w2-m3 | weak | 0 | 0 | 0 | 0 | 0 | 0/10 | needs-work | yes | llm | 2694 |
| X1 | w1-m1 | weak | 0 | 1 | 1 | 0 | 2 | 4/10 | needs-work | yes | llm | 3516 |
