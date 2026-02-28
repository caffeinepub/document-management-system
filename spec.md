# Specification

## Summary
**Goal:** Upgrade the DocControl platform with financial automation, OCR extraction, audit trails, version control, bulk upload, smart vendor learning, cash flow forecasting, backup management, and refined role-based access control.

**Planned changes:**
- Add OCR-simulated field extraction on PDF upload (invoice number, vendor name, VAT, dates, amounts, currency) with vendor VAT auto-matching or new-vendor prompt
- Auto-populate upload form with extracted fields and require a confirmation step before saving
- Add duplicate detection (same vendor + invoice number + total amount) with a warning and admin-only override
- Add bulk upload support: select multiple PDFs, run extraction on all, show batch review table with editable fields and suggested document type classification, save as batch
- Implement smart vendor learning: after 5+ invoices, suggest category and VAT rate, flag unusual amounts (3x average); display suggestion chips and warning banner on Upload and Entity Management pages
- Upgrade Dashboard with financial KPIs: monthly revenue, expenses, VAT payable, overdue invoices, top 5 vendors by spending, expense breakdown by category, and 6-month trend bar charts
- Add cash flow forecast section showing projected inflow vs outflow and net position for 30, 60, and 90-day windows
- Implement full audit trail: log upload, edit, delete, download actions with actor, timestamp, and before/after snapshots; add Admin-only Audit Log page with filters and CSV export
- Add metadata version control: store previous versions on every edit, show version history panel in document modal, allow admin to restore previous versions
- Implement smart file naming: auto-generate canonical filename (YYYY-MM-DD_VENDORNAME_INVNUMBER_TOTAL.pdf) and use it in document views and downloads
- Add backup management: BackupRecord type, manual snapshot trigger, backup health status panel, and last 10 backup records table in admin area
- Optimize backend with indexed lookups for invoice_number, vendor_id, issue_date, and total_amount; add cursor/offset pagination to document list queries
- Update DocumentManagement page with paginated fetching, page navigation controls, and preserved filters/sort
- Refine role permissions: Admin (full access), Accountant (upload/edit/dashboard), Viewer (read-only + download); enforce in both backend and frontend UI

**User-visible outcome:** Finance users can upload PDFs with auto-extracted and auto-populated fields, detect duplicates, bulk upload with batch review, view a rich financial dashboard with forecasts, access a full audit trail, manage document version history, benefit from smart vendor suggestions, and experience role-appropriate UI controls throughout the platform.
