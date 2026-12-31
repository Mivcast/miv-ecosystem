# General welcome and authentication contrast

- General experience exits the welcome dialog without contact validation, lead submission or marketing consent. The pending action resumes once, and the session preference prevents reopening the same welcome prompt.
- Personalization continues to validate contact information; marketing consent remains optional and explicit. Protected analysis access is unchanged.
- Authentication dialogs use a complete light surface palette independent of the page theme, including headings, labels, inputs, primary buttons, notices and statuses. Accent colors still follow the niche.
- Validation: 280 unit tests passed, including four regression cases for the welcome flow. Public build and syntax checks passed.
- Rollback: restore these changed files from production commit 6235b8577cc4ae7c750c803f48f847ef139ab799. No database migration.

- Light appearance also lightens native market/calendar panel surfaces while retaining the section photographs, preventing dark text on dark backgrounds.
- The index consultation callout reuses the need-help section layout and photographic background, keeping its existing destination.
- Owner access was granted through the existing manual Premium subscription mechanism, without expiry, after verifying the existing administrator role. Server diagnosis access and MARK permission were checked. No global plan limits, permissions or billing-provider subscriptions were changed.
