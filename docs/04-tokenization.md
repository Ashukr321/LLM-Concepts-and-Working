# Tokenization Deep Dive

An LLM never sees characters or words. It sees **token IDs**: integers that index into a fixed vocabulary. Tokenization is the first and last step of every LLM call.

```
"Hello world!"  ──►  ["Hello", " world", "!"]  ──►  [9906, 1917, 0]  ──►  model
```

---

## 1. Why not just use words or characters?

| Approach | Problem |
|---|---|
| **Word-level** | Vocabulary explodes (every name, typo, inflection). Unknown words become `<UNK>`. |
| **Character-level** | Tiny vocabulary, but sequences get very long, so attention is expensive and meaning is spread thin. |
| **Sub-word (used today)** | Common words = 1 token, rare words split into pieces. Fixed vocabulary, no unknown words, reasonable length. |

---

## 2. Byte-Pair Encoding (BPE) step by step

BPE is used by the GPT family, Llama, and many others (usually on **bytes**, so any text, emoji, or binary-ish string can be encoded).

**Training the tokenizer** on the toy corpus: `low low low lower lowest newer newer`

1. Start with single characters as the vocabulary:
   `l o w e r s t n`
2. Count every adjacent pair. Most frequent: `l o` (appears in all "low*" words).
3. Merge it into a new token `lo`. Recount.
4. Next most frequent: `lo w` → merge into `low`.
5. Then `e r` → `er`, then `n e` → `ne`, then `ne w` → `new`, `new er` → `newer` ...
6. Repeat until the vocabulary reaches the target size (e.g. 50k–200k).

The ordered **list of merges** *is* the tokenizer. To encode new text, apply the merges in the same order.

```
"lowest"  →  l o w e s t  →  lo w e s t  →  low e s t  →  ["low", "est"]
```

### Other algorithms

| Algorithm | Used by | Idea |
|---|---|---|
| **BPE / byte-level BPE** | GPT, Llama 3, Mistral | Merge most frequent pairs |
| **WordPiece** | BERT | Merge the pair that most increases training-data likelihood |
| **Unigram LM** | T5, many SentencePiece models | Start big, prune tokens that hurt likelihood least |
| **SentencePiece** | Llama 1/2, T5, Gemma | A library: treats text as a raw stream (spaces become `▁`), runs BPE or Unigram |

---

## 3. Special tokens

| Token | Purpose |
|---|---|
| `<bos>` / `<s>` | Beginning of sequence |
| `<eos>` / `</s>` / `<\|endoftext\|>` | End of sequence: tells generation to stop |
| `<pad>` | Fills shorter sequences in a batch |
| Chat template tokens | Mark roles, e.g. `<\|im_start\|>user ... <\|im_end\|>` |
| Tool / image tokens | Mark tool calls or image patches in multimodal models |

Chat APIs hide these. Under the hood, your `messages` list is rendered into one long token sequence using a **chat template**.

---

## 4. Practical consequences

### 4.1 Rules of thumb (English)
- 1 token ≈ 4 characters ≈ ¾ of a word
- 100 tokens ≈ 75 words
- 1 page of text ≈ 500–700 tokens

### 4.2 Not all text costs the same

| Text | Why it costs more tokens |
|---|---|
| Non-English (Hindi, Japanese, Arabic...) | Tokenizers are trained mostly on English, so other scripts split into more pieces. The same sentence can cost 2–4× more. |
| Code | Indentation, symbols, and identifiers like `getUserByIdAsync` split into many pieces |
| Numbers | `1234567` may split as `123`, `456`, `7`: arithmetic becomes harder |
| Rare words, names, typos | Split into many sub-word pieces |
| Whitespace | `" hello"` and `"hello"` are different tokens |

### 4.3 Tokenizer quirks explain famous LLM failures

- **"How many r's in strawberry?"** The model sees something like `["str", "aw", "berry"]`, not letters, so counting characters is hard.
- **Reversing strings / spelling**: same reason.
- **Arithmetic on long numbers**: digits are chunked inconsistently.
- **Trailing spaces in prompts** can change outputs because they change the tokens.

### 4.4 Vocabulary size trade-off

| Larger vocabulary (e.g. 200k) | Smaller vocabulary (e.g. 32k) |
|---|---|
| Fewer tokens per text → longer effective context, cheaper | More tokens per text |
| Bigger embedding and output layers | Smaller model head |
| Better multilingual coverage | Rare scripts get fragmented |

---

## 5. Try it yourself

```python
# pip install tiktoken
import tiktoken

enc = tiktoken.get_encoding("cl100k_base")
ids = enc.encode("Tokenization is surprisingly important!")
print(ids)
print([enc.decode([i]) for i in ids])
print(len(ids), "tokens")
```

```python
# pip install transformers
from transformers import AutoTokenizer

tok = AutoTokenizer.from_pretrained("gpt2")
print(tok.tokenize("unbelievable strawberry"))
```

Each provider counts tokens with its own tokenizer. Use the provider's token-counting endpoint or SDK for accurate billing estimates.

---

## Interview questions

1. Why do LLMs use sub-word tokenization instead of words or characters?
2. Walk through how BPE builds its vocabulary.
3. Why does the same prompt cost more in Hindi than in English?
4. Why do LLMs struggle to count letters in a word?
5. What is the trade-off of a larger vocabulary?
6. What is a chat template?

---

Back: [Interview Questions](03-interview-questions.md) · Next: [Transformer Architecture](05-transformer-architecture.md)
