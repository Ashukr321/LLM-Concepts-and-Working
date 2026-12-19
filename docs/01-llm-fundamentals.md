# LLM Fundamentals

## 1. What is an LLM?

A **Large Language Model (LLM)** is a neural network trained on huge amounts of text (and often code, images, audio) to do one core task: **predict the next token** given the tokens before it.

- **Large** — billions to trillions of parameters (learned weights), trained on trillions of tokens.
- **Language** — it works on text broken into tokens; modern models are often *multimodal* (text + images + audio).
- **Model** — a mathematical function: `input tokens -> probability distribution over the next token`.

That one simple objective, at massive scale, produces surprisingly general abilities: answering questions, writing and debugging code, summarizing, translating, reasoning step by step, and using tools.

> An LLM does not "look things up" by default. It generates text from patterns stored in its weights. That is why it can be fluent and still be wrong (hallucination).

---

## 2. What is it, in plain terms?

Think of an LLM as **an extremely well-read autocomplete**:

```
Input  : "The capital of France is"
Model  : Paris (0.92) | a (0.02) | located (0.01) | ...
Output : "Paris"
```

It repeats this one token at a time, feeding each new token back in, until it emits a stop token or hits a length limit. Chat assistants are LLMs that were further trained to follow instructions and hold a conversation.

---

## 3. How does an LLM work?

### 3.1 The pipeline at inference time

<a href="../diagrams/svg/01-inference-pipeline-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/01-inference-pipeline-dark.svg">
  <img src="../diagrams/svg/01-inference-pipeline-light.svg" alt="The pipeline at inference time: Text → Tokenizer → Token IDs → Embeddings → N × Transformer blocks → Logits over vocabulary → Sampling">
</picture></a>

<details>
<summary>Text version</summary>

```text
Text ──► Tokenizer ──► Token IDs ──► Embeddings (+ position info)
                                          │
                                          ▼
                          ┌──────────────────────────────┐
                          │  N × Transformer blocks      │
                          │   ├─ Self-attention          │
                          │   └─ Feed-forward network    │
                          └──────────────────────────────┘
                                          │
                                          ▼
                     Logits over vocabulary ──► Softmax ──► Probabilities
                                          │
                                          ▼
                       Sampling (temperature, top-p) ──► next token
                                          │
                                          └──► append & repeat
```

</details>

### 3.2 Step by step

1. **Tokenization** — Text is split into tokens (sub-word pieces) using algorithms like BPE. `"unbelievable"` might become `["un", "believ", "able"]`. Roughly 1 token ≈ 4 English characters ≈ 0.75 words.
2. **Embedding** — Each token ID maps to a dense vector (e.g. 4096 numbers). Positional information (e.g. RoPE) tells the model word order.
3. **Transformer layers** — The core, introduced in *"Attention Is All You Need"* (2017):
   - **Self-attention** lets each token look at every earlier token and decide which ones matter. In "The animal didn't cross the street because **it** was tired", attention links *it* → *animal*.
   - Computed with Query, Key, Value matrices: `Attention(Q,K,V) = softmax(QKᵀ / √d) · V`.
   - **Multi-head attention** runs many attention patterns in parallel (syntax, coreference, etc.).
   - **Feed-forward network** per token stores much of the "knowledge".
   - Residual connections + layer normalization keep deep stacks trainable.
4. **Output** — The last layer produces a score (logit) for every token in the vocabulary. Softmax turns them into probabilities.
5. **Decoding / sampling** — Pick the next token (greedy, or sample with temperature / top-p). Append it and repeat. A **KV cache** stores past attention keys/values so each new token is cheap.

### 3.3 How an LLM is trained

