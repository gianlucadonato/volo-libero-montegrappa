---
type: decision
status: accepted
summary: sendMail checks Resend's returned error and logs it, but never throws, so callers such as the Stripe webhook are not failed or retried by an email problem.
date: 2026-11-10
prs: [107]
sources:
  - lib/sendMail.ts
  - emails/sendPaymentConfirmationEmail.ts
verified: 5b1dd75
updated: 2026-12-19
tags: [email, observability]
---

# Email send failures are logged, not thrown

## Context

The Resend SDK does not throw on API errors; it returns them in `error`.
`sendMail` ignored the result, so senders logged success even when Resend
rejected the request. After the sender address changed, a production password
reset logged success but never reached Resend (#107).

## Decision

- `lib/sendMail.ts` checks the Resend response: a rejected send is logged at
  error level with the Resend error, sender, recipient and subject; a success
  logs the Resend email id. Both reach stdout and PostHog Logs.
- A failed send is still **not thrown**, on purpose.

## Alternatives considered

- **Throw on failure** — rejected: the Stripe webhook awaits the payment
  confirmation email, and failing it would make Stripe retry the event.

## Consequences

- Email problems are visible in logs but never break the flow that sent them.
- Callers that need to know whether an email went out must check logs; there is
  no return-value contract for it.

## Related

- System: [[observability]], [[memberships-and-payments]], [[auth-and-onboarding]]
