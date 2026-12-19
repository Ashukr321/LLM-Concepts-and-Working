# Applications of LLMs

LLMs are used anywhere people read, write, search, decide, or code. This page goes industry by industry: **what** LLMs do there, **how** it is built (pattern), and **what to watch out for**.

Patterns used below (see [Fundamentals §6.3](01-llm-fundamentals.md#63-common-architecture-patterns)):
**Prompt** = prompting only · **RAG** = retrieval over your data · **Tools** = function calling · **Agent** = multi-step loop with tools · **FT** = fine-tuning · **Struct** = structured JSON output

---

## 1. Capability map: what LLMs are good at

| Capability | Example tasks |
|---|---|
| **Generate** | Draft emails, articles, code, marketing copy, test cases |
| **Summarize** | Meetings, long reports, legal documents, support threads |
| **Extract** | Fields from invoices, resumes, contracts → JSON |
| **Classify** | Ticket routing, sentiment, spam, intent detection, content moderation |
| **Transform** | Translate, rewrite tone, convert code between languages, text → SQL |
| **Answer questions** | Over docs, knowledge bases, codebases |
| **Reason & plan** | Debugging, analysis, multi-step problem solving |
| **Act** | Call APIs, browse, run code, operate software (agents) |
| **Converse** | Chatbots, tutors, voice assistants |
| **See & hear** (multimodal) | Read screenshots, charts, scanned PDFs, transcribe and understand audio |

---

## 2. Software engineering

| Application | How it works | Pattern |
|---|---|---|
| **Code completion** | Suggests the next lines in the IDE using surrounding code as context | Prompt (fill-in-the-middle) |
| **Coding agents** | Read the repo, edit files, run tests, iterate, open PRs | Agent + Tools |
| **Code review** | Flags bugs, security issues, style problems on a diff | Prompt + RAG (repo context) |
| **Test generation** | Writes unit/integration tests from code or specs | Prompt + Tools (run tests) |
| **Debugging** | Explains stack traces, proposes fixes | Prompt / Agent |
| **Code migration** | Upgrade frameworks, convert languages (e.g. Java 8 → 21, JS → TS) | Agent |
| **Docs generation** | READMEs, API docs, docstrings, PR descriptions | Prompt |
| **Natural language → SQL / shell** | "Show top 10 customers by revenue" → SQL query | Prompt + schema in context |
| **Incident response** | Summarize logs and alerts, suggest likely root causes | RAG + Tools |
| **Codebase Q&A** | "Where is auth handled?" | RAG + grep/file tools |

**Examples**: GitHub Copilot, Claude Code, Cursor, Amazon Q Developer, Gemini Code Assist.
**Watch out**: insecure or subtly wrong code, invented APIs, license issues. Always review and test.

---

## 3. Customer support & service

| Application | Pattern |
|---|---|
| **Support chatbot** answering from help center & policies | RAG |
| **Order status / refunds / account changes** | Tools (authenticated, scoped to the user) |
| **Ticket triage**: classify, prioritize, route | Prompt / FT + Struct |
| **Agent assist**: suggest replies, summarize history for human agents | RAG + Prompt |
| **Conversation summaries & QA scoring** | Prompt |
| **Voice bots** for call centers | Speech-to-text + LLM + text-to-speech |

**Watch out**: wrong policy answers, prompt injection from users, escalation to humans for angry or sensitive cases.

---

## 4. Search & knowledge management

- **Enterprise search / "ask the wiki"**: Q&A over Confluence, Google Drive, Notion, Slack with citations. *(RAG)*
- **AI search engines**: answer with sources instead of a list of links (Perplexity, Google AI Overviews, ChatGPT search). *(RAG + web search tools)*
- **Deep research agents**: browse dozens of sources and write a report. *(Agent)*
- **Semantic search** over products, documents, or tickets using embeddings.

**Watch out**: access control (users must only see documents they're allowed to), stale indexes, citation accuracy.

---

## 5. Healthcare

| Application | Notes |
|---|---|
| **Ambient clinical scribe**: listens to doctor–patient conversation, drafts clinical notes | Saves documentation time; doctor reviews |
| **Medical coding** (ICD/CPT) from notes | Extraction + classification |
| **Summarizing patient records** | Long context / RAG |
| **Patient messaging drafts** | Clinician approves |
| **Literature search & clinical trial matching** | RAG over research |
| **Prior authorization paperwork** | Extraction + form filling |

**Watch out**: patient safety, HIPAA/privacy, hallucinated medical facts. Human-in-the-loop is mandatory; LLMs support clinicians, they don't replace diagnosis.

---

## 6. Finance & banking

| Application | Pattern |
|---|---|
| Analyst assistants: summarize earnings calls, 10-K filings, research | RAG |
| Extract data from statements, invoices, KYC documents | Struct |
| Fraud and compliance: review alerts, draft suspicious-activity narratives | RAG + Prompt |
| Customer chat for banking FAQs and account info | RAG + Tools |
| Regulatory change monitoring | RAG |
| Internal coding & data analysis | Agents |

**Watch out**: strict regulation, auditability, numeric accuracy (use tools for calculations), never auto-execute financial actions without controls.

---

## 7. Legal

- **Contract review**: find risky clauses, compare against a playbook. *(RAG + Struct)*
- **Legal research**: find relevant cases and statutes. *(RAG over legal databases)*
- **Drafting**: first drafts of contracts, memos, letters.
- **E-discovery**: classify and summarize millions of documents.
- **Due diligence**: summarize data rooms in M&A.

**Watch out**: fabricated case citations (lawyers have been sanctioned for this), confidentiality. Always verify citations.

---

## 8. Education

- **Personal tutors** that explain at the student's level and ask guiding questions instead of giving answers.
- **Content creation**: quizzes, lesson plans, flashcards, rubrics.
- **Grading assistance and feedback** on essays and code.
- **Language learning**: conversation practice, corrections.
- **Accessibility**: simplify text, read aloud, translate.

**Watch out**: academic integrity, factual errors, age-appropriate content.

---

## 9. Marketing, sales & content

| Application | Pattern |
|---|---|
| Ad copy, product descriptions, social posts, SEO content | Prompt (+ brand guidelines) |
| Personalized outreach emails | Prompt + CRM data |
| Sales call summaries and CRM updates | Prompt + Tools |
| Lead qualification chat on websites | RAG + Tools |
| Market research from reviews and surveys | Summarize + classify |
| Localization into many languages | Transform |

**Watch out**: brand voice consistency, factual claims about products, spammy mass content.

---

## 10. Data & analytics

- **Text-to-SQL / BI copilots**: ask questions in plain English over databases and dashboards.
- **Data cleaning**: normalize messy addresses, names, categories.
- **Unstructured → structured**: turn emails, PDFs, call transcripts into tables.
- **Analysis agents**: write and run Python to analyze a CSV and produce charts.
- **Report generation**: narrative summaries of metrics.

**Watch out**: wrong joins or filters in generated SQL (show the query to the user), read-only database credentials.

---

## 11. HR & recruiting

- Job description writing, resume screening and parsing, interview question generation, employee helpdesk (policies, benefits), onboarding assistants.

**Watch out**: **bias and discrimination** in screening (heavily regulated in many places), privacy. Keep humans making hiring decisions.

---

## 12. Productivity & everyday tools

- Writing help in email and docs (Gmail, Outlook, Google Docs, Microsoft 365 Copilot, Notion AI).
- Meeting transcription, summaries and action items.
- Inbox triage and reply drafting.
- Spreadsheet formulas and analysis from natural language.
- Personal assistants on phones and laptops.

---

## 13. Other industries

| Industry | Applications |
|---|---|
| **E-commerce** | Product search, shopping assistants, review summaries, catalog enrichment |
| **Manufacturing** | Maintenance manuals Q&A, root-cause analysis from logs, work-order summaries |
| **Telecom** | Network incident summaries, customer care, configuration generation |
| **Government** | Citizen service chat, document processing, translation |
| **Media & gaming** | Scriptwriting help, dynamic NPC dialogue, subtitles and dubbing |
| **Science & research** | Literature review, hypothesis generation, lab protocol drafting, code for analysis |
| **Cybersecurity** | Alert triage, threat-intel summarization, vulnerability explanation, secure code review |
| **Travel & hospitality** | Trip planning, booking assistants, multilingual guest support |
| **Real estate & insurance** | Claims document processing, policy Q&A, listing descriptions |

---

## 14. Case study walkthroughs

### 14.1 Invoice processing (Extract)

<a href="../diagrams/svg/15-invoice-extraction-light.svg"><picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagrams/svg/15-invoice-extraction-dark.svg">
  <img src="../diagrams/svg/15-invoice-extraction-light.svg" alt="Invoice processing (Extract): PDF invoice → OCR or multimodal LLM → LLM with JSON schema → Validate → ERP system">
</picture></a>

<details>
<summary>Text version</summary>

```text
PDF invoice ──► (OCR or multimodal LLM) ──► LLM with JSON schema
          {vendor, invoice_no, date, line_items[], total, tax}
                       │
                       ▼
     Validate: schema ✓, line items sum to total ✓, vendor in master list ✓
                       │
          pass ──► ERP system        fail ──► human review queue
```

</details>

Key ideas: structured output, deterministic validation, human review for exceptions.

### 14.2 Internal HR policy assistant (RAG)

```
Employee question ──► embed ──► vector search over policy docs (filtered by country/role)
        ──► top chunks + question ──► LLM ──► answer + links to source policy
        ──► "Not covered, contact HR" if no relevant chunk found
```

Key ideas: access-filtered retrieval, citations, safe fallback.

### 14.3 Coding agent fixes a bug (Agent)

```
Issue ──► agent reads code (grep, open files) ──► forms hypothesis
      ──► writes failing test ──► edits code ──► runs tests
      ──► tests fail? loop back ──► tests pass ──► opens PR for human review
```

Key ideas: tools (file read/write, shell), feedback from tests, step limits, human approval to merge.

---

## 15. Deciding if an LLM is the right tool

**Good fit**
- Input or output is natural language or messy, unstructured data.
- Some errors are acceptable or can be caught (review, validation, tests).
- Rules are too many or too fuzzy to hand-code.

**Poor fit**
- Exact, deterministic calculation (use code; let the LLM call it).
- Hard real-time, very low latency, or very high volume with tiny budget (consider a small model or classic ML).
- Zero tolerance for error with no way to verify.
- A simple rule, regex, or database query already solves it.

**Build checklist**: define the task → pick a pattern (prompt / RAG / tools / agent / fine-tune) → build an eval set → prototype with a strong model → optimize cost with smaller models → add guardrails, monitoring, and human review where stakes are high.

---

## Interview questions

1. Name five real-world LLM applications and the pattern behind each.
2. Design an LLM-based invoice extraction pipeline. How do you ensure correctness?
3. How would you build a support chatbot that never gives wrong refund policy answers?
4. What extra precautions do healthcare, legal and finance applications need?
5. When is an LLM the *wrong* tool?
6. How do you prevent an enterprise search assistant from leaking documents a user shouldn't see?

---

Back: [Limitations](14-limitations.md) · Start: [LLM Fundamentals](01-llm-fundamentals.md)
