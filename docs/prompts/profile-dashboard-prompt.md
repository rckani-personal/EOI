# MASTER IMPLEMENTATION PROMPT
## Expressions of India — User Profile, Account Menu & Personalization Dashboard

### 1. Objective

Implement a comprehensive, modern user profile and account management experience for the **Expressions of India** website.

The profile entry point must be positioned in the **top-right corner of the main website header**, following familiar UX patterns used by Google, Flipboard, Medium, and other premium content platforms.

This must be a fully functional feature integrated with the existing authentication, personalization, editorial content, global events, newsletters, and monetization architecture.

Do not implement this as a standalone or disconnected profile page. It must be integrated into the overall Expressions of India experience.

**Brand positioning:**

Expressions of India — Discover Culture. Experience Heritage. Connect Globally.

The profile experience should reflect a premium, trustworthy, culturally rich, international content discovery platform.

---

### 2. Header Profile Entry Point

Add a profile icon/avatar to the top-right section of the primary website navigation header.

#### For authenticated users

Display:
- User profile photograph, if available.
- Initials-based avatar if no photograph exists.
- A small dropdown indicator.
- Optional notification indicator when unread notifications exist.

On clicking the avatar, open a polished dropdown menu.

Example:

**Profile dropdown**

- Profile photo and display name
- Email address
- Membership/account status

Menu items:

1. My Profile
2. My Expressions
3. My Interests
4. My Saved Stories
5. My Magazines
6. My Events
7. My Newsletter
8. Notifications
9. Account Settings
10. Help & Support
11. Sign Out

Use clear icons, appropriate separators, and logical grouping.

Do not overcrowd the dropdown. On desktop, use a compact dropdown with access to a full account dashboard for detailed settings.

#### For unauthenticated users

Display:

- Sign In
- Create Account

Also provide guest browsing without forcing registration.

When a guest clicks an action requiring authentication, display a friendly sign-in prompt and preserve the intended destination so the user can continue after signing in.

---

### 3. Responsive Behaviour

Implement the profile menu consistently across desktop, tablet, and mobile.

**Desktop**
- Avatar at the far right of the header.
- Dropdown opens beneath the avatar.
- Dropdown should have a professional card-like appearance.
- Close when clicking outside or pressing Escape.

**Tablet**
- Maintain a compact avatar and dropdown.
- Avoid overlap with navigation items.

**Mobile**
- Display the avatar in the mobile navigation/header.
- Use a slide-out panel or bottom sheet for account navigation.
- Ensure all account options are accessible without horizontal scrolling.

The profile menu must work with keyboard navigation and screen readers.

---

### 4. My Account Dashboard

Create a dedicated account dashboard at:

`/account`

Use a clean dashboard layout with a left navigation panel and a main content area.

On mobile, convert the left navigation into a compact menu.

Dashboard sections:

#### A. Overview

Display:
- Welcome message with the user's name.
- Profile completion percentage.
- Recently read stories.
- Recently saved stories.
- Followed cultural categories.
- Upcoming saved events.
- Active newsletter subscriptions.
- Recommended content based on interests.

Show useful empty states for new users.

#### B. My Profile

Route: `/account/profile`

Allow users to manage:

**Personal information**
- First name
- Last name
- Display name
- Profile photograph
- Short biography
- Date of birth (optional)
- Gender (optional)
- Email address
- Phone number (optional)

**Location**
- Country
- State/province
- City
- Preferred time zone

**Cultural identity and interests**
- Preferred languages
- Regional cultural interests
- Indian states and regions of interest
- Art forms
- Classical and folk traditions
- Literature
- History and heritage
- Festivals and celebrations
- Performing arts
- Museums and exhibitions
- Global cultural experiences

Allow users to select multiple interests.

Do not assume a user's cultural identity, religion, ethnicity, or language based on their name or location. All such preferences must be explicitly provided by the user and optional.

Provide Save and Cancel actions with appropriate validation and confirmation.

