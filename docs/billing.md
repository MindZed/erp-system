# Invoice PDFs

The release command adds InvoiceDocument after a successful build. Existing bills get their first snapshot when opened. Check the agency name, address, GSTIN and bank details in settings before issuing invoices.

## Heroku config

Set these server-only values before issuing live bills. Keep the bucket private and use a fresh R2 object read/write key scoped to the bucket.

- R2_ENDPOINT — the account S3 endpoint without the bucket name
- R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY — the S3 credentials
- R2_BUCKET — defaults to infinity-erp
- R2_PREFIX — defaults to finance
- INVOICE_SIGNATURE_BASE64 and INVOICE_SEAL_BASE64 — optional raw base64 PNGs. Private file paths INVOICE_SIGNATURE and INVOICE_SEAL take precedence.

## Workflow

Admins and managers can preview drafts. Issue locks the bill. Record each actual receipt with its transaction reference. Recording a payment does not move money. The outstanding balance changes with each receipt. Due today and overdue use the Indian calendar date and apply to partial balances too.

The database retains version snapshots. Issuing, recording receipts and voiding trigger archiving. Opening the current PDF also captures date-based changes. Files use separate keys under the configured prefix in invoices/{invoiceId}/{version}.pdf. History links use authenticated ERP routes.

If an upload fails, the transaction remains recorded. Reopen the PDF after restoring storage to retry the upload. Confirm “Archived in R2” before distribution. Already archived files require a matching checksum on retrieval. Do not enter the receipt twice.

## Receipt and PDF email

Each payment has a separate receipt. Open or download it from the payment row, or select Email receipt. The first request creates the private receipt under R2_PREFIX/receipts/{invoiceId}/. The receipt shows only that payment and stays unchanged after other payments.

Select Email PDF for the current issued invoice or open Document history to email an earlier version. Check the date and status before sending an older invoice. The review step shows the attachment, message and visible and hidden recipients. These actions work independently of the automatic client email setting in Hosting & Infra.
