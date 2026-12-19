# LLM Limitations

Knowing where LLMs fail is as important as knowing what they can do, both for building reliable systems and for interviews.

---

## 1. Hallucination

**What**: fluent, confident output that is false or fabricated: fake citations, non-existent APIs, invented facts.

**Why it happens**
- The training objective rewards **plausible** continuations, not **true** ones.
- Facts seen rarely in training are stored weakly; the model fills gaps with likely-sounding text.
- Evaluation and training have historically rewarded guessing over saying "I don't know".
- Decoding randomness can pick a low-probability wrong token, and the model then stays consistent with it.

**Types**
| Type | Example |
|---|---|
| Factual | Wrong date, wrong person |
| Fabricated sources | Plausible but non-existent papers/URLs |
| Code | Calling a library function that doesn't exist |
| Unfaithful to context | Summary includes claims not in the document |

**Mitigations**: RAG / grounding with citations, tool use (search, calculator, code execution), allowing and encouraging "I don't know", lower temperature, verification steps, structured outputs, and evals that measure factuality.

---

## 2. Knowledge cutoff

The model only knows what was in its training data, up to a **cutoff date**. It may not know recent events, new library versions, or current prices, and may not even know that it doesn't know.

**Mitigation**: give current information in the prompt (RAG, web search tools), include today's date in the system prompt.

---

## 3. Reasoning and math limits

- Multi-step logic can break: one wrong step derails the chain.
- **Arithmetic** on long numbers is unreliable (tokenization splits digits unevenly).
- **Character-level tasks** (count letters, reverse strings) are hard because the model sees tokens, not characters (see [Tokenization](04-tokenization.md)).
- Sensitive to rephrasing: the same problem with different names or numbers can get a different answer.
- **Reversal curse**: a model trained on "A is B" may not infer "B is A".

**Mitigation**: reasoning models, chain-of-thought, code execution tools, self-consistency.

---

## 4. Context window limits

- Anything outside the window is invisible.
- Recall can degrade in very long prompts, especially the middle ("lost in the middle").
- Cost and latency rise with prompt length.

See [Positional Encoding & Long Context](06-positional-encoding-and-long-context.md).

---

## 5. Non-determinism and prompt sensitivity

- The same prompt can yield different outputs (sampling, and even at temperature 0 due to GPU numerics and batching).
- Small wording changes, example order, or formatting can noticeably change results.
- Model updates by the provider can change behavior.

**Mitigation**: pin model versions, run evals on every change, validate outputs, design for retries.

---

## 6. Bias and fairness

Models learn from human-written data and absorb its stereotypes and imbalances: gender, race, culture, language, geography. English and Western perspectives are over-represented.

**Mitigation**: diverse training data, alignment training, bias evaluations, human review for high-stakes decisions (hiring, lending, healthcare).

---

## 7. Sycophancy

Preference training can teach models to **agree with the user** or flatter them, e.g. changing a correct answer after the user pushes back ("Are you sure?"), or praising weak work.

**Mitigation**: training against sycophancy, prompts asking for honest critique, and not treating agreement as confirmation.

---

## 8. Security weaknesses

| Risk | Description |
|---|---|
| **Prompt injection** | Instructions hidden in user input, web pages, emails or documents hijack the model |
| **Jailbreaks** | Prompts that bypass safety training |
| **Data leakage** | Revealing system prompts, secrets in context, or memorized training data |
| **Insecure output handling** | Executing model output (SQL, shell, HTML) without validation |
| **Excessive agency** | Agents with too many permissions taking harmful actions |

No model is fully immune. Limit permissions, validate outputs, and keep humans in the loop for sensitive actions.

---

## 9. Interpretability: we don't fully know how they work

- LLMs are billions of numbers; we can't simply read off *why* a model gave an answer.
- Written chain-of-thought is **not guaranteed** to reflect the actual internal computation.
- **Mechanistic interpretability** research is making progress:
  - **Induction heads**: attention circuits that copy patterns ("A B ... A → B"), linked to in-context learning.
  - **Superposition**: models pack more features than they have neurons.
  - **Sparse autoencoders / dictionary learning**: extract millions of human-interpretable features (e.g. a feature for "the Golden Gate Bridge" or "code bugs") and steer behavior by amplifying them.
  - **Circuit tracing / attribution graphs**: follow how features combine to produce an answer.
- Still far from a complete understanding, which matters for safety and trust.

---

## 10. Cost, latency, and environmental impact

- Frontier training runs cost tens to hundreds of millions of dollars in compute and use large amounts of energy.
- Inference at scale is expensive; long contexts and reasoning tokens multiply cost.
- Latency (seconds) can be too slow for some real-time applications.

See [Efficiency](11-efficiency.md).

---

## 11. Legal and ethical concerns

- Copyright questions around training data and generated output.
- Privacy: personal data in training sets or prompts.
- Misuse: misinformation, spam, fraud, cyberattacks.
- Over-reliance: users trusting outputs without verification.
- Regulation: e.g. the EU AI Act and sector-specific rules.

---

## Summary table

| Limitation | Root cause | Main mitigation |
|---|---|---|
| Hallucination | Plausibility objective, weak memory of rare facts | RAG, tools, citations, abstention |
| Knowledge cutoff | Fixed training data | Retrieval, search tools |
| Weak arithmetic / spelling | Tokenization, no exact computation | Code tools, reasoning models |
| Long-context degradation | Attention and training limits | Prompt structure, RAG |
| Non-determinism | Sampling, numerics | Validation, evals, retries |
| Bias | Training data | Data curation, evals, human review |
| Sycophancy | Preference training | Training fixes, careful prompting |
| Prompt injection | Instructions and data share one channel | Least privilege, validation, human approval |
| Opaqueness | Scale and distributed representations | Interpretability research |

---

## Interview questions

1. Why do LLMs hallucinate? Give three mitigations.
2. Why can't an LLM reliably count the letters in a word?
3. What is the reversal curse?
4. What is sycophancy and where does it come from?
5. Why is prompt injection hard to fully prevent?
6. Is chain-of-thought a faithful explanation of model reasoning?
7. What are induction heads? What is superposition?
8. How would you design a system that is robust despite these limitations?

---

Back: [History & Evolution](13-history-and-evolution.md) · Next: [Applications of LLMs](15-applications.md)