#### C. My Expressions

Route: `/account/my-expressions`

This is the user's personalized cultural discovery space.

Include:
- Personalized stories
- Recommended cultural topics
- Followed categories
- Followed regions
- Followed artists and institutions
- Recently viewed content
- Reading history
- Continue reading

Allow users to follow and unfollow topics.

#### D. My Saved Stories

Route: `/account/saved-stories`

Features:
- Save articles and editorial stories.
- Organize saved stories into collections.
- Create custom collections.
- Remove saved stories.
- Search saved content.
- Filter by category, region, date, and content type.

Example collections:
- Indian Classical Music
- Indian Heritage
- Karnataka Culture
- Temple Architecture
- Indian Festivals
- Global Art and Exhibitions

Users should be able to save an article directly from its content card or article detail page.

#### E. My Magazines

Route: `/account/magazines`

Allow users to:
- Create personal magazines.
- Add stories to magazines.
- Rename magazines.
- Add descriptions and cover images.
- Reorder stories.
- Make magazines private or publicly shareable.
- Share magazine links.

This feature should provide a Flipboard-inspired experience while retaining the Expressions of India brand identity.

#### F. My Events

Route: `/account/events`

Integrate with the Global Cultural Events module.

Provide the following subsections:

- Saved Events
- Interested Events
- Registered Events (only where registration status can be verified or explicitly entered by the user)
- Past Events
- Followed Organizers
- Followed Venues
- Preferred Event Locations

Allow users to:
- Save events.
- Mark themselves interested.
- Follow artists and organizers.
- Follow venues and institutions.
- Set preferred cities and countries.
- Receive event reminders when notification consent is enabled.
- Discover relevant upcoming events.

Support multiple preferred locations.

For example, a user may live in Toronto but also want to discover events in Bengaluru, London, and New York.

Do not claim that a user has registered for an event unless registration is confirmed by a supported integration or recorded by the user.

#### G. My Newsletter

Route: `/account/newsletter`

Provide newsletter preference management.

Users should be able to:
- Subscribe or unsubscribe.
- Select newsletter categories.
- Choose preferred regions.
- Select language.
- Choose delivery frequency.
- Manage email preferences.
- View subscription status.

Possible newsletters:
- Expressions of India Weekly
- Indian Heritage & Traditions
- Arts and Culture Digest
- Festivals and Celebrations
- Global Indian Events
- Global Cultural Experiences
- Personalized Weekly Digest

Include explicit consent, unsubscribe controls, and appropriate subscription audit records.

#### H. Notifications

Route: `/account/notifications`

Allow users to configure:

- New stories from followed topics.
- New events in preferred cities.
- Event reminders.
- Newsletter notifications.
- Followed artist and institution updates.
- Product announcements.

Support email and in-app notifications initially.

Keep notification preferences configurable independently.

Do not enable marketing notifications without appropriate consent.

#### I. Account Settings

Route: `/account/settings`

Include:

**Login and security**
- Connected Google account.
- Connected Facebook account.
- Email/password management where applicable.
- Change password.
- Sign out from other sessions, if supported.
- Account creation date.

**Privacy**
- Profile visibility.
- Public/private magazines.
- Reading history controls.
- Personalization controls.
- Consent preferences.
- Data export.
- Account deletion.

**Social accounts**
- Connect/disconnect Google.
- Connect/disconnect Facebook.
- Clearly explain the permissions required.

**Language and display**
- Preferred language.
- Date and time format.
- Theme: Light, Dark, System.
- Content display preferences.

Require reauthentication for sensitive security changes and account deletion where appropriate.

---

### 5. Authentication Integration

Integrate with the existing authentication system.

Support:
- Google login.
- Facebook login.
- Email/password login.
- Guest browsing.

Requirements:
- One user identity across all supported login providers.
- Secure account linking.
- Duplicate-account prevention.
- Secure password hashing.
- Session management.
- Email verification where appropriate.
- Password reset.
- CSRF and OAuth state protection.
- Rate limiting on authentication endpoints.

