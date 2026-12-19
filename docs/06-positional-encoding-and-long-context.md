# Positional Encoding & Long Context

## 1. Why position information is needed

Self-attention is **permutation-invariant**: without extra information, "dog bites man" and "man bites dog" look identical to it (just a set of vectors). Positional encoding injects word order.

---

## 2. Approaches

### 2.1 Sinusoidal (original Transformer, 2017)

Add a fixed vector to each token embedding:

```
PE(pos, 2i)   = sin(pos / 10000^(2i/d))
PE(pos, 2i+1) = cos(pos / 10000^(2i/d))
```

- Each dimension pair is a wave with a different frequency, like the hands of a clock.
- No parameters to learn.
- In theory extrapolates to longer lengths; in practice, poorly.

### 2.2 Learned absolute positions (GPT-2, BERT)

A trainable vector per position (0 … max_len−1), added to the embedding.
- Simple, works well within the trained length.
- **Cannot** handle positions beyond `max_len` at all.

### 2.3 Relative positions (T5, Transformer-XL)

Instead of "I am at position 57", the model learns biases for "these two tokens are 3 apart". Generalizes better, since language cares about relative distance.

### 2.4 RoPE: Rotary Position Embedding (Llama, Mistral, Qwen, most modern LLMs)

Rotate the **query and key** vectors by an angle proportional to their position. Each pair of dimensions rotates at a different frequency.

```
q_m = R(m·θ) · q        k_n = R(n·θ) · k
q_m · k_n  depends only on (m − n)      ← relative position, for free
```

Why it's popular:
- Encodes **relative** position inside the attention dot product.
- No extra parameters; works with KV caching.
- Can be **stretched** to longer contexts (see §4).

### 2.5 ALiBi: Attention with Linear Biases (BLOOM, MPT)

No position embedding at all. Add a penalty to attention scores proportional to distance: `score − m · |i − j|`, with a different slope `m` per head. Distant tokens get attended less. Extrapolates to longer sequences well.

### 2.6 Comparison

| Method | Relative? | Extra params | Extrapolation | Used by |
|---|---|---|---|---|
| Sinusoidal | No | None | Weak | Original Transformer |
| Learned absolute | No | Yes | None | GPT-2, BERT |
| Relative bias | Yes | Yes | Good | T5 |
| **RoPE** | Yes | None | Good with scaling | Llama, Mistral, Qwen, DeepSeek |
| ALiBi | Yes | None | Good | BLOOM, MPT |

---

## 3. What limits context length?

| Constraint | Why |
|---|---|
| **Attention compute** | O(n²): 2× context = 4× attention work |
| **KV cache memory** | Grows linearly with tokens, per request (see [Transformer](05-transformer-architecture.md#7-the-kv-cache)) |
| **Training data** | The model must see long sequences in training to use them well; long, coherent documents are rare |
| **Position generalization** | Positions never seen in training behave unpredictably |

---

## 4. How context windows got longer

Context grew from 512 tokens (BERT, 2018) and 2k (GPT-3) to hundreds of thousands and even millions of tokens. Techniques:

| Technique | Idea |
|---|---|
| **Position Interpolation** | Squeeze longer positions into the trained range (divide position by a factor), then fine-tune briefly |
| **NTK-aware / YaRN scaling** | Scale RoPE frequencies unevenly: keep high-frequency (local) detail, stretch low-frequency (long-range) dims |
| **Long-context continued pre-training** | Train for a while on long documents at the target length |
| **FlashAttention** | Exact attention without materializing the n×n matrix; makes long sequences fit in memory |
| **Sliding-window / sparse attention** | Each token attends to a local window plus a few global tokens |
| **Ring attention / sequence parallelism** | Split a very long sequence across many GPUs |
| **GQA / MLA, KV-cache quantization** | Shrink the KV cache so long contexts fit at inference |

---

## 5. Long context in practice

### 5.1 "Lost in the middle"

Research (Liu et al., 2023) showed models recall information at the **start and end** of a long prompt better than information in the **middle**. Newer models are much better, but it's still good practice to:

- Put key instructions at the start **and** restate the question at the end.
- Put the most relevant documents near the question.

### 5.2 Needle-in-a-haystack test

Hide one fact ("the magic number is 42") at various depths in a long document and ask for it. Simple retrieval like this is now near-perfect for strong models, but it is easier than real tasks that require **reasoning across** many parts of a long context.

### 5.3 Long context vs RAG

| Long context | RAG |
|---|---|
| Simple: put everything in | Needs chunking, embeddings, retrieval |
| Model sees full context, good for cross-document reasoning | Only sees top-k chunks; may miss things |
| Expensive and slower per call (mitigate with prompt caching) | Cheap per call |
| Bounded by window size | Scales to millions of documents |

They are complementary: retrieve a generous set of relevant material, then let a long-context model reason over it.

---

## Interview questions

1. Why does a Transformer need positional encoding?
2. Explain RoPE and why it yields relative position information.
3. How does ALiBi differ from RoPE?
4. Why can't a model with learned absolute positions go beyond its max length?
5. How are models extended to longer contexts after pre-training?
6. What is "lost in the middle", and how do you design prompts around it?
7. When would you use long context instead of RAG?

---

Back: [Transformer Architecture](05-transformer-architecture.md) · Next: [How LLMs Are Trained](07-how-llms-are-trained.md)
