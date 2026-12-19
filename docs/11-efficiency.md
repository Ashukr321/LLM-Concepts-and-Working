# Efficiency: Making LLMs Smaller and Faster

LLMs are expensive in three ways: **memory** (weights + KV cache), **compute** (FLOPs), and **memory bandwidth** (moving weights from GPU memory to compute units for every token). Efficiency techniques attack one or more of these.

---

## 1. Back-of-the-envelope memory math

**Weights** = parameters × bytes per parameter

| Precision | Bytes/param | 7B model | 70B model |
|---|---|---|---|
| FP32 | 4 | 28 GB | 280 GB |
| FP16 / BF16 | 2 | 14 GB | 140 GB |
| INT8 / FP8 | 1 | 7 GB | 70 GB |
| INT4 | 0.5 | ~3.5 GB | ~35 GB |

Add the **KV cache** (grows with context length × concurrent requests) and runtime overhead.

**Training** needs far more: with Adam and mixed precision, roughly **16 bytes per parameter** (weights, gradients, FP32 master weights, two optimizer moments) before activations. A 7B model ≈ 112 GB just for that → multiple GPUs or sharding (ZeRO/FSDP).

**Why decoding is memory-bound**: generating one token requires reading **all weights** once. A 14 GB model on a GPU with ~2 TB/s bandwidth → at most ~140 tokens/s for one request, no matter how many FLOPs the GPU has. Batching many requests reuses the same weight reads.

---

## 2. Quantization

Store weights (and optionally activations / KV cache) in fewer bits.

```
FP16 weight:  0.0371826171875
INT8:         round(0.0371826 / scale) = 19   with scale = 0.00196
Dequantized:  19 × 0.00196 = 0.03724          (small error)
```

| Type | When | Notes |
|---|---|---|
| **Post-training quantization (PTQ)** | After training, no retraining | Fast, most common |
| **Quantization-aware training (QAT)** | Simulate quantization during training | Better quality at very low bits |
| **Weight-only** (W4A16, W8A16) | Weights low-bit, compute in FP16 | Great for memory-bound decoding |
| **Weight + activation** (W8A8, FP8) | Both low-bit | Faster compute on modern GPUs |
| **KV-cache quantization** | Store K/V in 8-bit or 4-bit | Fits longer contexts / more users |

**Popular methods and formats**

| Method | Idea |
|---|---|
| **GPTQ** | Quantize layer by layer, compensating errors using second-order information |
| **AWQ** | Protect the small fraction of "salient" weights that matter most, based on activations |
| **bitsandbytes (NF4)** | 4-bit NormalFloat; used by QLoRA |
| **GGUF** (llama.cpp) | File format with many quant levels (Q4_K_M, Q5_K_M, Q8_0) for CPU/Mac/consumer GPU |
| **FP8** | Native 8-bit float on H100-class GPUs; training and inference |
| **SmoothQuant** | Shift activation outliers into weights so both quantize well |

**Rule of thumb**: 8-bit ≈ no visible loss; 4-bit = small loss, huge savings; below 4-bit degrades noticeably. A larger model at 4-bit often beats a smaller model at 16-bit for the same memory.

---

## 3. Distillation

Train a small **student** to imitate a large **teacher**.

| Kind | Student learns from |
|---|---|
| **Logit / soft-label distillation** | Teacher's full probability distribution (richer than one-hot labels) |
| **Sequence-level / data distillation** | Teacher-generated outputs used as fine-tuning data |
| **Reasoning distillation** | Teacher's chain-of-thought traces (e.g. DeepSeek-R1 distilled into Qwen/Llama models) |

Examples: DistilBERT (40% smaller, ~97% of BERT's performance), small models trained on outputs of frontier models.

---

## 4. Pruning

Remove weights that contribute little.

| Type | What's removed | Speed-up |
|---|---|---|
| **Unstructured** | Individual weights (e.g. 50% zeros) | Needs sparse kernels; 2:4 sparsity has GPU support |
| **Structured** | Whole heads, neurons, layers | Real speed-ups on any hardware; more quality loss |

Methods: SparseGPT, Wanda; layer/width pruning + distillation (e.g. NVIDIA Minitron).

---

## 5. Attention and serving optimizations

| Technique | What it does |
|---|---|
| **FlashAttention** | Computes exact attention in tiles inside fast on-chip SRAM, never writing the full n×n matrix to GPU memory. 2–4× faster, linear memory |
| **PagedAttention** (vLLM) | Stores the KV cache in fixed-size pages like OS virtual memory → little fragmentation, much higher batch sizes |
| **Continuous batching** | Add/remove requests from the running batch at every step instead of waiting for the whole batch to finish |
| **GQA / MQA / MLA** | Share or compress K/V across heads → smaller KV cache (see [Transformer](05-transformer-architecture.md#35-attention-variants-used-today)) |
| **Prefix / prompt caching** | Reuse KV cache for a shared prompt prefix (system prompt, documents) across requests |
| **Speculative decoding** | Small model drafts, big model verifies in parallel (see [Decoding](08-decoding-strategies.md#11-speculative-decoding-speed-not-quality)) |
| **Chunked prefill** | Split long prompt processing into chunks interleaved with decoding to keep latency smooth |
| **Disaggregated prefill/decode** | Run compute-bound prefill and memory-bound decode on separate GPU pools |
| **Tensor / pipeline parallelism** | Split a model too big for one GPU across several |
| **Kernel fusion, CUDA graphs, torch.compile** | Reduce overhead of many small GPU operations |

---

## 6. Architectural efficiency

- **Mixture of Experts**: only a fraction of parameters active per token.
- **Sliding-window / sparse attention**: avoid full O(n²).
- **State-space / hybrid models**: linear time, constant inference memory.
- **Small language models**: trained longer on better data.

See [LLM Architectures](10-llm-architectures.md).

---

## 7. Serving stacks

| Tool | Best for |
|---|---|
| **vLLM** | High-throughput GPU serving, PagedAttention, OpenAI-compatible API |
| **TGI** (Hugging Face) | Production serving with HF ecosystem |
| **TensorRT-LLM / Triton** | Maximum performance on NVIDIA GPUs |
| **SGLang** | Fast serving with structured generation and prefix caching |
| **llama.cpp / Ollama / LM Studio** | Local use on laptops, Macs, CPUs (GGUF) |
| **MLX** | Apple Silicon |

---

## 8. Metrics to watch

| Metric | Meaning |
|---|---|
| **TTFT** | Time to first token (prefill latency) |
| **TPOT / ITL** | Time per output token / inter-token latency |
| **Throughput** | Total tokens/s across all requests |
| **GPU memory utilization** | Weights + KV cache headroom |
| **Cost per million tokens** | The number the business cares about |

There is a trade-off: larger batches raise throughput but increase per-request latency.

---

## Interview questions

1. How much GPU memory does a 13B model need in FP16? In 4-bit?
2. Why is LLM decoding memory-bandwidth-bound?
3. Compare GPTQ, AWQ, and GGUF quantization.
4. What is knowledge distillation? Give an example.
5. How does FlashAttention speed up attention without approximation?
6. What problem does PagedAttention solve?
7. Explain continuous batching.
8. How would you cut inference cost of an LLM service by 5×?

---

Back: [LLM Architectures](10-llm-architectures.md) · Next: [Evaluation & Benchmarks](12-evaluation-and-benchmarks.md)
