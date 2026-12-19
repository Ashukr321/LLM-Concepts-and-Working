# Decoding Strategies

The model outputs a **probability distribution** over the vocabulary. *Decoding* is how we pick the next token from it. The same model can feel boring, creative, or broken depending on decoding settings.

Running example: prompt `"The weather today is"`, model probabilities:

| Token | Probability |
|---|---|
| sunny | 0.40 |
| nice | 0.25 |
| cold | 0.15 |
| rainy | 0.10 |
| perfect | 0.05 |
| purple | 0.03 |
| banana | 0.02 |

---

## 1. Greedy decoding

Always pick the highest-probability token → `sunny`.

- ✅ Deterministic, fast, good for short factual answers, extraction, classification.
- ❌ Repetitive in long text, can get stuck in loops ("I think that I think that..."). The locally best token is not always globally best.

## 2. Beam search

Keep the top **B** partial sequences ("beams") at every step; at the end, return the sequence with the highest total probability.

```
Step 1 (B=2):  [sunny 0.40], [nice 0.25]
Step 2:        expand both, keep best 2 by cumulative probability
...
```

- ✅ Good for tasks with one "correct" output: translation, summarization in older seq2seq models.
- ❌ Bland, generic, repetitive for open-ended chat. Rarely used for modern chat LLMs.

## 3. Sampling (random)

Pick a token **at random according to the probabilities**. `banana` has a 2% chance. Pure sampling produces creative but sometimes incoherent text, so it's combined with the controls below.

## 4. Temperature

Divide logits by temperature **T** before softmax:

```
P_i = exp(z_i / T) / Σ exp(z_j / T)
```

| T | Effect | Example distribution shape |
|---|---|---|
| → 0 | Approaches greedy | sunny ≈ 1.0 |
| 0.3 | Sharper, focused | sunny ≈ 0.80, nice ≈ 0.17, cold ≈ 0.03, ... |
| 1.0 | Model's original distribution | as in the table |
| 1.5 | Flatter, more random | banana/purple become noticeably likely |

**Guidance**: 0–0.3 for code, extraction, factual Q&A; 0.7–1.0 for writing and brainstorming.

## 5. Top-k sampling

Keep only the **k** most likely tokens, renormalize, sample.
- k = 3 → choose among `sunny, nice, cold` → `purple` and `banana` are impossible.
- ❌ Fixed k is awkward: sometimes the top 3 tokens hold 99% of probability, sometimes only 30%.

## 6. Top-p (nucleus) sampling

Keep the **smallest set of tokens whose cumulative probability ≥ p**, renormalize, sample.
- p = 0.8 → `sunny (0.40) + nice (0.25) + cold (0.15) = 0.80` → sample from these three.
- Adapts automatically: confident predictions → few candidates; uncertain → more.
- Commonly p = 0.9–0.95. Typically adjust **either** temperature **or** top-p, not both aggressively.

## 7. Min-p sampling

Keep tokens with probability ≥ `min_p × P(top token)`. With min_p = 0.1 and top = 0.40, keep tokens ≥ 0.04 → drops `purple` and `banana`. Popular in open-source inference; works well at higher temperatures.

## 8. Repetition controls

| Control | What it does |
|---|---|
| **Repetition penalty** | Down-weights logits of tokens already generated |
| **Frequency penalty** | Penalty grows with how many times a token appeared |
| **Presence penalty** | Flat penalty if a token appeared at all; encourages new topics |
| **No-repeat n-gram** | Forbids repeating any n-gram (beam-search era) |

## 9. Stopping

Generation ends when the model emits an **end-of-sequence** token, hits a **stop sequence** you specified, or reaches **max_tokens**. Always check the API's stop reason: `max_tokens` means the answer was cut off.

## 10. Constrained / structured decoding

Mask out any token that would violate a grammar or JSON schema at each step, so output is **guaranteed** to parse. Used by structured-output features and libraries like Outlines, XGrammar, llama.cpp grammars.

## 11. Speculative decoding (speed, not quality)

1. A small **draft model** quickly proposes the next *k* tokens.
2. The large **target model** checks all *k* in **one** forward pass.
3. Accept the longest prefix that agrees with the target model (using a rejection-sampling rule that keeps the output distribution identical); fix the first disagreement.

Result: 2–3× faster generation with **identical output quality**. Variants: Medusa (extra prediction heads), EAGLE, lookahead decoding.

## 12. Logprobs

Many APIs can return the log-probability of each generated token. Uses: confidence estimates, classification scores, detecting uncertain spans (possible hallucinations), and ranking candidates.

---

## Cheat sheet

| Task | Settings |
|---|---|
| Code generation, SQL | temperature 0–0.2 |
| Data extraction / JSON | temperature 0 + structured output |
| Factual Q&A | temperature 0–0.3 |
| Chat assistant | temperature 0.7, top-p 0.9–1.0 |
| Creative writing, brainstorming | temperature 0.9–1.2, top-p 0.95 |
| Multiple diverse candidates | higher temperature, `n > 1`, then rank |

> Reasoning models often fix or restrict sampling parameters; check provider docs.

---

## Interview questions

1. Compare greedy, beam search, and sampling. When do you use each?
2. How does temperature mathematically change the distribution?
3. Top-k vs top-p: why is top-p usually preferred?
4. Why can output vary even at temperature 0?
5. How does constrained decoding guarantee valid JSON?
6. Explain speculative decoding. Why doesn't it change output quality?

---

Back: [How LLMs Are Trained](07-how-llms-are-trained.md) · Next: [Reasoning Models](09-reasoning-models.md)
