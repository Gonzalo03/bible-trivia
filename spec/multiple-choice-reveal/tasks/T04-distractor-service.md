# T04 — DistractorService

## Goal
Return `count` random distractor words for a target word. Distractors come from the question corpus.

## Contracts touched
- `src/application/services/IDistractorService.ts`.
- `src/application/services/SupabaseDistractorService.ts` (or equivalent name reflecting its source).
- A read path into `questions.full_text` — see the source decision below.

## Source decision (must resolve before coding)
Two viable paths. The developer picks one and surfaces the choice in the implementation comment / PR:

1. **Sample from a cached corpus.** On app boot, load all `questions.full_text` once, tokenize, dedupe, cache the word pool in memory. `DistractorService.buildDistractors` samples from the cache. Pros: fast, simple, no per-call I/O. Cons: stale on `questions` updates (acceptable for v1).
2. **Per-call DB sample.** A new Postgres RPC `get_random_words(count, exclude)` that returns N random words by sampling from `questions.full_text`. Pros: fresh. Cons: more I/O per round, schema change.

**Default**: option 1. Pick option 2 only if the developer hits a concrete reason during T04 (cache size, freshness requirement).

## Steps
1. Define `IDistractorService { buildDistractors(target: string, count: number): Promise<string[]> }`.
2. Implement option 1: a tokenizer (split on whitespace, strip punctuation, normalize case to match the verse rendering), a deduped pool, a sampler that excludes `target`.
3. Pool must be loaded lazily on first call and cached for the session. No top-level await.
4. Guarantee: returned array has exactly `count` elements, all distinct, none equal to `target`. If the pool can't satisfy that (tiny corpus), throw a typed error — do NOT return fewer than requested.
5. Log: `[Distractor] built { target, count }`.

## Done when
- Interface and impl exist.
- Returns exactly `count` distinct words, target excluded.
- Pool is cached after first build.
- Throws cleanly when the corpus is too small to satisfy the request.
