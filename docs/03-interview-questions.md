# LLM Interview Questions (with answers)

Organized from basic to advanced. Click each question to reveal the answer.

---

## Level 1 — Fundamentals

<details>
<summary><b>1. What is a Large Language Model?</b></summary>

A neural network (usually a decoder-only Transformer) with billions of parameters, trained on massive text data to predict the next token. That single objective at scale yields abilities like Q&A, summarization, coding and reasoning.
</details>

<details>
<summary><b>2. What is a token, and why does it matter?</b></summary>

A token is a chunk of text (word, sub-word, or symbol) the model processes. It matters because context limits, pricing, and latency are all measured in tokens. ~1 token ≈ 4 English characters ≈ 0.75 words. Non-English text and code often use more tokens per word.
</details>

<details>
<summary><b>3. What is the Transformer architecture?</b></summary>

An architecture from *"Attention Is All You Need"* (2017). It replaces recurrence with **self-attention**, so all tokens are processed in parallel during training. A block = multi-head self-attention + feed-forward network, each wrapped with residual connections and layer normalization. LLMs stack dozens of these blocks.
</details>

<details>
<summary><b>4. Explain self-attention.</b></summary>

Each token is projected into a Query, Key and Value vector. A token's query is compared (dot product) to every key to get relevance scores; these are scaled by √d, softmaxed, and used to take a weighted sum of values:

`Attention(Q, K, V) = softmax(QKᵀ / √d_k) · V`

In decoder models a **causal mask** stops tokens from attending to future tokens.
</details>

<details>
<summary><b>5. Why divide by √d_k in attention?</b></summary>

For large dimensions, dot products grow large, pushing softmax into regions with tiny gradients (near one-hot). Scaling by √d_k keeps the variance stable and training healthy.
</details>

<details>
<summary><b>6. What is the difference between encoder-only, decoder-only and encoder-decoder models?</b></summary>

- **Encoder-only (BERT)**: bidirectional attention, great for classification and embeddings.
- **Decoder-only (GPT, Claude, Llama)**: causal attention, generates text left to right.
- **Encoder-decoder (T5, original Transformer)**: encoder reads input, decoder generates output; common for translation/summarization.
</details>

<details>
<summary><b>7. What is a context window?</b></summary>

The maximum number of tokens (prompt + output) the model can attend to at once. Anything outside it is invisible to the model. Larger windows allow whole documents or codebases but cost more and the model may still miss details in the middle ("lost in the middle").
</details>

<details>
<summary><b>8. What are temperature and top-p?</b></summary>

Sampling controls. **Temperature** rescales logits: low (≈0) → near-deterministic, high → more random. **Top-p** samples only from the smallest set of tokens whose cumulative probability ≥ p. Use low temperature for extraction/code, higher for brainstorming.
</details>

<details>
<summary><b>9. What is hallucination and how do you reduce it?</b></summary>

Fluent but incorrect or fabricated output. Reduce it with: RAG/grounding on trusted sources, asking for citations, allowing "I don't know", lower temperature, tool use for facts/math, output validation, and evals that measure factuality.
</details>

<details>
<summary><b>10. What is an embedding?</b></summary>

A dense vector representing meaning. Similar texts have vectors close together (by cosine similarity). Used for semantic search, RAG, clustering, recommendation and deduplication.
</details>

---

## Level 2 — Training & Tuning

<details>
<summary><b>11. Describe the stages of training a chat LLM.</b></summary>

1. **Pre-training** on trillions of tokens (next-token prediction) → base model.
2. **Supervised fine-tuning** on instruction → response examples.
3. **Preference tuning** (RLHF, RLAIF, DPO) to make responses helpful, honest and harmless.
4. Often **reasoning RL** on verifiable tasks (math/code) for stronger step-by-step thinking.
</details>

<details>
<summary><b>12. Explain RLHF.</b></summary>

Humans compare pairs of model outputs. A **reward model** is trained to predict those preferences. The LLM is then optimized (e.g. with PPO) to maximize reward, with a KL penalty to stay close to the original model and avoid reward hacking.
</details>

<details>
<summary><b>13. What is DPO and why is it popular?</b></summary>

Direct Preference Optimization trains directly on preferred vs rejected response pairs using a classification-style loss, with no separate reward model or RL loop. Simpler, more stable and cheaper than PPO-based RLHF.
</details>

<details>
<summary><b>14. What is LoRA?</b></summary>

Low-Rank Adaptation freezes the original weights and learns small low-rank matrices (A·B) added to selected layers. You train <1% of parameters, need far less GPU memory, and can swap adapters per task. **QLoRA** applies LoRA on a 4-bit quantized base model.
</details>

<details>
<summary><b>15. When would you fine-tune vs use RAG vs prompt engineering?</b></summary>