| Stage | What happens | Data | Result |
|---|---|---|---|
| **Pre-training** | Predict the next token over and over | Trillions of tokens: web, books, code | A *base model*: knows a lot, but just continues text |
| **Supervised fine-tuning (SFT)** | Learn from example prompt → ideal answer pairs | Curated human/AI-written demos | Follows instructions |
| **Preference tuning (RLHF / RLAIF / DPO)** | Learn which answers people prefer | Ranked answer pairs, reward models, AI feedback | Helpful, honest, safer replies |
| **Reasoning RL** (newer models) | Reward correct final answers on math/code tasks | Verifiable problems | Better step-by-step "thinking" |

### 3.4 Why it works (and where it breaks)

- **Works** because predicting text well forces the model to learn grammar, facts, and reasoning patterns. Capability grows predictably with parameters, data and compute (*scaling laws*).
- **Breaks** because:
  - **Hallucinations** — confident but false output.
  - **Knowledge cutoff** — knows nothing after its training data ends.
  - **Context limits** — can only "see" a fixed number of tokens at once.
  - **Non-determinism** — same prompt can give different answers.
  - **Prompt injection** — malicious text in inputs can hijack instructions.
  - **Bias** — inherits biases from training data.

---

## 4. Real-world applications

| Domain | Application | Example |
|---|---|---|
| Software engineering | Code generation, review, refactoring, test writing, coding agents | GitHub Copilot, Claude Code, Cursor |
| Customer support | Chatbots, ticket triage, reply drafting | Support bots grounded on help-center docs (RAG) |
| Search & knowledge | Q&A over company docs, enterprise search | Internal "ask the wiki" assistants |
| Content | Writing, summarization, translation, marketing copy | Meeting summaries, email drafting |
| Data & analytics | Natural language → SQL, report generation, data extraction | "Show revenue by region last quarter" → SQL |
| Healthcare | Clinical note summarization, medical coding assistance | Ambient scribe tools (with human review) |
| Legal & finance | Contract review, clause extraction, compliance checks | Highlight risky clauses in a contract |
| Education | Tutors, quiz generation, explanations at any level | Personalized study assistants |
| Document processing | Extract structured fields from invoices, resumes, forms | Invoice → JSON |
| Agents & automation | Multi-step tasks using tools/APIs | Book, file, fix, deploy workflows |

More detail, industry by industry with case studies: [Applications of LLMs](15-applications.md).

---

## 5. Famous LLMs in the market

> Model names and versions change every few months. Always check the provider's docs for the current lineup and pricing.

### Closed / proprietary (API access)

| Family | Company | Known for |
|---|---|---|
| **GPT** series (ChatGPT) | OpenAI | First mass-market chat LLM, broad ecosystem, reasoning models |
| **Claude** (Opus, Sonnet, Haiku) | Anthropic | Strong coding and agentic work, long context, safety focus |
| **Gemini** | Google DeepMind | Native multimodality, very long context, Google integration |
| **Grok** | xAI | Real-time X (Twitter) data integration |
| **Command** | Cohere | Enterprise RAG and search focus |

### Open-weight (download and self-host)

| Family | Company | Known for |
|---|---|---|
| **Llama** | Meta | Most widely used open-weight family, huge community |
| **Mistral / Mixtral** | Mistral AI | Efficient models, Mixture-of-Experts |
| **DeepSeek** | DeepSeek | Strong reasoning at low training cost, MoE |
| **Qwen** | Alibaba | Strong multilingual and coding variants |
| **Gemma** | Google | Small, efficient open models |
| **Phi** | Microsoft | Small language models that punch above their size |

**Closed vs open — how to choose**

| | Closed API | Open-weight |
|---|---|---|
| Quality at the top end | Usually best | Catching up fast |
| Setup | API key, done | GPUs, serving stack (vLLM, Ollama, TGI) |
| Data control | Data goes to provider (check retention terms) | Stays on your infra |
| Cost model | Pay per token | Pay for hardware |
| Customization | Prompting, some fine-tuning | Full fine-tuning possible |

---

## 6. How a software engineer can use LLMs

### 6.1 As a productivity tool

