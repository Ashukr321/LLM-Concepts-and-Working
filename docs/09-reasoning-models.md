# Reasoning Models

## 1. The problem

A standard LLM spends the **same amount of computation on every token**. "2 + 2 =" and a hard competition math problem both get one forward pass per output token. For multi-step problems, answering immediately often fails.

**Key idea:** let the model **generate intermediate reasoning tokens** before the final answer. More tokens = more computation = better answers on hard problems.

---

## 2. Chain-of-Thought (CoT) prompting

Wei et al. (2022): adding worked, step-by-step examples to the prompt dramatically improved math and logic accuracy for large models.

```
Q: A cafe had 23 apples. They used 20 for lunch and bought 6 more. How many now?

Without CoT:  27           ✗
With CoT:     They started with 23. After using 20, 23 − 20 = 3.
              They bought 6 more: 3 + 6 = 9. The answer is 9.   ✓
```

**Zero-shot CoT** (Kojima et al., 2022): just add *"Let's think step by step."*

Why it works:
- Each reasoning token is another forward pass: the model gets "scratch space" to store intermediate results.
- Breaks a hard problem into easier sub-steps the model has seen in training.

---

## 3. Techniques built on CoT

| Technique | Idea |
|---|---|
| **Self-consistency** | Sample many reasoning paths (temperature > 0), take a **majority vote** on the final answer |
| **Tree of Thoughts** | Explore multiple reasoning branches, evaluate partial solutions, backtrack |
| **Least-to-most** | Decompose into sub-questions, solve in order |
| **ReAct** | Interleave reasoning with **tool calls** (search, calculator, code) and observations |
| **Self-refine / reflection** | Generate → critique own answer → revise |
| **Program-of-Thought** | Write code to compute the answer, execute it |

---

## 4. Reasoning ("thinking") models

Starting in late 2024 (OpenAI o1, then DeepSeek-R1, Claude extended thinking, Gemini thinking models, Qwen QwQ and others), models were **trained** to reason, not just prompted to.

### How they're trained

1. Start from a strong base / chat model.
2. Large-scale **reinforcement learning with verifiable rewards (RLVR)**: math with known answers, code with unit tests, puzzles.
3. The model produces a long reasoning trace, then an answer; **only the answer is graded**.
4. Over training, useful behaviors emerge: re-checking, "wait, that's wrong", trying another approach, breaking problems down. DeepSeek-R1-Zero showed these appear from pure RL with simple rewards (GRPO).
5. Often distilled: reasoning traces from a big model are used to fine-tune smaller models.

### How they behave

- Produce a (sometimes hidden or summarized) **thinking** section before answering.
- Thinking can be thousands to tens of thousands of tokens.
- Many APIs expose a **thinking budget / reasoning effort** setting.

---

## 5. Test-time compute scaling

Classic scaling: better models via more **training** compute.
New axis: better answers via more **inference** compute.

```
Accuracy
   ▲
   │                    ●──── reasoning model, long thinking
   │              ●
   │        ●
   │   ●──────────────────── standard model
   └─────────────────────────────► thinking tokens / samples
```

Ways to spend test-time compute:
- Longer reasoning chains (sequential).
- More samples + voting or a verifier picking the best (parallel, "best-of-N").
- Search over steps guided by a process reward model.

---

## 6. When to use a reasoning model

| Use reasoning models for | Use standard models for |
|---|---|
| Math, logic, competitive programming | Simple Q&A, chit-chat |
| Complex debugging, multi-file code changes | Classification, extraction |
| Planning, multi-step agent tasks | Summarization, rewriting |
| Analysis with many constraints | Low-latency, high-volume requests |

Trade-offs: **higher latency and cost** (thinking tokens are billed), sometimes "overthinking" simple questions.

**Prompting tips for reasoning models**
- Give clear goals and constraints; you usually don't need "think step by step".
- Fewer rigid step-by-step instructions; let the model plan.
- Set the thinking budget according to difficulty.

---

## 7. Limitations and open questions

- **Faithfulness**: the written reasoning may not reflect what actually drove the answer; models can reach answers via shortcuts and rationalize.
- **Verifiable domains only**: RL works best where answers can be checked automatically; open-ended reasoning is harder to reward.
- **Cost**: long traces are expensive.
- **Errors still compound**: one wrong step can derail the chain.

---

## Interview questions

1. Why does chain-of-thought improve accuracy? Explain in terms of computation.
2. What is self-consistency?
3. How are reasoning models trained differently from chat models?
4. What is test-time compute scaling?
5. When would you *not* use a reasoning model?
6. Is the chain of thought a faithful explanation of the model's reasoning?

---

Back: [Decoding Strategies](08-decoding-strategies.md) · Next: [LLM Architectures in Detail](10-llm-architectures.md)
