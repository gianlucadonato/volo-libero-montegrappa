---
type: decision
status: accepted
summary: /membership is readable by everyone; only the purchase button asks for a verified email and a complete profile, and the missing steps come back to /membership?checkout=1, which starts Stripe Checkout by itself.
date: 2026-12-23
prs: [351]
sources:
  - app/(public)/membership/page.tsx
  - components/PurchaseButton.tsx
  - components/membership/MembershipOffer.tsx
  - components/auth/Login.tsx
  - components/forms/login-form.tsx
  - components/auth/AuthLink.tsx
verified: 821934c
updated: 2026-12-23
tags: [membership, onboarding]
---

# Membership page open to everyone, onboarding asked at purchase

## Context

`/membership` called `requireOnboardedUser()` for every logged-in user, so a
pilot with an unverified email or an incomplete profile was sent away before
even reading the offer. Once the step was done they came back to the page
and had to click the purchase button again. The login dialog opened by the
button had no destination either, so its paths (unverified email, signup,
Google) ended on `/profile` instead of the payment (fixed in 821934c).

## Decision

- Anyone can read `/membership`, logged in or not, whatever their
  [[onboarding-status]].
- Only the purchase button, shown while sales are open and the user holds no
  membership for the year, asks for the missing step. It goes straight to
  `/verify-email` or `/profile/edit` without calling the checkout API. Its
  callback is `/membership?checkout=1`.
- On `/membership?checkout=1` the button starts the checkout by itself. It
  drops the query first, so going back from Stripe does not open a second
  session. A ref stops React Strict Mode's double effect from creating two
  sessions. When both steps are missing they chain, then land on Stripe.
- The login dialog opened by the button uses the same destination for the
  login form, Google and the "sign up" link (`Login`'s `callbackUrl` prop). So
  every way out of it ends at checkout.
- The checkout API keeps its own 403 `EMAIL_NOT_VERIFIED` /
  `PROFILE_INCOMPLETE` check. The button handles that 403 too, with the same
  callback.

## Alternatives considered

- **Keep the page gated**: rejected. Pilots must be able to read the price and
  what the membership includes before doing any paperwork.
- **Return to `/membership` and let the user click again**: rejected. The
  user already said they want to pay, so making them click a second time
  loses some of them.

## Consequences

- Any new "buy" entry point should reuse `/membership?checkout=1` as its
  callback, not `/membership`.
- Visitors (no session) never auto-start: the page only honours `checkout=1`
  for a logged-in user.

## Related

- System: [[memberships-and-payments]], [[auth-and-onboarding]]
- [[2026-11-09-require-email-verification-and-complete-profile]]
- [[2026-12-23-new-accounts-complete-profile-logins-gated-when-needed]]
- [[2026-12-11-membership-sales-open-switch]]
