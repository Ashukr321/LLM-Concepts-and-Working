# LLM Key Terminology

## Core concepts

| Term | Meaning |
|---|---|
| **LLM** | Large Language Model: a neural network trained to predict the next token over huge text corpora. |
| **Token** | The unit an LLM reads and writes: a word, part of a word, or symbol. ~4 characters of English. |
| **Tokenizer** | Converts text to token IDs and back. Common algorithms: BPE, WordPiece, SentencePiece. |
| **Vocabulary** | The fixed set of tokens a model knows (often 30k–250k). |
| **Parameters / weights** | The learned numbers inside the model. "70B" = 70 billion parameters. |
| **Embedding** | A dense vector that represents a token, sentence or document so that similar meanings are close together. |
| **Transformer** | The neural network architecture behind modern LLMs, built on self-attention. |
| **Self-attention** | Mechanism that lets each token weigh how relevant every other token is. |
| **Multi-head attention** | Several attention operations in parallel, each learning different relationships. |
| **Query, Key, Value (Q/K/V)** | Projections used in attention: queries are matched against keys to weight values. |
| **Positional encoding** | Tells the model token order (sinusoidal, learned, RoPE, ALiBi). |
| **Decoder-only** | Architecture of GPT, Claude, Llama: generates text left to right. |
| **Encoder-only** | Architecture of BERT: good for understanding/classification and embeddings, not generation. |
| **Encoder-decoder** | Architecture of T5: encode input, decode output; used for translation, summarization. |
| **Logits** | Raw scores for every vocabulary token before softmax. |
| **Softmax** | Turns logits into probabilities that sum to 1. |
| **Autoregressive** | Generates one token at a time, each conditioned on the previous ones. |

## Training

| Term | Meaning |
|---|---|
| **Pre-training** | Large-scale next-token training on raw data; produces a base model. |
| **Base model** | A pre-trained model that continues text but is not tuned to follow instructions. |
| **Fine-tuning** | Further training of a pre-trained model on a smaller, specific dataset. |
| **SFT** | Supervised Fine-Tuning on prompt → ideal response pairs. |
| **Instruction tuning** | SFT focused on following natural-language instructions. |
| **RLHF** | Reinforcement Learning from Human Feedback: humans rank outputs, a reward model learns preferences, the LLM is optimized against it. |
| **RLAIF / Constitutional AI** | Like RLHF but feedback comes from an AI guided by written principles. |
| **DPO** | Direct Preference Optimization: learns from preference pairs without a separate reward model. |
| **Reward model** | A model that scores how good a response is. |
| **PEFT** | Parameter-Efficient Fine-Tuning: train only a small number of extra parameters. |
| **LoRA / QLoRA** | Popular PEFT methods: add small low-rank matrices; QLoRA does it on a quantized model. |
| **Distillation** | Train a small "student" model to imitate a large "teacher". |
| **Scaling laws** | Empirical rule that loss falls predictably as parameters, data and compute grow. |
| **Loss / cross-entropy** | The training objective: how surprised the model is by the true next token. |
| **Perplexity** | exp(loss); lower means the model predicts text better. |
| **Epoch** | One full pass over the training dataset. |
| **Overfitting** | Memorizing training data instead of generalizing. |
| **Catastrophic forgetting** | Losing general skills after narrow fine-tuning. |

## Inference & generation

| Term | Meaning |
|---|---|
| **Inference** | Running a trained model to produce output. |
| **Prompt** | The input text you send to the model. |
| **System prompt** | High-priority instructions that set the model's role and rules. |
| **Context window** | Max tokens (input + output) the model can handle at once. |
| **Max tokens** | Limit on how many tokens the model may generate. |
| **Temperature** | Randomness of sampling. 0 ≈ deterministic, higher = more creative/varied. |
| **Top-p (nucleus sampling)** | Sample only from the smallest set of tokens whose probabilities sum to p. |
| **Top-k** | Sample only from the k most likely tokens. |
| **Greedy decoding** | Always pick the most likely token. |
| **Beam search** | Keep several candidate sequences and choose the best overall. |
| **Stop sequence** | A string that ends generation when produced. |
| **Streaming** | Sending tokens to the client as they are generated. |
| **KV cache** | Stores attention keys/values of past tokens so generation does not recompute them. |
| **Prompt caching** | Provider feature that reuses processing of a repeated prompt prefix to cut cost and latency. |
| **Latency / TTFT** | Time to first token: how quickly a response starts. |
| **Throughput** | Tokens generated per second. |
| **Quantization** | Storing weights in fewer bits (8-bit, 4-bit) to cut memory and speed up inference. |
| **Mixture of Experts (MoE)** | Only some "expert" sub-networks run per token, so huge models are cheaper to run. |
| **Speculative decoding** | A small model drafts tokens; the big model verifies them in one pass for speed. |
| **Batching** | Processing many requests together to use the GPU efficiently. |