Do not automatically merge accounts solely because they share an email address unless the identity provider's verified-email status and a secure account-linking process permit it.

Preserve user preferences and saved content across supported login methods.

---

### 6. Data Model and Backend

Design or extend the database schema to support the profile module.

Suggested entities:

- User
- UserProfile
- UserLocation
- UserInterest
- UserPreference
- UserFollow
- UserSavedStory
- UserCollection
- UserCollectionItem
- UserMagazine
- UserMagazineItem
- UserSavedEvent
- UserInterestedEvent
- UserFollowedOrganizer
- UserFollowedVenue
- UserNewsletterSubscription
- UserNotificationPreference
- UserNotification
- UserConsent
- UserSession
- ConnectedAccount
- UserReadingHistory

Use appropriate relationships, foreign keys, indexes, timestamps, and unique constraints.

Maintain a normalized schema where practical. Avoid duplicating user information across modules.

Ensure that each user can access only their own private data and content.

Public magazines or shared content should be accessible only according to the visibility settings.

Implement database migrations and update the existing schema documentation.

---

### 7. API Requirements

Create secure APIs for the profile and account dashboard.

Suggested endpoints:

**Profile**
- GET `/api/account/profile`
- PUT `/api/account/profile`
- POST `/api/account/profile/avatar`

**Interests**
- GET `/api/account/interests`
- PUT `/api/account/interests`
- POST `/api/account/follow`
- DELETE `/api/account/follow`

**Saved stories**
- GET `/api/account/saved-stories`
- POST `/api/account/saved-stories`
- DELETE `/api/account/saved-stories/:id`

**Collections**
- GET `/api/account/collections`
- POST `/api/account/collections`
- PUT `/api/account/collections/:id`
- DELETE `/api/account/collections/:id`

**Magazines**
- GET `/api/account/magazines`
- POST `/api/account/magazines`
- PUT `/api/account/magazines/:id`
- DELETE `/api/account/magazines/:id`

**Events**
- GET `/api/account/events`
- POST `/api/account/events/saved`
- POST `/api/account/events/interested`
- DELETE `/api/account/events/:id`

**Newsletter**
- GET `/api/account/newsletter`
- PUT `/api/account/newsletter`

**Notifications**
- GET `/api/account/notifications`
- PUT `/api/account/notifications/preferences`
- POST `/api/account/notifications/:id/read`

**Settings**
- GET `/api/account/settings`
- PUT `/api/account/settings`
- POST `/api/account/data-export`
- DELETE `/api/account`

Use the existing API conventions if endpoints already exist. Do not create duplicate APIs unnecessarily.

Validate all input on the server. Apply authorization checks to every private endpoint.

---

### 8. UI/UX Design Requirements

The design should be premium, clean, editorial, and consistent with the Expressions of India brand.

Design direction:
- Modern editorial layout.
- Warm neutral backgrounds.
- Elegant typography.
- Restrained use of brand colours.
- Subtle borders and shadows.
- Consistent iconography.
- Excellent spacing.
- Responsive cards.
- Clear visual hierarchy.

Use the existing design system and component library rather than introducing a second design language.

The avatar dropdown should be compact and polished.

The account dashboard should feel like a personal cultural library, not a generic enterprise administration dashboard.

Use meaningful empty states, loading skeletons, inline validation, toast notifications, and confirmation dialogs.

Ensure accessibility:
- WCAG 2.2 AA as the target.
- Keyboard accessibility.
- Screen-reader labels.
- Sufficient colour contrast.
- Visible focus indicators.

---

### 9. Personalization and Recommendation Integration

The profile must integrate with the Expressions of India content recommendation engine.

Use:
- Explicitly selected cultural interests.
- Followed topics.
- Followed regions.
- Saved stories.
- Reading history, where permitted.
- Preferred event locations.
- Newsletter preferences.

