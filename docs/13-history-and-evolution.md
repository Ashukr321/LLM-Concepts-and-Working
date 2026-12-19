# History & Evolution of Language Models

From counting word pairs to models that write code and reason. This page has the full story, with a detailed section on **how the Transformer came to be**.

```mermaid
timeline
    title Language modeling milestones
    1990s–2000s : n-gram models : LSTM (1997) : Neural LM (2003)
    2013–2016 : word2vec : Seq2seq : Attention
    2017 : Transformer
    2018–2019 : ELMo, GPT-1, BERT : GPT-2, T5
    2020–2021 : GPT-3 : Scaling laws : Codex, LoRA
    2022 : Chinchilla : InstructGPT, CoT : ChatGPT
    2023 : LLaMA, GPT-4, Claude : Open-weight boom : Mixtral, Mamba
    2024–2025 : Multimodal, long context : Reasoning models : Agents and MCP
```

---

## Era 1: Statistical language models (1980s–2000s)

**n-gram models** estimate the next word from the previous *n − 1* words by counting:

```
P("mat" | "on the") = count("on the mat") / count("on the")
```

- Used in speech recognition, spell check, early machine translation (statistical MT).
- **Problems**: tiny context (2–4 words), data sparsity (most n-grams never seen), needed smoothing tricks (Kneser-Ney), no notion that "cat" and "dog" are similar.

---

## Era 2: Neural language models and word embeddings (2003–2013)

- **Bengio et al. (2003), "A Neural Probabilistic Language Model"**: learn a vector for each word and predict the next word with a neural network. Similar words get similar vectors, so knowledge generalizes.
- **word2vec (Mikolov et al., 2013)** and **GloVe (2014)**: efficient word embeddings trained on billions of words. Famous result: `king − man + woman ≈ queen`.
- **Limitation**: one fixed vector per word. "bank" (river) and "bank" (money) are the same vector.

---

## Era 3: Recurrent networks (RNN, LSTM, GRU)

**RNNs** read text one token at a time, updating a hidden state:

```
h_t = f(W · h_{t-1} + U · x_t)
```

- In principle, unlimited context. In practice, **vanishing/exploding gradients** made long-range learning very hard.
- **LSTM (Hochreiter & Schmidhuber, 1997)**: gates (input, forget, output) and a cell state let information flow over longer distances.
- **GRU (Cho et al., 2014)**: simpler gated variant.
- LSTMs dominated NLP from ~2014–2017: translation, speech, text generation.

**Remaining problems**
1. **Sequential**: token *t* needs token *t−1* first → can't parallelize training across the sequence → slow on GPUs.
2. **Bottleneck**: all past information squeezed into one fixed-size vector.
3. Still struggled with very long dependencies.

---

## Era 4: The road to the Transformer (2014–2017)

### 4.1 Sequence-to-sequence (2014)

**Sutskever, Vinyals & Le (2014)**: one LSTM **encoder** reads the source sentence into a vector; another LSTM **decoder** generates the translation. Worked well, but long sentences suffered: the whole sentence had to fit in **one vector**.

### 4.2 Attention is born (2014–2015)

**Bahdanau, Cho & Bengio (2014), "Neural Machine Translation by Jointly Learning to Align and Translate"**:
- Instead of one summary vector, let the decoder **look back at all encoder states** and compute a weighted average, choosing which source words to focus on for each output word.
- Translation quality on long sentences improved dramatically, and the attention weights showed interpretable word alignments.
- **Luong et al. (2015)** simplified it (dot-product attention).

Attention was still an **add-on** to RNNs, which remained slow and sequential.

### 4.3 Other precursors

