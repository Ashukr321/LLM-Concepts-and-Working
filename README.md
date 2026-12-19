<p align="center">
  <img src="assets/banner.svg" alt="LLM Concepts and Working: a practical guide to Large Language Models" width="100%">
</p>

<p align="center">
  <img src="https://img.shields.io/badge/docs-15%20chapters-7dd3fc" alt="15 chapters">
  <img src="https://img.shields.io/badge/interview%20questions-100%2B-a78bfa" alt="100+ interview questions">
  <img src="https://img.shields.io/badge/level-beginner%20→%20advanced-f472b6" alt="Beginner to advanced">
</p>

# LLM Concepts and Working

A practical guide to Large Language Models for software engineers: what they are, how they work, where they are used, and how to prepare for LLM interviews.

## Contents

<a href="diagrams/svg/mindmap-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="diagrams/svg/mindmap-dark.svg">
  <img src="diagrams/svg/mindmap-light.svg" alt="Map of the guide: Start here (chapters 1 to 3), How it works inside (deep dives 4 to 10) and In practice (deep dives 11 to 15). Every chapter is linked in the tables below.">
</picture></a>

Every chapter in the map is linked in the tables below.

| # | Topic | What you'll learn |
|---|---|---|
| 1 | [LLM Fundamentals](docs/01-llm-fundamentals.md) | What an LLM is, how it works (tokens, Transformer, attention, training), real-world applications, famous LLMs in the market, and how software engineers can use them (APIs, RAG, tools, agents, production checklist) |
| 2 | [Key Terminology](docs/02-key-terminology.md) | Glossary of LLM terms: core concepts, training, inference, prompting, RAG/agents, safety and evaluation |
| 3 | [Interview Questions](docs/03-interview-questions.md) | 35+ questions with answers, from basics to system design, plus quick-fire Q&A and interview tips |

### Deep dives

| # | Topic | What you'll learn |
|---|---|---|
| 4 | [Tokenization](docs/04-tokenization.md) | BPE step by step, special tokens, why non-English and code cost more, tokenizer quirks |
| 5 | [Transformer Architecture](docs/05-transformer-architecture.md) | Embeddings, self-attention with a worked example, multi-head, FFN, norms, KV cache, parameter counting |
| 6 | [Positional Encoding & Long Context](docs/06-positional-encoding-and-long-context.md) | Sinusoidal, RoPE, ALiBi, context extension, "lost in the middle", long context vs RAG |
| 7 | [How LLMs Are Trained](docs/07-how-llms-are-trained.md) | Data pipeline, pre-training loss, scaling laws, SFT, RLHF, DPO, Constitutional AI, reasoning RL |
| 8 | [Decoding Strategies](docs/08-decoding-strategies.md) | Greedy, beam, temperature, top-k, top-p, min-p, constrained and speculative decoding |
| 9 | [Reasoning Models](docs/09-reasoning-models.md) | Chain-of-thought, self-consistency, thinking models, test-time compute |
| 10 | [LLM Architectures in Detail](docs/10-llm-architectures.md) | Encoder-only, decoder-only, encoder-decoder, MoE, multimodal, state-space, small and embedding models |
| 11 | [Efficiency](docs/11-efficiency.md) | Memory math, quantization, distillation, pruning, FlashAttention, PagedAttention, serving stacks |
| 12 | [Evaluation & Benchmarks](docs/12-evaluation-and-benchmarks.md) | Perplexity, MMLU, SWE-bench and more, Chatbot Arena, LLM-as-a-judge, contamination |
| 13 | [History & Evolution](docs/13-history-and-evolution.md) | n-grams → RNNs → attention → the Transformer story → GPT/BERT → ChatGPT → reasoning models; must-read papers |
| 14 | [Limitations](docs/14-limitations.md) | Hallucination, cutoff, reasoning limits, bias, sycophancy, security, interpretability |
| 15 | [Applications of LLMs](docs/15-applications.md) | Industry by industry (software, support, healthcare, finance, legal, education...), patterns used, case studies, when not to use an LLM |

## Suggested reading order

1. Read **Fundamentals** for the big picture, then **History & Evolution** for how we got here.
2. Go through deep dives **4 → 10** to understand how an LLM works inside.
3. Read **11 → 15** for efficiency, evaluation, limitations, and real-world applications.
4. Keep **Key Terminology** open as a reference.
5. Practice with **Interview Questions** (each deep dive also ends with its own questions).

## Diagrams

The flow diagrams and the map above are made with [Archify](https://github.com/tt-a1i/archify) (Apache-2.0). Archify's [LICENSE](diagrams/svg/ARCHIFY-LICENSE) and [NOTICE](diagrams/svg/ARCHIFY-NOTICE) are kept next to the SVGs, together with the [license](diagrams/svg/JetBrainsMono-OFL.txt) of the embedded JetBrains Mono font. The circular decoder loop is drawn by `diagrams/build.mjs` in Archify's colors and font, because Archify has no circular layout.

To change a diagram, edit its text source in `diagrams/src/`, then rebuild. Archify is not a dependency: clone it anywhere and pass its path. Exporting needs Chrome or Chromium.

```sh
git clone --depth 1 https://github.com/tt-a1i/archify ../archify
node diagrams/build.mjs ../archify
node --test diagrams/
```

## License

See [LICENSE](LICENSE).