## Prompting

| Term | Meaning |
|---|---|
| **Prompt engineering** | Designing inputs to get reliable, high-quality outputs. |
| **Zero-shot** | Asking the model to do a task with no examples. |
| **Few-shot** | Including a few input → output examples in the prompt. |
| **In-context learning** | The model adapting to a task from the prompt alone, without weight updates. |
| **Chain-of-Thought (CoT)** | Asking the model to reason step by step before answering. |
| **Reasoning / thinking models** | Models trained to produce an internal reasoning trace before the final answer. |
| **Self-consistency** | Sample several reasoning paths and take the majority answer. |
| **ReAct** | Prompt pattern that interleaves Reasoning and Acting (tool calls). |
| **Structured output** | Forcing output into JSON or a schema. |
| **Prompt template** | A reusable prompt with placeholders filled at runtime. |

## RAG, tools & agents

| Term | Meaning |
|---|---|
| **RAG** | Retrieval-Augmented Generation: fetch relevant documents and add them to the prompt. |
| **Chunking** | Splitting documents into smaller pieces for embedding and retrieval. |
| **Vector database** | Stores embeddings and finds the most similar ones fast (pgvector, Pinecone, Qdrant). |
| **Cosine similarity** | Common measure of how close two embedding vectors are. |
| **ANN / HNSW** | Approximate Nearest Neighbor search; HNSW is a popular graph-based ANN index. |
| **Hybrid search** | Combining keyword search (BM25) with vector search. |
| **Re-ranking** | A second model re-orders retrieved results for relevance. |
| **Grounding** | Tying the answer to provided sources to reduce hallucination. |
| **Function calling / tool use** | The model outputs a structured request to call a function you define. |
| **Agent** | An LLM running in a loop that plans, calls tools, observes results and continues until a goal is met. |
| **Multi-agent system** | Several agents (often with different roles) cooperating on a task. |
| **MCP** | Model Context Protocol: an open standard for connecting LLM apps to tools and data sources. |
| **Memory** | Ways to persist information across turns or sessions (summaries, vector stores, files). |

## Quality, safety & evaluation

| Term | Meaning |
|---|---|
| **Hallucination** | Fluent but false or made-up output. |
| **Knowledge cutoff** | Date after which the model has no training data. |
| **Alignment** | Making model behavior match human intent and values. |
| **Guardrails** | Checks on input/output: filters, validators, policies. |
| **Prompt injection** | Malicious instructions hidden in user input or retrieved content that hijack the model. |
| **Jailbreak** | Prompting tricks to bypass a model's safety rules. |
| **Data leakage** | The model revealing secrets, PII, or training data. |
| **Bias** | Systematic unfairness inherited from training data. |
| **Evals** | Test suites that measure model/app quality on representative tasks. |
| **LLM-as-a-judge** | Using an LLM to grade another model's outputs. |
| **Benchmarks** | Standard test sets, e.g. MMLU (knowledge), HumanEval / SWE-bench (coding), GSM8K (math). |
| **BLEU / ROUGE** | Older n-gram overlap metrics for translation / summarization. |
| **Red teaming** | Deliberately attacking a model to find failures before users do. |

## Model types & deployment

| Term | Meaning |
|---|---|
| **Foundation model** | A large general-purpose model adapted to many tasks. |
| **Multimodal model** | Handles more than text: images, audio, video. |
| **SLM** | Small Language Model: fewer parameters, cheaper, can run on device. |
| **Open-weight model** | Weights are downloadable (Llama, Mistral, Qwen); you can self-host. |
| **Closed model** | Accessed only through the provider's API (GPT, Claude, Gemini). |
| **Embedding model** | A model that outputs vectors instead of text, used for search and RAG. |
| **API rate limit** | Max requests/tokens per minute allowed by a provider. |
| **Token pricing** | Cost per million input/output tokens; output is usually pricier. |
| **LLMOps** | Practices for deploying, monitoring, evaluating and versioning LLM apps. |

---

Back: [LLM Fundamentals](01-llm-fundamentals.md) · Next: [Interview Questions](03-interview-questions.md)