- **Coding assistants** in the IDE/terminal: autocomplete, generate functions, explain unfamiliar code, write tests, refactor, migrate code.
- **Coding agents** that read your repo, run commands and tests, and open PRs.
- **Debugging**: paste a stack trace + relevant code, ask for likely causes.
- **Docs & communication**: README, design docs, PR descriptions, commit messages.
- **Learning**: explain a new framework, compare approaches.

Rule: **you own the output.** Review, test, and understand everything before you ship it.

### 6.2 As a building block in your product

The basic API call (shape is similar across providers):

```python
# pip install anthropic
import anthropic

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from env

response = client.messages.create(
    model="claude-sonnet-5-5",
    max_tokens=1024,
    system="You are a concise assistant for a banking app.",
    messages=[{"role": "user", "content": "Explain what an APR is in two sentences."}],
)
print(response.content[0].text)
```

```python
# pip install openai
from openai import OpenAI

client = OpenAI()  # reads OPENAI_API_KEY from env
response = client.chat.completions.create(
    model="<model-name>",
    messages=[
        {"role": "system", "content": "You are a concise assistant."},
        {"role": "user", "content": "Explain what an APR is in two sentences."},
    ],
)
print(response.choices[0].message.content)
```

### 6.3 Common architecture patterns

| Pattern | When to use | Sketch |
|---|---|---|
| **Prompting only** | Simple generation, classification, rewriting | System prompt + few-shot examples |
| **Structured output** | You need JSON for your code | JSON schema / tool definitions, then validate |
| **RAG** (Retrieval-Augmented Generation) | Answers must use your private or fresh data | Chunk docs → embed → vector DB → retrieve top-k → put in prompt |
| **Tool use / function calling** | Model must act or fetch live data | Define tools; model returns a tool call; your code executes it; send result back |
| **Agents** | Multi-step, open-ended tasks | Loop: think → call tool → observe → repeat until done |
| **Fine-tuning** | Consistent style/format, narrow domain, cheaper small model | Train on hundreds–thousands of examples |

**RAG flow**

<a href="../diagrams/svg/01-rag-flow-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/01-rag-flow-dark.svg">
  <img src="../diagrams/svg/01-rag-flow-light.svg" alt="RAG flow: User question → Embed question → Vector DB → Top-k chunks → Prompt → LLM → Grounded answer">
</picture></a>

<details>
<summary>Text version</summary>

```text
User question
     │
     ▼
Embed question ──► Vector DB (similarity search) ──► Top-k chunks
                                                         │
                                                         ▼
           Prompt = instructions + retrieved chunks + question
                                                         │
                                                         ▼
                                LLM ──► Grounded answer (+ citations)
```

</details>

### 6.4 Production checklist

- **Evaluate**: build a test set of real prompts + expected behavior; run it on every prompt/model change.
- **Validate outputs**: parse and schema-check JSON; never `eval` model output.
- **Security**: treat model output and retrieved documents as untrusted; guard against prompt injection; least-privilege tools; keep secrets out of prompts.
- **Cost & latency**: pick the smallest model that passes your evals; use prompt caching, streaming, batching; cap `max_tokens`.
- **Reliability**: retries with backoff, timeouts, fallbacks, rate-limit handling.
- **Observability**: log prompts, responses, token usage, latency (mind PII).
- **Privacy**: know the provider's data-retention policy; redact PII where needed.
- **Human in the loop** for high-stakes actions.

### 6.5 Useful tools and frameworks

- **SDKs**: Anthropic, OpenAI, Google GenAI, Hugging Face `transformers`.
- **Orchestration**: LangChain, LlamaIndex, LangGraph, provider agent SDKs.
- **Vector DBs**: pgvector, Pinecone, Weaviate, Qdrant, Chroma, FAISS.
- **Local serving**: Ollama, llama.cpp, vLLM, Text Generation Inference.
- **Protocols**: Model Context Protocol (MCP) for connecting models to tools and data.
- **Evals & tracing**: promptfoo, LangSmith, OpenTelemetry-based tracing.

---

Next: [Key Terminology](02-key-terminology.md) · [Interview Questions](03-interview-questions.md)
