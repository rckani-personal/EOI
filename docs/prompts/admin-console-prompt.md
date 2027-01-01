# Central Administration Console — development prompt

Saved copy of the request used to build the `/admin` console.

## 1. Project context
Expressions of India is a cultural discovery and editorial platform: "Discover Culture. Experience Heritage. Connect Globally."
It combines editorial content, Indian arts and heritage, global and India-based cultural events, personalization, profiles, newsletters, commercial partnerships and affiliate monetization, and AI-assisted discovery.

## 2. Admin application architecture
Build a dedicated administration area at `/admin` with routes:
`/admin/dashboard`, `/admin/editorial`, `/admin/content`, `/admin/sources`, `/admin/events`, `/admin/users`, `/admin/taxonomy`, `/admin/newsletters`, `/admin/campaigns`, `/admin/partners`, `/admin/affiliates`, `/admin/revenue`, `/admin/ai`, `/admin/moderation`, `/admin/analytics`, `/admin/integrations`, `/admin/system`, `/admin/roles`, `/admin/audit-logs`.
Use the existing stack. Reuse models, services and APIs. Do not add a separate database.

## 3. Admin dashboard
Configurable dashboard with business, editorial, events, platform health metrics, date/country/category filters, drill-down, CSV exports and configurable widgets. No hardcoded statistics; identify unavailable metrics.

## 4. Editorial CMS
Create, edit, preview, submit, approve, reject, publish, schedule, unpublish, archive and restore. Rich content fields, SEO, slug, author, source URL, original date, attribution, category, tags, language, region, related and featured content. Approval workflow and revision history. Homepage placement for hero, featured, trending, regional, festival, editor's pick and recommended. Keep original and aggregated content distinct. Respect copyright and attribution.

## 5. Content aggregation administration
Manage RSS, Atom, APIs, publisher, institution, government, museum and event sources. Registration, validation, taxonomy mapping, enable/disable, sync settings, health, error logs, retry, quality scoring and duplicate detection. Show last and next sync, items retrieved, accepted, rejected, duplicates and failure reason. Never scrape in violation of terms.

## 6. Global events administration
Manual add, import, review, edit, approve, reject, publish, feature, cancel, postpone, archive and merge duplicates. Event data: name, description, AI summary, category, organizer, venue, address, city, state, country, coordinates, dates, time zone, images, registration URL, official source, verified price and currency, status, last verified. Filters and map visualisation. Event source administration, hourly sync, job history, retry, duplicates, missing data, expired and cancellation detection, quota monitoring, operational alerts.

## 7. User management
Search, filter, view profile, status, auth provider, registration date, preferred location, interests and newsletter status. View saved content only where authorized. Suspend/reactivate, review reports, support workflows, permitted segmentation. Never expose passwords, secrets or tokens. Strict authorization and audit logging.

## 8. Newsletter and marketing
Templates, campaigns, recipients, segments, content, preview, test email, schedule, send, pause and performance tracking: delivery, bounce, unsubscribe, click-through, status, subscriber growth, segment performance. Consent, suppression and unsubscribe compliance.

## 9. Partner, affiliate and monetization administration
Partner and affiliate network registration, profiles, referral and campaign links, sponsored stories and events, commission configuration, conversion imports, verification and settlement tracking. Dashboards for clicks, confirmed conversions, pending/approved/paid commissions and revenue by partner, campaign and geography. Currency handling with recorded source and timestamp. Disclose sponsored content. Never fabricate transactions or conversions.

## 10. AI administration
Manage summarization, categorization, tagging, event summaries, translation, recommendations, duplicate detection and search enrichment. Enable/disable features, provider and model, prompt versions, usage limits, cost monitoring, failed request review, output review, regeneration and quality feedback. Prompt versioning and audit trail. AI facts never overwrite verified event data without review.

## 11. Taxonomy and geography
Manage categories, subcategories, tags, cultural topics, art forms, festivals, artists, institutions, countries, states, regions, cities and languages. Parent-child relations. Shared across content, events, search and personalization. Prevent duplicates and protect referenced taxonomy.

## 12. Moderation and governance
Queues for reported content, public magazines, incorrect events, broken registration links, copyright complaints, spam, inappropriate content, suspicious activity and partner complaints. Assign, approve, reject, request correction, hide, archive, escalate and record resolution with a full audit trail.

## 13. Analytics and reports
Audience, editorial, events and monetization analytics with date, geography and category filters and CSV exports. Privacy-conscious aggregate data.

## 14. System and integration administration
Manage Google and Facebook authentication, email, storage, AI, event APIs, content feeds, analytics, affiliate networks and payment integrations. Show status, last connection, last error, rate limits, usage and health. Secure secret management; never expose secrets.

## 15. Role-based access control
Eleven roles: Super Admin, Platform Admin, Editorial Admin, Editor, Events Admin, Content Operations Admin, Marketing Admin, Partnerships Admin, Finance Admin, Moderator, Analyst. Module and action permissions, read/write, publish/approve, delete and export. Least-privilege defaults. Enforce server-side. MFA for privileged administrators where appropriate.

## 16. Audit and security
Immutable or tamper-evident audit records for admin login, failed login, content and publication, event, user, partner, commission, role and configuration changes. Search and filters. Protect private user information. Secure sessions, CSRF, rate limiting, validation and reauthentication where needed.

## 17. UI/UX
Professional SaaS administration design with persistent navigation, top bar, breadcrumbs, search, notifications, profile menu, responsive content, sortable/filterable tables, pagination, status indicators, charts, validated forms, confirmation dialogs, loading and empty and error states. Separate layouts where useful. Keep the Expressions of India identity.

## 18. Database and API requirements
Inspect the existing database. Reuse models and create migrations for new entities: AdminUser, AdminRole, AdminPermission, AdminRolePermission, AdminUserRole, AdminAuditLog, EditorialWorkflow, ContentSource, ContentIngestionJob, EventSource, EventIngestionJob, Partner, AffiliateLink, AffiliateConversion, CommissionRecord, NewsletterCampaign, NewsletterDelivery, ModerationCase, IntegrationConfiguration. Add indexes, unique constraints, foreign keys and timestamps. Secure APIs for administrative functions. Enforce authorization on every operation. No sensitive data in responses.

## 19. Operational requirements
Background jobs, scheduled publishing, hourly event sync, scheduled campaigns, retries, monitoring, logging, notifications and error reporting. Idempotent jobs. Transactions for high-impact operations.

## 20. Implementation strategy
Inspect first, then implement in phases: foundation, editorial, events, users, marketing, monetization, AI and analytics, security and production readiness.

## 21. Acceptance criteria
Only authorized admins reach `/admin`; backend RBAC; working modules; content create/review/publish; source management; event import/review/maintenance; hourly sync; secure user administration; campaigns; partner and commission tracking; AI monitoring; real analytics; audited sensitive actions; desktop and tablet support; automated tests for important workflows; no placeholder presented as complete.

## Final instruction
Build a cohesive enterprise-grade administration experience with full operational visibility and control. Do not compromise the public website or existing user experience.