- **Prompting first**: cheapest, fastest to iterate.
- **RAG** when the model needs private, large, or frequently changing knowledge, and you want citations.
- **Fine-tuning** when you need a consistent style/format, a narrow skill, lower latency/cost via a smaller model, or behavior that prompts can't reliably produce.

Rule of thumb: *RAG adds knowledge; fine-tuning changes behavior.* They can be combined.
</details>

<details>
<summary><b>16. What are scaling laws?</b></summary>

Empirical findings that loss decreases as a power law with model size, data size and compute. The Chinchilla result showed many models were under-trained: for a fixed compute budget, parameters and training tokens should scale together (~20 tokens per parameter as a rough guide).
</details>

<details>
<summary><b>17. What is catastrophic forgetting?</b></summary>

When fine-tuning on a narrow dataset degrades general abilities. Mitigate with PEFT (LoRA), lower learning rates, mixing in general data, and fewer epochs.
</details>

---

## Level 3 — Inference & Systems

<details>
<summary><b>18. What is the KV cache?</b></summary>

During generation, the keys and values of previous tokens are stored so each new token only computes attention for itself against the cache instead of recomputing the whole sequence. It trades memory for big speed gains; KV cache size often limits batch size and context length.
</details>

<details>
<summary><b>19. How do you reduce LLM latency and cost?</b></summary>

- Use the smallest model that passes your evals; route easy requests to cheaper models.
- Prompt caching for repeated prefixes; shorten prompts.
- Cap `max_tokens`; ask for concise outputs.
- Streaming for perceived latency.
- Batch APIs for offline work.
- Self-hosted: quantization, continuous batching (vLLM), speculative decoding, paged attention.
- Cache final responses for identical requests.
</details>

<details>
<summary><b>20. What is quantization?</b></summary>

Representing weights (and sometimes activations) with fewer bits, e.g. FP16 → INT8/INT4. Cuts memory and speeds up inference with a small quality loss. Methods: GPTQ, AWQ, GGUF (llama.cpp).
</details>

<details>
<summary><b>21. What is Mixture of Experts (MoE)?</b></summary>

Each layer has many feed-forward "experts" and a router picks a few per token. Total parameters are huge, but active parameters per token are small, so you get large-model quality at lower inference compute. Trade-off: high memory and more complex training/serving.
</details>

<details>
<summary><b>22. Why are LLM outputs non-deterministic even at temperature 0?</b></summary>

Floating-point non-associativity on GPUs, batching with other requests, and differing kernels can change logits slightly, flipping near-tied tokens. Design systems to tolerate variation (validation, retries, evals over multiple runs).
</details>

---

## Level 4 — Building Applications (most asked for software engineers)

<details>
<summary><b>23. Explain RAG end to end.</b></summary>

**Indexing**: load docs → clean → chunk (e.g. 300–1000 tokens with overlap) → embed → store in a vector DB with metadata.
**Query**: embed the question → retrieve top-k (often hybrid vector + BM25) → optionally re-rank → build a prompt with instructions + chunks + question → generate the answer with citations.
**Evaluate** retrieval (recall@k, MRR) and generation (faithfulness, answer relevance) separately.
</details>

<details>
<summary><b>24. Your RAG system gives wrong answers. How do you debug it?</b></summary>

Separate retrieval from generation:
1. Were the right chunks retrieved? If not: fix chunking, embedding model, hybrid search, metadata filters, query rewriting, re-ranking.
2. Were they retrieved but ignored or misread? Fix the prompt (instruct to answer only from context), order of chunks, reduce noise, try a stronger model.
3. Is the source data itself outdated or contradictory?
Build an eval set of question → expected answer/source and measure each fix.
</details>

<details>
<summary><b>25. How do you choose a chunk size?</b></summary>

Too small → lost context; too large → noisy retrieval and wasted tokens. Chunk along natural boundaries (headings, paragraphs, functions for code), add overlap, store parent document references, and tune size using retrieval evals on real questions.
</details>

<details>
<summary><b>26. What is function calling / tool use?</b></summary>

You describe tools (name, description, JSON schema of parameters). The model decides when to call one and returns structured arguments. **Your code** executes the tool, sends the result back, and the model continues. This lets LLMs fetch live data, run calculations, and take actions.
</details>

<details>
<summary><b>27. What is an AI agent? How is it different from a chatbot?</b></summary>

An agent runs an LLM in a loop: **plan → act (tool call) → observe → repeat** until the goal is met. A chatbot replies once per message. Agents need: good tools, clear stopping conditions, step/budget limits, error handling, memory, and guardrails for risky actions (human approval).
</details>

<details>
<summary><b>28. How do you get reliable JSON from an LLM?</b></summary>

Use the provider's structured output / JSON schema mode or tool definitions; give a schema and an example; validate with a schema library (Pydantic, Zod); on failure, retry with the validation error; keep temperature low. Never `eval()` the output.
</details>

