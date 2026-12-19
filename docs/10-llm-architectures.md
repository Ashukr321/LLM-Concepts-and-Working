# LLM Architectures in Detail

All modern LLMs build on the Transformer (see [Transformer Architecture](05-transformer-architecture.md) for the building blocks and [History & Evolution](13-history-and-evolution.md) for how we got here). This page covers each **architecture family** separately: how it is wired, how it is trained, what it is good at, and which models use it.

| # | Architecture | One-line summary | Examples |
|---|---|---|---|
| 1 | Encoder-only | Reads the whole text in both directions; understands, doesn't generate | BERT, RoBERTa, DeBERTa |
| 2 | Decoder-only | Reads left to right; generates text | GPT, Claude, Llama, Gemini, Mistral |
| 3 | Encoder-decoder | Encoder reads input, decoder writes output | T5, BART, original Transformer |
| 4 | Mixture of Experts | Many expert FFNs, a router uses a few per token | Mixtral, DeepSeek-V3, Qwen-MoE |
| 5 | Multimodal | Adds image/audio/video encoders to an LLM | GPT-4o, Gemini, Claude, Llama 3.2 Vision |
| 6 | State-space & hybrids | Replace or mix attention with linear-time layers | Mamba, Jamba, RWKV |
| 7 | Small language models | Same designs, fewer parameters, heavy optimization | Phi, Gemma, Llama 3.2 1B/3B |
| 8 | Embedding models | Output one vector per text for search | E5, BGE, provider embedding APIs |

---

## 1. Encoder-only (BERT family)

<a href="../diagrams/svg/10-encoder-only-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/10-encoder-only-dark.svg">
  <img src="../diagrams/svg/10-encoder-only-light.svg" alt="Encoder-only (BERT family): Input → Embeddings + positions → N × encoder blocks → CLS vector">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart LR
    A["[CLS] The movie was [MASK] good [SEP]"] --> B[Embeddings + positions]
    B --> C[N × encoder blocks<br/>bidirectional self-attention + FFN]
    C --> D1[CLS vector → classification head]
    C --> D2[token vectors → predict MASK = 'very']
```

</details>

**Wiring**
- Stack of Transformer blocks **without a causal mask**: every token sees every other token (left and right).
- Special tokens: `[CLS]` (summary of the whole input), `[SEP]` (separator), `[MASK]`.

**Pre-training objectives**
- **Masked Language Modeling (MLM)**: hide ~15% of tokens, predict them using context on both sides.
- **Next Sentence Prediction** (original BERT; later dropped by RoBERTa).
- **Replaced-token detection** (ELECTRA): spot which tokens were swapped by a small generator. More sample-efficient.

**Good at**: classification, sentiment, named-entity recognition, extractive Q&A, re-ranking, embeddings.
**Not good at**: free-form generation (it was never trained to produce text left to right).

**Models**: BERT (2018), RoBERTa, ALBERT, DistilBERT, DeBERTa, ELECTRA, ModernBERT.

**Why still relevant**: small (100M–400M params), fast, cheap to fine-tune. Many production classifiers, search re-rankers, and embedding models are encoders.

---

## 2. Decoder-only (GPT family): the modern LLM

<a href="../diagrams/svg/10-decoder-cycle-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/10-decoder-cycle-dark.svg">
  <img src="../diagrams/svg/10-decoder-cycle-light.svg" alt="Decoder-only generation loop: The cat sat → Embeddings + RoPE → N × decoder blocks → Logits for next token → 'on', then back to The cat sat">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart LR
    A["The cat sat"] --> B[Embeddings + RoPE]
    B --> C[N × decoder blocks<br/>causal self-attention + FFN]
    C --> D[Logits for next token]
    D --> E["→ 'on'"]
    E -. appended, repeat .-> A
```

</details>

**Wiring**
- Stack of blocks with a **causal mask**: token *i* sees only tokens ≤ *i*.
- No separate encoder; the prompt and the answer live in **one sequence**.

**Pre-training objective**: next-token prediction (causal language modeling).

**Typical modern recipe** (Llama-style)

| Component | Choice |
|---|---|
| Normalization | RMSNorm, pre-norm |
| Activation | SwiGLU FFN |
| Positions | RoPE |
| Attention | Grouped-query attention (GQA) |
| Bias terms | Removed |
| Embeddings | Often tied with output layer in small models |

**Why decoder-only won**
- One simple objective that scales on unlimited raw text.
- Every task can be framed as "continue this text" (prompting, in-context learning).
- Efficient inference with a KV cache.
- Training predicts every position at once → great GPU utilization.

