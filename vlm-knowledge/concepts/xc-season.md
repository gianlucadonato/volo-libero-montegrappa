---
type: concept
status: current
summary: XC Montegrappa season: 1 Oct – 30 Sep, named after the year it ends in, turns over automatically.
sources:
  - lib/xc-season.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [xc]
---
# XC season

## Meaning

The XC Montegrappa year runs 1 October – 30 September and is named after the
year it ends in (1 Oct 2026 – 30 Sep 2027 = **2027**). Certificates for the
finished season are handed out at the October social dinner.

## In the code

`xcSeasonYear()` in `lib/xc-season.ts` switches on 1 October (UTC) by itself.
The matching edition row does **not** create itself: see [[new-xc-season]].

## Not to be confused with

[[membership-year]] (calendar year, switched by hand).

## Related

- [[xc-montegrappa]], [[xc-edition-and-tasks]]