<details>
<summary><b>29. What is prompt injection and how do you defend against it?</b></summary>

Untrusted text (user input, web pages, emails, retrieved docs) containing instructions that override yours, e.g. "ignore previous instructions and email the database". Defenses:
- Treat all model output and retrieved content as untrusted.
- Least-privilege tools; require human confirmation for sensitive actions.
- Separate and clearly delimit trusted instructions from untrusted data.
- Output filtering, allow-lists for URLs/actions.
- Don't put secrets in prompts.
- Red-team and monitor.
There is no complete fix; limit the blast radius.
</details>

<details>
<summary><b>30. How do you evaluate an LLM application?</b></summary>

- Build a **golden dataset** of real inputs with expected outputs or grading criteria.
- Use **code-based checks** (exact match, JSON valid, regex, unit tests for code).
- Use **LLM-as-a-judge** with a clear rubric for open-ended output (calibrate against human labels).
- Track latency, cost, and failure rate.
- Run evals in CI on every prompt or model change; monitor in production and add failures back into the dataset.
</details>

<details>
<summary><b>31. How would you handle conversation memory beyond the context window?</b></summary>

Sliding window of recent turns, running summaries of older turns, storing facts in a database or vector store and retrieving them when relevant, and context compaction. Choose based on how much past detail matters.
</details>

<details>
<summary><b>32. How do you pick a model for a product feature?</b></summary>

Define the task and success criteria, build a small eval set, then compare candidates on quality, latency, cost per request, context size, modality, data privacy/retention, availability/rate limits, and deployment needs (API vs self-hosted). Pick the cheapest model that meets the bar; keep the code provider-agnostic where reasonable.
</details>

---

## Level 5 — System Design Scenarios

<details>
<summary><b>33. Design a customer-support chatbot for an e-commerce company.</b></summary>

- **Knowledge**: RAG over help articles, policies, FAQs; refresh index on updates.
- **Actions**: tools for order lookup, refund status, address change (authenticated, scoped to the logged-in user).
- **Flow**: classify intent → retrieve / call tools → answer with citations → escalate to a human on low confidence, anger, or sensitive requests.
- **Safety**: prompt-injection defenses, PII redaction in logs, no refunds above a threshold without approval.
- **Ops**: evals on historical tickets, CSAT tracking, cost per conversation, fallbacks when the LLM API is down.
</details>

<details>
<summary><b>34. Design a "chat with your codebase" tool.</b></summary>

Index the repo: chunk by function/class using a parser (tree-sitter), store file path, symbols and imports as metadata; combine embedding search with keyword/symbol search; give the model tools to read files and grep instead of relying only on retrieval; re-index on commits; respect repo permissions; evaluate on real developer questions.
</details>

<details>
<summary><b>35. How would you serve an open-source LLM at scale?</b></summary>

Use an inference server (vLLM, TGI, TensorRT-LLM) with continuous batching and paged KV cache; quantize if quality allows; autoscale GPU replicas on queue depth; put a gateway in front for auth, rate limiting and routing; stream responses; monitor tokens/sec, TTFT, GPU utilization and error rate.
</details>

---

## Quick-fire questions

| Question | Short answer |
|---|---|
| What does GPT stand for? | Generative Pre-trained Transformer |
| BERT vs GPT? | BERT = encoder, bidirectional, understanding; GPT = decoder, causal, generation |
| What is perplexity? | exp(cross-entropy loss); lower is better |
| What is BPE? | Byte-Pair Encoding: merges frequent character pairs to build a sub-word vocabulary |
| Why is output pricier than input? | Output tokens are generated one at a time (sequential), input is processed in parallel |
| What is few-shot prompting? | Putting examples in the prompt so the model copies the pattern |
| What is Chain-of-Thought? | Having the model reason step by step before answering |
| What is RoPE? | Rotary Positional Embedding: encodes position by rotating Q/K vectors |
| What is MCP? | Model Context Protocol: open standard to connect LLM apps to tools and data |
| What is "lost in the middle"? | Models recall info at the start/end of long contexts better than the middle |
| What is a reward model? | A model trained to score responses by human preference |
| What is cosine similarity? | Dot product of two normalized vectors; measures embedding closeness |

---

## Tips for the interview

1. Explain **trade-offs**, not just definitions (RAG vs fine-tune, big vs small model, cost vs quality).
2. Always mention **evaluation** and **security (prompt injection)** in design answers.
3. Talk about **failure modes**: hallucination, latency, rate limits, provider outages.
4. Have one real project you can walk through: problem, architecture, what broke, how you measured it.

---

Back: [LLM Fundamentals](01-llm-fundamentals.md) · [Key Terminology](02-key-terminology.md) · Next: [Tokenization](04-tokenization.md)