Use these signals to personalize:
- Homepage recommendations.
- Discover page.
- Story recommendations.
- Event discovery.
- Newsletter content.

Provide a clear personalization setting that allows users to disable or reset personalization.

Do not infer sensitive personal characteristics from browsing behaviour.

---

### 10. Privacy, Security and Compliance

Implement privacy-by-design.

Consider applicable requirements under:
- India's Digital Personal Data Protection Act and applicable rules.
- GDPR, where applicable.
- CCPA/CPRA, where applicable.
- Google and Meta OAuth platform policies.

Requirements:
- Explicit consent where required.
- Purpose limitation.
- Data minimization.
- Secure data storage.
- Access controls.
- Audit logging for sensitive operations.
- Data export.
- Account deletion.
- Consent withdrawal.
- Retention and deletion policies.

Avoid storing unnecessary personal information.

Never expose private profile information through public APIs or client-side data payloads.

---

### 11. Admin and Operational Requirements

Provide admin capabilities for:
- User account lookup.
- Account status management.
- Newsletter subscription overview.
- Moderation of public magazines.
- Reporting inappropriate public content.
- Reviewing consent and deletion requests.

Restrict administrative access using role-based access control.

Do not expose private reading histories or personal information to administrators unless strictly necessary and appropriately authorized.

---

### 12. Testing Requirements

Implement tests covering:

- Avatar dropdown rendering.
- Authenticated and guest states.
- Google and Facebook authentication integration.
- Profile creation and editing.
- Avatar upload validation.
- Interest selection.
- Follow/unfollow operations.
- Story bookmarking.
- Collection and magazine management.
- Event saving and reminders.
- Newsletter preferences.
- Notification preferences.
- Privacy settings.
- Data export and deletion.
- Authorization and cross-user data isolation.
- Responsive layout.
- Keyboard and screen-reader accessibility.

Test all APIs for unauthorized access and invalid input.

---

### 13. Implementation Instructions

Before coding:

1. Inspect the existing Expressions of India codebase.
2. Identify the current header and navigation implementation.
3. Inspect authentication and database architecture.
4. Identify existing user, event, newsletter, and personalization models.
5. Reuse existing functionality wherever possible.
6. Prepare an implementation plan.

Then implement in the following sequence:

**Phase 1:** Header avatar, account dropdown, guest state and navigation.

**Phase 2:** Account dashboard and profile management.

**Phase 3:** Interests, My Expressions and personalization.

**Phase 4:** Saved stories, collections and magazines.

**Phase 5:** My Events integration.

**Phase 6:** Newsletter and notification preferences.

**Phase 7:** Account security, privacy, export and deletion.

**Phase 8:** Admin functionality, tests and production hardening.

Complete and validate each phase before moving to the next.

Do not implement non-functional placeholder buttons or dummy APIs.

If an integration is not configured, show an honest setup state rather than pretending it works.

Update:
- PROJECT_SPEC.md
- ARCHITECTURE.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- IMPLEMENTATION_PLAN.md
- DEVELOPMENT_STATUS.md
- README.md

### 14. Acceptance Criteria

The feature is complete only when:

1. A profile/avatar appears in the top-right corner of the main header.
2. Guests see Sign In and Create Account.
3. Authenticated users see their avatar and a functional account dropdown.
4. Every dropdown destination works.
5. Users can edit and save their profiles.
6. Users can manage cultural interests and preferred locations.
7. Users can save stories and organize magazines.
8. Users can save and manage global cultural events.
9. Users can control newsletter and notification preferences.
10. Privacy and security controls are functional.
11. Data is persisted in the database.
12. The experience works across desktop, tablet and mobile.
13. All private user data is protected by server-side authorization.
14. The experience integrates naturally with the existing Expressions of India editorial and global events platform.

**Final instruction:** Build this as a production-quality, fully integrated account experience. Prioritize usability, visual consistency, security, accessibility, and a seamless personalized cultural discovery journey. Do not compromise the existing website design or functionality while implementing this feature.
