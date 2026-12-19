# Evaluation & Benchmarks

"Is this model good?" has no single answer. It depends on **what** you measure and **how**. This page covers intrinsic metrics, public benchmarks, human preference rankings, and their pitfalls.

---

## 1. Intrinsic metrics

| Metric | What it measures | Notes |
|---|---|---|
| **Cross-entropy loss** | How well the model predicts held-out text | Training objective |
| **Perplexity** | `e^loss`: effective number of choices per token | Lower = better; only comparable between models with the **same tokenizer** |
| **Bits per byte** | Loss normalized by bytes of text | Tokenizer-independent comparison |

Low perplexity ≠ helpful assistant. It measures language modeling, not instruction following or truthfulness.

---

## 2. Classic text-overlap metrics

| Metric | Used for | Idea | Weakness |
|---|---|---|---|
| **BLEU** | Translation | n-gram precision vs reference | Penalizes valid paraphrases |
| **ROUGE** | Summarization | n-gram recall vs reference | Same |
| **METEOR, chrF** | Translation | Adds stems, synonyms, characters | Still surface-level |
| **BERTScore** | Generation | Embedding similarity with reference | Better, still reference-bound |
| **Exact match / F1** | Extractive Q&A | Token overlap with gold answer | Strict |

Mostly replaced by task benchmarks and LLM-as-a-judge for modern LLMs.

---

## 3. Major benchmarks

### Knowledge & general reasoning

| Benchmark | What it tests |
|---|---|
| **MMLU** | 57 subjects (law, medicine, math, history...), multiple choice. Now largely saturated |
| **MMLU-Pro** | Harder, 10 answer options, more reasoning |
| **GPQA (Diamond)** | Graduate-level science questions that are "Google-proof" |
| **Humanity's Last Exam** | Extremely hard expert questions across domains |
| **ARC (AI2 Reasoning Challenge)** | Grade-school science |
| **HellaSwag** | Commonsense sentence completion (saturated) |
| **BIG-Bench Hard** | Hard reasoning tasks |

### Math

| Benchmark | What it tests |
|---|---|
| **GSM8K** | Grade-school word problems (saturated) |
| **MATH** | Competition math |
| **AIME** | American Invitational Mathematics Examination problems |
| **FrontierMath** | Research-level math |

### Coding

| Benchmark | What it tests |
|---|---|
| **HumanEval / MBPP** | Write a Python function that passes unit tests (pass@k). Saturated |
| **LiveCodeBench** | Fresh competitive-programming problems (reduces contamination) |
| **SWE-bench (Verified)** | Fix real GitHub issues in real repos; graded by the repo's tests |
| **Terminal-Bench** | Complete tasks in a terminal environment |

### Agents & tools

| Benchmark | What it tests |
|---|---|
| **τ-bench (tau-bench)** | Customer-service agent with tools and policies |
| **GAIA** | General assistant tasks needing browsing and tools |
| **OSWorld / WebArena** | Using a computer / websites |

### Long context, truthfulness, safety

| Benchmark | What it tests |
|---|---|
| **Needle in a haystack, RULER** | Retrieval and reasoning over long contexts |
| **TruthfulQA** | Avoiding common misconceptions |
| **SimpleQA** | Short factual questions; measures hallucination |
| **HarmBench, safety evals** | Refusing harmful requests, robustness to jailbreaks |

### Multimodal

**MMMU** (college-level multimodal), **ChartQA**, **DocVQA**, **MathVista**.

---

## 4. pass@k (coding)

Generate *k* samples; the problem counts as solved if **any** passes the tests.

- **pass@1**: one try; what users experience.
- **pass@10**: shows the model *can* solve it with retries.

---

## 5. Human preference evaluation

**Chatbot Arena / LMArena**: users chat with two anonymous models side by side and vote for the better answer. Votes produce an **Elo / Bradley-Terry rating**.

- ✅ Measures what real users prefer, hard to overfit with a fixed test set.
- ❌ Biased toward style (length, formatting, confident tone); prompts skew toward certain topics; can be gamed.

---

## 6. LLM-as-a-judge

Use a strong LLM to grade outputs using a rubric.

```
You are grading an answer for factual accuracy and completeness.
Question: ...
Reference answer: ...
Candidate answer: ...
Score 1–5 and explain briefly.
```

Known biases and fixes:

| Bias | Fix |
|---|---|
| Position bias (prefers first option) | Swap order, average |
| Length / verbosity bias | Rubric explicitly ignoring length |
| Self-preference (likes its own outputs) | Use a different model family as judge |
| Inconsistent scores | Clear rubric, examples, pairwise comparisons |

Always **calibrate** the judge against a sample of human labels.

---

## 7. Why benchmark numbers can mislead

1. **Contamination**: test questions leaked into training data → inflated scores. Signs: big gap between old and newly created questions.
2. **Saturation**: once top models score ~90%+, the benchmark can't separate them.
3. **Overfitting / benchmark-maxxing**: tuning specifically for popular benchmarks.
4. **Prompt sensitivity**: few-shot format, CoT or not, and answer extraction can shift scores by several points.
5. **Different settings**: reported with different numbers of samples, tools, thinking budgets, or "best of N".
6. **Not your task**: MMLU doesn't tell you how well a model extracts fields from *your* invoices.

---

## 8. Evaluating your own LLM application

1. **Define success** per use case (accuracy, format, tone, safety, latency, cost).
2. **Build a golden dataset**: 50–500 real or realistic inputs with expected outputs or grading criteria. Include edge cases and adversarial inputs.
3. **Choose graders**:
   - Code-based: exact match, regex, JSON schema validation, unit tests.
   - LLM-as-a-judge with a rubric.
   - Human review for a sample.
4. **For RAG**, evaluate retrieval (recall@k, MRR) and generation (faithfulness, answer relevance) separately.
5. **Run evals on every change**: prompt, model, retrieval settings. Put them in CI.
6. **Monitor in production**: user feedback, error rates, sampled reviews; add failures to the dataset.

Tools: promptfoo, OpenAI Evals, LangSmith, Ragas (RAG), DeepEval, Inspect.

---

## Interview questions

1. What is perplexity? Why can't you compare it across tokenizers?
2. Why are BLEU/ROUGE weak for evaluating LLM outputs?
3. Name benchmarks for knowledge, math, coding, and agents.
4. What is SWE-bench and why is it more realistic than HumanEval?
5. What is benchmark contamination and how do you detect it?
6. How does Chatbot Arena rank models? What are its biases?
7. What biases does LLM-as-a-judge have, and how do you reduce them?
8. How would you evaluate an LLM feature before shipping it?

---

Back: [Efficiency](11-efficiency.md) · Next: [History & Evolution](13-history-and-evolution.md)
