# Transformer Architecture in Detail

Almost every modern LLM (GPT, Claude, Gemini, Llama, Mistral, Qwen, DeepSeek) is a **decoder-only Transformer**. This page walks through every component.

> How the Transformer came to be (RNNs → attention → *"Attention Is All You Need"*): see [History & Evolution](13-history-and-evolution.md#era-4-the-road-to-the-transformer-20142017). Other architecture families (encoder-only, encoder-decoder, MoE, multimodal, Mamba): see [LLM Architectures in Detail](10-llm-architectures.md).

---

## 1. The big picture

<a href="../diagrams/svg/05-transformer-overview-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/05-transformer-overview-dark.svg">
  <img src="../diagrams/svg/05-transformer-overview-light.svg" alt="Transformer: the big picture: Input text → Tokenizer → Token embeddings → Transformer block × N → Final norm → Linear layer to vocabulary → Softmax">
</picture></a>

<a href="../diagrams/svg/05-transformer-block-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/05-transformer-block-dark.svg">
  <img src="../diagrams/svg/05-transformer-block-light.svg" alt="Inside one Transformer block: RMSNorm / LayerNorm → Masked multi-head self-attention → + residual → RMSNorm / LayerNorm → Feed-forward network → + residual">
</picture></a>

<details>
<summary>Text version</summary>

```text
flowchart TB
    A[Input text] --> B[Tokenizer]
    B --> C[Token embeddings]
    C --> D[+ Positional information]
    D --> E

    subgraph E[Transformer block × N]
        direction TB
        E1[RMSNorm / LayerNorm] --> E2[Masked multi-head self-attention]
        E2 --> E3((+ residual))
        E3 --> E4[RMSNorm / LayerNorm]
        E4 --> E5[Feed-forward network]
        E5 --> E6((+ residual))
    end

    E --> F[Final norm]
    F --> G[Linear layer to vocabulary: logits]
    G --> H[Softmax: next-token probabilities]
```

</details>

Key sizes (example: a 7B-class model):

| Symbol | Meaning | Typical value |
|---|---|---|
| `N` | Number of layers (blocks) | 32 |
| `d_model` | Hidden size (vector per token) | 4096 |
| `h` | Attention heads | 32 |
| `d_head` | `d_model / h` | 128 |
| `d_ff` | Feed-forward inner size | ~11008 (≈ 2.7×, gated) or 4× for classic FFN |
| `V` | Vocabulary size | 32k–200k |

---

## 2. Embeddings

Each token ID selects one row of an **embedding matrix** of shape `V × d_model`. The result is a matrix `X` of shape `seq_len × d_model`: one vector per token. Similar tokens end up with similar vectors after training.

Many models **tie** the input embedding and the final output layer (same matrix, transposed) to save parameters.

---

## 3. Self-attention

### 3.1 Intuition

> "The **animal** didn't cross the street because **it** was too tired."

To understand *it*, the model must look back at *animal*. Self-attention lets every token pull information from the tokens that matter to it.

### 3.2 The math

For each token vector `x`, three learned projections:

```
Q = X · W_Q     (what am I looking for?)
K = X · W_K     (what do I contain?)
V = X · W_V     (what do I pass along if selected?)

Attention(Q, K, V) = softmax( Q · Kᵀ / √d_k  +  mask ) · V
```

- `Q · Kᵀ` → a `seq_len × seq_len` score matrix: how much token *i* should attend to token *j*.
- `/ √d_k` → keeps scores from growing with dimension, so softmax doesn't saturate.
- `mask` → **causal mask** sets future positions to `-∞`, so a token can only see itself and earlier tokens.
- `softmax` → each row becomes weights summing to 1.
- `· V` → weighted sum of value vectors.

### 3.3 Worked example (tiny numbers)

Tokens: `The`, `cat`, `sat`. We compute the attention output for `sat` with `d_k = 2`.

| Token | K | V |
|---|---|---|
| The | [0, 1] | [1, 0] |
| cat | [1, 0] | [0, 2] |
| sat | [1, 1] | [1, 1] |

Query for `sat`: `q = [1, 0]`

1. **Scores** `q·k`: The = 0, cat = 1, sat = 1
2. **Scale** by √2 ≈ 1.414: `[0, 0.707, 0.707]`
3. **Softmax**: e⁰ = 1, e^0.707 ≈ 2.03 → sum ≈ 5.06 → weights `[0.20, 0.40, 0.40]`
4. **Weighted sum of V**:
   `0.20·[1,0] + 0.40·[0,2] + 0.40·[1,1] = [0.60, 1.20]`

So `sat`'s new vector is mostly built from `cat` and itself: it "attended" to the subject.

### 3.4 Multi-head attention

Instead of one attention with `d_model`-sized vectors, split into `h` heads of size `d_head`. Each head learns different relationships (one may track syntax, another coreference, another the previous token). Outputs are concatenated and projected:

```
MultiHead(X) = Concat(head_1, ..., head_h) · W_O
```

### 3.5 Attention variants used today

| Variant | Idea | Why |
|---|---|---|
| **MHA** (multi-head) | Every head has its own Q, K, V | Original design |
| **MQA** (multi-query) | All heads share one K and V | Much smaller KV cache, faster inference |
| **GQA** (grouped-query) | Groups of heads share K/V | Middle ground; used by Llama 2 70B+, Llama 3, Mistral |
| **MLA** (multi-head latent) | Compress K/V into a small latent vector | DeepSeek; very small KV cache |
| **Sliding-window** | Attend only to the last *w* tokens | Cheaper long sequences (Mistral 7B) |

---

## 4. Feed-forward network (FFN / MLP)

Applied to each token independently after attention:

```
Classic:   FFN(x) = W_2 · GELU(W_1 · x)            # d_model → 4·d_model → d_model
SwiGLU:    FFN(x) = W_2 · (Swish(W_1 · x) ⊙ W_3 · x)   # used by Llama, Mistral, PaLM
```

- Attention **moves information between tokens**.
- FFN **processes information within a token**, and research suggests it stores much of the model's factual knowledge (key-value memories).
- FFNs hold roughly **two-thirds** of a dense model's parameters.

---

## 5. Residual connections and normalization

```
x = x + Attention(Norm(x))
x = x + FFN(Norm(x))
```

- **Residual (skip) connections** let gradients flow through very deep stacks and let each layer make small edits to a shared "residual stream".
- **Normalization** keeps activations at a stable scale.
  - **LayerNorm**: subtract mean, divide by std, learned scale/shift.
  - **RMSNorm**: divide by root-mean-square only. Cheaper; used by Llama, Mistral, most new models.
- **Pre-norm** (normalize *before* each sub-layer, shown above) trains more stably than the original post-norm.

---

## 6. Output layer

The final vector of the **last position** is multiplied by the output matrix (`d_model × V`) to get one logit per vocabulary token. Softmax turns logits into probabilities, then a decoding strategy picks the next token (see [Decoding Strategies](08-decoding-strategies.md)).

During **training**, the model predicts the next token at *every* position in parallel, which is why Transformers train so efficiently.

---

## 7. The KV cache

At inference, tokens are generated one at a time. Without caching, every new token would recompute K and V for all previous tokens.

**KV cache**: store each layer's K and V for previous tokens; each new token computes only its own Q, K, V and attends to the cache.

```
Memory per token = 2 (K and V) × layers × kv_heads × d_head × bytes_per_value
```

Example (Llama-2-7B, FP16, no GQA): `2 × 32 × 32 × 128 × 2 bytes = 0.5 MB per token`
→ a 4,096-token context ≈ **2 GB** of KV cache, *per request*.

This is why GQA/MQA/MLA, KV-cache quantization, and **PagedAttention** (vLLM) matter so much for serving.

Two inference phases:

| Phase | What happens | Bottleneck |
|---|---|---|
| **Prefill** | Process the whole prompt in parallel, fill the KV cache | Compute-bound; sets time-to-first-token |
| **Decode** | Generate one token at a time | Memory-bandwidth-bound; sets tokens/second |

---

## 8. Counting parameters

Per layer (classic 4× FFN, ignoring biases and norms):

```
Attention: 4 · d²   (W_Q, W_K, W_V, W_O)
FFN:       8 · d²   (d → 4d → d)
Total:    12 · d²   per layer
```

GPT-3: 96 layers, d = 12,288 → `12 × 96 × 12,288² ≈ 174B` + embeddings ≈ **175B parameters**. ✔

---

## 9. Attention cost

Self-attention is **O(n²)** in sequence length `n` for both compute and (naively) memory. Doubling the context quadruples the attention work. Solutions: FlashAttention (exact, memory-efficient), sliding-window attention, sparse attention, linear-attention and state-space alternatives (Mamba). See [Efficiency](11-efficiency.md).

---

## Interview questions

1. Walk through what happens to a token from input to output probability.
2. What do Q, K and V represent? Why scale by √d_k?
3. What is the causal mask and why do decoder models need it?
4. Why multi-head instead of one big head?
5. What is the role of the FFN vs attention?
6. Why residual connections? Pre-norm vs post-norm?
7. What is the KV cache, and how big is it for a given model?
8. What are MQA and GQA, and why do they speed up inference?
9. Why is attention O(n²)?

---

Back: [Tokenization](04-tokenization.md) · Next: [Positional Encoding & Long Context](06-positional-encoding-and-long-context.md)
