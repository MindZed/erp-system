# Hosting and infrastructure

Admins and managers can open Finance → Hosting & Infra. Add one service per independent renewal date. A domain, SSL certificate and server can have different providers and terms. Select an existing project, then enter the public service name, provider, plan, resources, start date, term and pre-tax INR amounts. Keep credentials out of the resource field. Resource details can appear on client agreements.

The register estimates gross profit across currently covered terms. Price and cost are per term. Provider costs are estimates and do not post expenses. Reuse plan copies the configuration into a new form with the service name, project, recipients and automation switches cleared.

## Renewal job

The production web process in server.ts runs at or after 09:00 Asia/Kolkata, including a same-day restart check. It needs a running web process. There is no separate scheduler add-on to configure. Set HOSTING_REMINDERS=off to pause the job including drafts and outbound notices.

- Active admins and the active project manager with manager access receive in-app alerts at 30, 15, 7, 1 and 0 days remaining, plus one after expiry. An internal alert can catch up to the current interval. Suspended and cancelled services skip processing.
- Enable automatic draft generation per service and select the tax treatment. The first run within 30 days through expiry creates one draft for the next term with the current fee and expiry as its due date. Review any draft after editing a plan. Existing drafts are never silently rewritten. Voiding a draft does not create a replacement.
- Confirm renewal advances coverage by one saved term starting the day after the previous term. This does not pay a supplier, provision infrastructure or mark any invoice paid. Suspensions and cancellations are tracking states only.
- An admin can turn on Automatic client emails under Finance → Hosting & Infra. Enable notices on each intended service too. The database setting is imported from HOSTING_CLIENT_EMAILS only when first initialized by the release script and otherwise defaults to off. Later releases preserve the saved choice. Changes are audited. Turning this off blocks future scheduled sends, without recalling any already submitted messages. Verify the preview and all recipients before saving. Notices use the same five dates through expiry and contain no attachments or internal costs. There are no backdated client sends. A service added after the daily run is checked on the next run.
- The service ID, expiry and notice interval identify each scheduled send. A provider failure is logged and triggers an internal alert. Check Resend before retrying an unconfirmed or stuck processing event. Accepted indicates provider acceptance only.

## Documents and mail

Use the SLA editor from Hosting & Infra, Billing, or an invoice. Check the parties, coverage, measurement rules, exclusions, remedies and support commitments. The sample clauses and 99.5% target are examples. Preview before saving. The unsigned PDF is independent of billing and has signature lines for both parties.

The existing private R2 credentials need object list, read and write access. SLAs use R2_PREFIX/hosting-slas/{projectId}/ and distinct filenames per agreement. Keep the prefix stable. The archive is listed per project. Identical terms reopen the existing PDF.

Use Email PDF on an issued invoice (including payment updates) or saved agreement. Use Email receipt beside each individual payment or Email this version inside Document history for an earlier invoice. Review the exact file, To, CC, BCC and message, then confirm sending. The server needs RESEND_API_KEY and a verified sender. BILLING_FROM defaults to MindZed Technologies <hello@mindzed.tech>. Manual sends are independent of the automatic notice switch. Recent activity is available on Hosting & Infra.

## Release and tests

The Heroku release script adds HostingService and HostingEvent, foreign keys and indexes. No existing records are converted. Run node --test scripts/test-hosting.cjs for validation, calendar and PDF tests. Integration tests require a disposable seeded releasecheck database at the exact loopback URL in the test, with a project assigned to a manager and active admins. They use a fake mail transport and leave test fixtures in that database.