- **Self-attention / intra-attention** inside a single sequence (Cheng et al., 2016; Parikh et al., 2016; Lin et al., 2017).
- **Convolutional seq2seq** (Facebook's ConvS2S, 2017) showed you could drop recurrence and parallelize.
- **Memory Networks** and key-value memory ideas.

### 4.4 "Attention Is All You Need" (June 2017)

**Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser, Polosukhin** (Google Brain / Google Research), NeurIPS 2017.

The radical idea: **remove recurrence entirely**. Use only attention (plus simple feed-forward layers).

| Innovation | Why it mattered |
|---|---|
| **Self-attention** | Every token directly connects to every other token: path length 1 between any two words, instead of *n* steps in an RNN |
| **Scaled dot-product attention** | `softmax(QKᵀ/√d)·V`, fast as matrix multiplication |
| **Multi-head attention** | Several attention patterns in parallel |
| **Positional encoding** | Sinusoids to give order without recurrence |
| **Encoder-decoder stacks** | 6 + 6 layers, residuals, LayerNorm |
| **Full parallelism** | All positions processed at once during training → fully uses GPUs/TPUs |

**Results**: new state of the art on English→German and English→French translation at a **fraction of the training cost** of previous models (base model trained in ~12 hours on 8 GPUs).

**Why it changed everything**: parallel training meant you could finally **scale** models and data massively. Every major LLM since is a Transformer descendant.

---

## Era 5: Pre-training + fine-tuning (2018–2019)

| Year | Model | Lab | Contribution |
|---|---|---|---|
| Jan 2018 | **ULMFiT** | fast.ai | Showed pre-train then fine-tune works for NLP (transfer learning) |
| Feb 2018 | **ELMo** | AllenNLP | Contextual embeddings from bidirectional LSTMs: "bank" now depends on context |
| Jun 2018 | **GPT-1** (117M) | OpenAI | Decoder-only Transformer, generative pre-training + fine-tuning |
| Oct 2018 | **BERT** (110M/340M) | Google | Encoder-only, masked LM; crushed 11 NLP benchmarks; became the default NLP backbone |
| Feb 2019 | **GPT-2** (1.5B) | OpenAI | Zero-shot task ability from scale; staged release over misuse concerns |
| 2019 | **RoBERTa, XLNet, ALBERT, DistilBERT** | Various | Better training recipes and smaller BERTs |
| Oct 2019 | **T5** | Google | "Text-to-text" framework: every task as input text → output text |

The paradigm: **pre-train once on huge unlabeled text, fine-tune per task** with small labeled data.

---

## Era 6: Scale (2020–2021)

- **Scaling laws (Kaplan et al., Jan 2020)**: loss falls predictably as a power law with parameters, data, compute.
- **GPT-3 (May 2020, 175B)**: **in-context / few-shot learning**: do new tasks from examples in the prompt, no fine-tuning. Prompting became a way of programming.
- **Vision Transformer (ViT, 2020)**: Transformers took over computer vision too.
- **Switch Transformer (2021)**: Mixture of Experts at trillion-parameter scale.
- **Codex (2021)**: GPT fine-tuned on code → GitHub Copilot.
- **RoPE (2021)**, **LoRA (2021)**: positional encoding and fine-tuning methods still standard today.
- Other large models: Gopher, Megatron-Turing NLG, Jurassic, PaLM (2022, 540B).

---

## Era 7: Alignment and the ChatGPT moment (2022)

- **Chain-of-Thought prompting (Jan 2022)**: "think step by step" unlocks reasoning.
- **InstructGPT (Mar 2022)**: SFT + **RLHF** made a 1.3B instruction-tuned model preferred over 175B GPT-3.
- **Chinchilla (Mar 2022)**: compute-optimal training → more data, not just more parameters.
- **FlashAttention (May 2022)**: fast exact attention.
- **ChatGPT (Nov 30, 2022)**: an RLHF-tuned chat model in a simple interface; ~100M users in about two months. LLMs went mainstream.
- **Constitutional AI (Dec 2022)**: Anthropic's AI-feedback approach to alignment.

---

## Era 8: The LLM boom (2023)

- **LLaMA (Feb 2023)**: Meta's strong open-weight models kicked off the open-source ecosystem (Alpaca, Vicuna, and thousands of fine-tunes).
- **GPT-4 (Mar 2023)**: big jump in reasoning, multimodal input.
- **Claude (Mar 2023)**, **Bard → Gemini (Dec 2023)**: competition among frontier labs.
- **Llama 2 (Jul 2023)**: open weights with commercial license.
- **Mistral 7B (Sep 2023)**, **Mixtral 8×7B (Dec 2023)**: efficient open models; MoE goes mainstream.
- **DPO (May 2023)**: simpler preference tuning.
- **Mamba (Dec 2023)**: state-space alternative to attention.
- Tool use / function calling, RAG, and agent frameworks become standard engineering patterns.

---

## Era 9: Multimodal, long context, reasoning, agents (2024–2025)

- **Long context**: windows grow to hundreds of thousands and millions of tokens.
- **Native multimodality**: text, images, audio and video in one model (e.g. GPT-4o, Gemini).
- **Open models close the gap**: Llama 3, Qwen, DeepSeek-V3 (efficient MoE at frontier quality, Dec 2024).
- **Reasoning models**: OpenAI o1 (Sep 2024), DeepSeek-R1 (Jan 2025, open weights, RL-trained reasoning), and thinking modes in Claude, Gemini and others. **Test-time compute** becomes a new scaling axis.
- **Agents**: models that use computers, browsers and terminals; coding agents that edit whole repositories.
- **Model Context Protocol (MCP, Nov 2024)**: an open standard for connecting models to tools and data.
- **Small models** get strong enough for on-device use.

---

## Big ideas that drove progress

| Idea | Era |
|---|---|
| Represent words as learned vectors | Neural LMs, word2vec |
| Let the model choose what to focus on | Attention |
| Drop recurrence, parallelize everything | Transformer |
| Pre-train on unlabeled text, adapt later | GPT-1, BERT |
| Scale predictably | Scaling laws, GPT-3 |
| Program models with prompts | GPT-3 in-context learning |
| Align with human preferences | RLHF, Constitutional AI, DPO |
| Spend more compute at inference | CoT, reasoning models |
| Connect models to tools and the world | Function calling, agents, MCP |

---

## Must-read papers

1. *A Neural Probabilistic Language Model*, Bengio et al., 2003
2. *Efficient Estimation of Word Representations in Vector Space* (word2vec), Mikolov et al., 2013
3. *Sequence to Sequence Learning with Neural Networks*, Sutskever et al., 2014
4. *Neural Machine Translation by Jointly Learning to Align and Translate*, Bahdanau et al., 2014
5. **_Attention Is All You Need_, Vaswani et al., 2017**
6. *Improving Language Understanding by Generative Pre-Training* (GPT-1), Radford et al., 2018
7. *BERT: Pre-training of Deep Bidirectional Transformers*, Devlin et al., 2018
8. *Language Models are Few-Shot Learners* (GPT-3), Brown et al., 2020
9. *Scaling Laws for Neural Language Models*, Kaplan et al., 2020
10. *Training Compute-Optimal Large Language Models* (Chinchilla), Hoffmann et al., 2022
11. *Training Language Models to Follow Instructions with Human Feedback* (InstructGPT), Ouyang et al., 2022
12. *Chain-of-Thought Prompting Elicits Reasoning in LLMs*, Wei et al., 2022
13. *Constitutional AI: Harmlessness from AI Feedback*, Bai et al., 2022
14. *LoRA: Low-Rank Adaptation of Large Language Models*, Hu et al., 2021
15. *Direct Preference Optimization*, Rafailov et al., 2023
16. *DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via RL*, DeepSeek-AI, 2025

---

## Interview questions

1. What were the limitations of n-gram models and RNNs?
2. How did attention fix the seq2seq bottleneck?
3. What made the Transformer better than LSTMs? Why did it enable scaling?
4. What is the difference between GPT-1 and BERT in approach?
5. What did GPT-3 demonstrate that was new?
6. Why was InstructGPT / ChatGPT such a big shift?
7. What is the "new scaling axis" introduced by reasoning models?

---

Back: [Evaluation & Benchmarks](12-evaluation-and-benchmarks.md) · Next: [LLM Limitations](14-limitations.md)