**Good at**: generation, chat, code, reasoning, tool use, almost everything.
**Trade-off**: only left-to-right context when encoding the prompt (fine in practice at scale).

**Models**: GPT-2/3/4 series, Claude, Gemini, Llama, Mistral, Qwen, DeepSeek, Grok, Phi, Gemma.

---

## 3. Encoder-decoder (T5 family)

<a href="../diagrams/svg/10-encoder-decoder-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/10-encoder-decoder-dark.svg">
  <img src="../diagrams/svg/10-encoder-decoder-light.svg" alt="Encoder-decoder (T5 family): Input → Encoder → Cross-attention → FFN → Hallo">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart LR
    A["translate English to German: Hello"] --> E[Encoder<br/>bidirectional]
    E -->|keys & values| X[Cross-attention]
    D0["<start>"] --> D[Decoder<br/>causal self-attention]
    D --> X --> F[FFN] --> O["Hallo"]
```

</details>

**Wiring**
- **Encoder**: bidirectional, reads the full input once.
- **Decoder**: causal self-attention over its own output so far **plus cross-attention** to the encoder output (decoder queries attend to encoder keys/values).

**Pre-training objectives**
- **Span corruption** (T5): replace random spans with sentinels `<X>`, `<Y>`; decoder outputs the missing spans.
- **Denoising** (BART): corrupt text (shuffle, delete, mask) and reconstruct the original.

**Good at**: input → output transformations with a clear source: translation, summarization, speech recognition (Whisper is encoder-decoder), structured rewriting.

**Trade-offs vs decoder-only**: two stacks to manage, less natural for open-ended chat and in-context learning, and the field's scaling investment went mostly into decoder-only.

**Models**: original Transformer (2017), T5, Flan-T5, BART, mT5, UL2, Whisper.

### Comparison of the three classic designs

| | Encoder-only | Decoder-only | Encoder-decoder |
|---|---|---|---|
| Attention | Bidirectional | Causal | Bi (enc) + causal & cross (dec) |
| Objective | Masked LM | Next token | Span corruption / denoising |
| Generates text | No | Yes | Yes |
| Best for | Classification, embeddings | General LLM, chat, code | Translation, summarization, ASR |
| Example | BERT | GPT, Claude, Llama | T5, BART, Whisper |

---

## 4. Mixture of Experts (MoE)

<a href="../diagrams/svg/10-moe-routing-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/10-moe-routing-dark.svg">
  <img src="../diagrams/svg/10-moe-routing-light.svg" alt="Mixture of Experts routing: Token vector after attention → Router → Expert 2 FFN → Weighted sum → Output to next layer">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart TB
    T[Token vector after attention] --> R{Router}
    R -->|weight 0.7| E2[Expert 2 FFN]
    R -->|weight 0.3| E5[Expert 5 FFN]
    R -. not used .-> E1[Expert 1]
    R -. not used .-> E3[Expert 3 ... N]
    E2 --> S((weighted sum))
    E5 --> S
    S --> O[Output to next layer]
```

</details>

**Wiring**
- Replace the single FFN in some/all blocks with **N expert FFNs** plus a small **router** (gating network).
- For each token, the router picks the **top-k** experts (often k = 1–2, or ~8 of many small experts) and combines their outputs.
- Attention layers are usually shared (dense).

**Total vs active parameters**

| Model | Total params | Active per token |
|---|---|---|
| Mixtral 8×7B | ~47B | ~13B |
| DeepSeek-V3 | ~671B | ~37B |

You get the **knowledge capacity** of a huge model at roughly the **compute cost** of a small one.

**Challenges**
- **Load balancing**: the router may send everything to a few experts → auxiliary balancing losses or bias-based balancing.
- **Memory**: all experts must sit in GPU memory even if few are used.
- **Communication**: experts spread across GPUs (expert parallelism) need all-to-all traffic.
- Fine-tuning can be less stable.

**Variants**: fine-grained experts + shared always-on experts (DeepSeekMoE), Switch Transformer (top-1).

---

## 5. Multimodal LLMs

<a href="../diagrams/svg/10-multimodal-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/10-multimodal-dark.svg">
  <img src="../diagrams/svg/10-multimodal-light.svg" alt="Multimodal LLM: Image → Vision encoder → Projector / adapter → LLM decoder → Text output">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart LR
    I[Image] --> V[Vision encoder<br/>ViT]
    V --> P[Projector / adapter]
    P --> L[LLM decoder]
    T[Text tokens] --> L
    L --> O[Text output]
