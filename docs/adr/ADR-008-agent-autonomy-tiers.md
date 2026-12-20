# ADR-008: Assistant autonomy tiers

- Status: accepted · Date: 2026-12-20

| Tier | What | Behaviour | Examples |
|---|---|---|---|
| 0 | Read | answer directly, cite the tab | "untung hari ini?" |
| 1 | Low-risk, reversible | do it, toast with **Batalkan** (10 s) | add note, add task, set reminder |
| 2 | Changes stock or money | **draft card → owner/staff taps Simpan** | sale, stock in/out, purchase, payment |
| 3 | Messages a customer | **owner approval**, one message or a listed batch | payment reminder, send nota link |

- Every tool declares its tier in code. The runtime enforces it, never the prompt.
- Multi-step tasks show one **PlanCard** with all steps and need one confirmation. Max 8 tool steps per run.
- The owner may *lower* autonomy (e.g. make tier 1 also confirm). Tier 2 and 3 cannot be raised to automatic in Phase 1.
- AI output is marked with the small ✦ icon only (design rule), never banners.