```

</details>

**Common designs**

| Design | How it works | Examples |
|---|---|---|
| **Encoder + projector** | A vision transformer (ViT, often CLIP/SigLIP) turns image patches into vectors; a projector maps them into the LLM's embedding space as "image tokens" | LLaVA, many open VLMs |
| **Cross-attention adapters** | LLM layers cross-attend to image features | Flamingo, Llama 3.2 Vision |
| **Natively multimodal** | Trained from the start on interleaved text, images, audio; may tokenize images/audio directly | Gemini, GPT-4o |

**Vision Transformer (ViT) basics**: split an image into 16×16 patches → flatten each into a vector → add positions → Transformer encoder. Images cost many tokens (hundreds to thousands per image).

**Audio**: encoders like Whisper convert speech into features/tokens; some models output audio tokens directly for real-time voice.

**Image generation** usually uses different architectures (diffusion models, often with Transformer backbones: DiT), though some LLMs now generate images autoregressively.

---

## 6. State-space models (SSMs) and hybrids

**Motivation**: attention is O(n²) and the KV cache grows with every token. Can we get linear-time sequence models?

| Architecture | Idea |
|---|---|
| **RNN / LSTM** (historical) | Fixed-size hidden state updated per token; O(n) but sequential training and forgets long-range info |
| **Mamba (selective SSM)** | Linear-time recurrence with input-dependent ("selective") state updates; parallel scan for fast training; constant memory at inference |
| **RWKV** | RNN that trains in parallel like a Transformer |
| **RetNet, linear attention** | Approximate attention with kernels to get O(n) |
| **Hybrids** (Jamba, Zamba, some newer models) | Mostly Mamba/linear layers + a few full attention layers |

**Trade-off**: pure SSMs are fast and memory-light but historically weaker at precise recall from long context (copying, look-ups). Hybrids keep a few attention layers to fix that.

---

## 7. Small language models (SLMs)

Same decoder-only design, typically **0.5B–8B parameters**, optimized to run on laptops, phones, and edge devices.

How they stay capable:
- **High-quality / synthetic training data** (Phi's "textbook quality" data).
- **Over-training** far past Chinchilla-optimal (trillions of tokens on a small model).
- **Distillation** from larger models.
- Quantization to 4-bit for on-device use.

Use cases: on-device assistants, privacy-sensitive apps, routing/classification, cheap high-volume tasks, fine-tuned narrow specialists.

**Models**: Phi series, Gemma, Llama 3.2 1B/3B, Qwen small models, SmolLM, Mistral small models.

---

## 8. Embedding models

Turn a whole text into **one vector** for semantic search, RAG, clustering, deduplication.

- Usually encoder-only (or decoder-based with pooling), trained with **contrastive learning**: pull matching pairs (question ↔ answer) together, push non-matching apart.
- Output: 384–4096 dimensions. Some support **Matryoshka** embeddings (truncate to fewer dimensions with little quality loss).
- **Bi-encoder**: embed query and document separately → fast, used for retrieval.
- **Cross-encoder**: feed query + document together → slower, more accurate, used for **re-ranking**.

---

## 9. Choosing an architecture (practical guide)

| Need | Pick |
|---|---|
| General assistant, code, agents | Decoder-only LLM (API or open-weight) |
| Highest quality at lower serving compute, can afford memory | MoE |
| Cheap text classification / NER at scale | Fine-tuned encoder (BERT-like) or small LLM |
| Semantic search / RAG retrieval | Embedding model + cross-encoder re-ranker |
| Translation / speech-to-text | Encoder-decoder (or a large decoder LLM) |
| Images, PDFs, screenshots, audio | Multimodal LLM |
| Very long sequences, tight memory | SSM / hybrid |
| On-device, offline, private | Small language model, quantized |

---

## Interview questions

1. Compare encoder-only, decoder-only and encoder-decoder models. Give an example and use case for each.
2. What is masked language modeling vs causal language modeling?
3. Why did decoder-only become the dominant LLM design?
4. What is cross-attention and where is it used?
5. Explain MoE. What are total vs active parameters? What is load balancing?
6. How does an LLM "see" an image?
7. What problem do state-space models like Mamba solve? What is their weakness?
8. How do small models like Phi stay competitive?
9. Bi-encoder vs cross-encoder: when do you use each?

---

Back: [Reasoning Models](09-reasoning-models.md) · Next: [Efficiency](11-efficiency.md)
