<div align="center">

<img src="./assets/screenshots/hero-banner.png" alt="Debit & Credit — Offline-First Personal & Business Ledger" width="100%" />

<br />

# Debit & Credit

**Know what they owe. Know what you owe.**

A calm, offline-first personal & business ledger engineered with **Obsidian Monochrome** precision — track receivables, payables, partial settlements, receipt proof, multi-currency balances, PDF statements, and WhatsApp/SMS reminders entirely on your device.

<p>
  <img src="https://img.shields.io/badge/Expo-SDK_58-0D0D0E?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React_Native-0.88.2-18181B?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.88.2" />
  <img src="https://img.shields.io/badge/React-19.3-18181B?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19.3" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-18181B?style=for-the-badge&logo=typescript&logoColor=3178C6" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/SQLite-Local--First-14532D?style=for-the-badge&logo=sqlite&logoColor=22C55E" alt="SQLite Local-First" />
  <img src="https://img.shields.io/badge/License-MIT-27272A?style=for-the-badge" alt="MIT License" />
</p>

[Features](#-core-features) · [Screen Tour](#-screen-by-screen-showcase) · [UI Components](#-ui-component-architecture) · [Design System](#-obsidian-monochrome-design-system) · [Architecture](#-architecture--data-model) · [Getting Started](#-getting-started)

</div>

---

## Philosophy

Most finance trackers bury simple human obligations under ads, cloud sign-ups, spreadsheets, and visual noise. **Debit & Credit** takes the opposite stance:

- **Zero cloud, zero accounts, zero tracking** — every contact, ledger entry, receipt, and backup lives exclusively on your device.
- **Calm, high-contrast clarity** — an Obsidian Monochrome interface where color is strictly semantic: green means money coming in, red means money going out or overdue, and amber signals upcoming attention.
- **Atomic accuracy** — balances are derived directly from immutable-friendly SQLite ledger transactions (`RECEIVABLE`, `PAYMENT_RECEIVED`, `PAYABLE`, `PAYMENT_MADE`), never fragile manually overwritten totals.

---

## Core Features

| Capability | Description |
| :--- | :--- |
| **100% Offline SQLite Ledger** | Local SQLite database running in WAL mode with foreign key enforcement, indexed queries, and automatic schema migrations. |
| **Multi-Currency Support** | Built-in support for `AED`, `USD`, `PKR`, `SAR`, `EUR`, and `GBP` with per-currency decimal formatting and separated balances. |
| **Partial & Full Settlements** | Record payments received or made with quick-fill actions (`Full`, `Half`, `Quarter`) that update remaining balances instantly. |
| **Receipt & Proof Attachments** | Attach local JPG/PNG/WEBP photos or PDFs to any transaction — preview images full-screen or open PDFs via the system sheet. |
| **PDF Statements & Reports** | Export branded overall cashflow reports and individual person account statements as shareable PDFs via `expo-print` & `expo-sharing`. |
| **WhatsApp & SMS Reminders** | Generate polite, pre-filled payment reminders containing exact outstanding balances and send via WhatsApp or SMS in one tap. |
| **Encrypted Local Backup** | Export the entire ledger to JSON and restore atomically inside a SQLite transaction with schema validation and confirmation dialogs. |
| **Biometric & PIN Security** | Protect financial records with a 6-digit PIN stored in hardware-backed `expo-secure-store`, Face ID / Fingerprint unlock, and configurable auto-lock timeouts. |

---

## Screen-by-Screen Showcase

Every screen in **Debit & Credit** has a single, unmistakable purpose and delivers a focused message to the user.

### 1. Core Workspace (Bottom Tab Navigation)

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/01_home.png" alt="Home Dashboard" width="100%" />
      <br />
      <strong>Home Dashboard</strong><br />
      <sub><em>"Here is your exact net position right now."</em></sub><br /><br />
      Surfaces the combined net cashflow card (receivable vs. payable), one-tap quick actions (<code>Transaction</code>, <code>Add Person</code>, <code>Settings</code>), and prioritized active ledgers with due-soon and overdue indicators.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/02_people.png" alt="People & Ledgers" width="100%" />
      <br />
      <strong>People &amp; Ledgers</strong><br />
      <sub><em>"Every financial relationship, neatly organized."</em></sub><br /><br />
      Provides instant search, semantic filters (<code>All</code>, <code>Owe Me</code>, <code>I Owe</code>, <code>Overdue</code>, <code>Settled</code>), sorting by name/balance/due date, and live contact counts with direct access to each ledger.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/03_activity.png" alt="Activity Feed" width="100%" />
      <br />
      <strong>Activity Feed</strong><br />
      <sub><em>"Every dirham, dollar, and settlement is accounted for."</em></sub><br /><br />
      A chronological audit trail grouping every receivable, payable, and payment across all contacts by date so you can verify recent cash movement without opening individual ledgers.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/04_reports.png" alt="Reports & Analytics" width="100%" />
      <br />
      <strong>Reports &amp; Analytics</strong><br />
      <sub><em>"See your cashflow trend, not just a list of numbers."</em></sub><br /><br />
      Interactive period filters (<code>This Month</code>, <code>Last Month</code>, <code>This Year</code>, <code>All Time</code>), summary breakdowns, custom 12-month SVG bar charts, and one-tap PDF report export.
    </td>
  </tr>
</table>

### 2. Ledger & Settlement Flows

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/05_person_details.png" alt="Person Ledger" width="100%" />
      <br />
      <strong>Person Details (Individual Ledger)</strong><br />
      <sub><em>"The complete truth of your account with this person."</em></sub><br /><br />
      Displays original total, amount paid, remaining balance, quick settlement trigger, <code>+ Add Transaction</code>, <code>Send Reminder</code>, <code>Export Statement</code> (PDF), archive action, and full transaction history with proof previews.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/06_add_transaction.png" alt="Add Transaction" width="100%" />
      <br />
      <strong>Add Transaction</strong><br />
      <sub><em>"Log new credit or debt in under ten seconds."</em></sub><br /><br />
      Clear direction toggle (<code>You Will Receive</code> / <code>You Will Pay</code>), currency-aware numeric input, description, native transaction &amp; optional due date pickers, and optional local receipt proof attachment.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/07_record_payment.png" alt="Record Payment" width="100%" />
      <br />
      <strong>Record Payment</strong><br />
      <sub><em>"Settle partially or in full without doing mental math."</em></sub><br /><br />
      Shows the exact current remaining balance with one-tap quick-fill chips (<code>Full amount</code>, <code>Half</code>, <code>Quarter</code>), payment date, optional note, and receipt proof — automatically classifying the entry as received or made.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/08_edit_transaction.png" alt="Edit Transaction" width="100%" />
      <br />
      <strong>Edit Transaction</strong><br />
      <sub><em>"Fix mistakes cleanly while preserving ledger integrity."</em></sub><br /><br />
      Allows editing amounts, descriptions, transaction dates, and due dates (while locking the owning contact to prevent orphan entries), plus soft-deletion via the destructive header action.
    </td>
  </tr>
</table>

### 3. Contact Management & Follow-Ups

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/09_add_contact.png" alt="Add Contact" width="100%" />
      <br />
      <strong>Add Person</strong><br />
      <sub><em>"Start a dedicated ledger for anyone in seconds."</em></sub><br /><br />
      Features a live initials avatar preview, keyboard-chained inputs, phone number capture for WhatsApp/SMS reminders, category chips (<code>Personal</code>, <code>Business</code>, <code>Family</code>, <code>Other</code>), and optional notes.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/10_edit_contact.png" alt="Edit Contact" width="100%" />
      <br />
      <strong>Edit Person</strong><br />
      <sub><em>"Keep names, numbers, and categories effortlessly current."</em></sub><br /><br />
      Pre-populates existing contact metadata with instant validation so phone updates immediately flow into reminder composers and PDF statement headers.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/11_archived_contacts.png" alt="Archived Contacts" width="100%" />
      <br />
      <strong>Archived Contacts</strong><br />
      <sub><em>"Declutter active ledgers without ever deleting history."</em></sub><br /><br />
      Safely stores settled or inactive relationships off your main dashboard while keeping every historical transaction accessible and offering one-tap restoration.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/12_send_reminder.png" alt="Send Reminder" width="100%" />
      <br />
      <strong>Send Reminder</strong><br />
      <sub><em>"Follow up professionally — never awkwardly."</em></sub><br /><br />
      Pre-composes a polite, editable message with the contact's name, exact balance, and your profile signature. Supports direct hand-off to <code>WhatsApp</code> or <code>SMS</code> with graceful fallbacks when a channel is unavailable.
    </td>
  </tr>
</table>

### 4. Control, Security & Onboarding

<table align="center">
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/13_settings.png" alt="Settings & Backup" width="100%" />
      <br />
      <strong>Settings &amp; Backup</strong><br />
      <sub><em>"Full control over your profile, currency, and local data."</em></sub><br /><br />
      Manage your profile name, appearance preferences, monochrome accent swatches, default currency selection, local database diagnostics, JSON backup export/restore, archived contacts, and app security.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/14_pin_setup.png" alt="App Security" width="100%" />
      <br />
      <strong>App Security (PIN &amp; Biometrics)</strong><br />
      <sub><em>"Your financial records stay private on your device."</em></sub><br /><br />
      Guided 6-digit PIN setup and confirmation flow with shake feedback, hardware-backed <code>SecureStore</code> persistence, biometric unlock toggle (Face ID / Fingerprint), and auto-lock timeout options.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/15_lock_screen.png" alt="Lock Screen" width="100%" />
      <br />
      <strong>Lock Screen</strong><br />
      <sub><em>"Instant privacy the moment you switch away."</em></sub><br /><br />
      Overlays the entire navigator when auto-lock triggers or on cold start. Delivers tactile haptic feedback, shake animation on incorrect entry, and seamless biometric-to-PIN fallback.
    </td>
    <td width="50%" align="center" valign="top">
      <img src="./assets/screenshots/16_onboarding.png" alt="Onboarding" width="100%" />
      <br />
      <strong>Onboarding</strong><br />
      <sub><em>"Clear expectations from the very first tap."</em></sub><br /><br />
      A focused multi-step welcome flow introducing the core promise, capturing your display name, and setting your default currency so your very first ledger starts ready to use.
    </td>
  </tr>
</table>

---

## UI Component Architecture

All reusable interface primitives live in [`src/components/ui/`](./src/components/ui) and follow strict design-token discipline — no arbitrary hardcoded colors or inconsistent spacing.

| Component File | Key Exports | UX Role & Design Message |
| :--- | :--- | :--- |
| [`AmountDisplay.tsx`](./src/components/ui/AmountDisplay.tsx) | `AmountDisplay`, `InlineAmount` | Enforces currency-accurate decimal formatting and instant semantic sign coloring (`+` green receivable, `-` red payable, neutral white balanced) so financial polarity is readable in a blink. |
| [`Animated.tsx`](./src/components/ui/Animated.tsx) | `FadeSlideIn`, `FadeInView`, `PressScale` | Provides calm, hardware-accelerated Reanimated entrance transitions and tactile press-scale feedback — motion confirms interaction without ever feeling decorative. |
| [`AttachmentPicker.tsx`](./src/components/ui/AttachmentPicker.tsx) | `AttachmentPicker` | Lets users attach local receipt photos (camera/gallery) or PDFs while clearly communicating that proof files remain on-device and are always optional. |
| [`AttachmentViewer.tsx`](./src/components/ui/AttachmentViewer.tsx) | `AttachmentViewer` | Renders crisp image thumbnails (with zoomable full-screen modal) and PDF rows, plus resilient `"Attachment unavailable"` fallbacks if a local file is moved or removed. |
| [`BarChart.tsx`](./src/components/ui/BarChart.tsx) | `MonthlyBarChart` | Lightweight custom `react-native-svg` chart comparing monthly receivable vs. payable trends with balanced axis scaling and zero heavy charting-library bloat. |
| [`Buttons.tsx`](./src/components/ui/Buttons.tsx) | `ObsidianButton`, `SecondaryButton`, `DangerButton`, `ChipButton` | Establishes clear visual hierarchy: crisp white fill for primary commitments, subtle elevated surfaces for secondary actions, red tint for destructive flows, and compact pills for filters/categories. |
| [`ContactRow.tsx`](./src/components/ui/ContactRow.tsx) | `Avatar`, `StatusBadge`, `ContactRow`, `SectionHeader`, `SegmentedControl`, `Divider` | The backbone of every directory screen — pairs initials avatars, category/due-date metadata, right-aligned semantic balances, and overdue badges with tactile press feedback. |
| [`DatePicker.tsx`](./src/components/ui/DatePicker.tsx) | `DatePicker`, `OptionalDatePicker` | Abstracts Android inline dialogs and iOS modal spinner sheets behind one consistent dark-themed input contract, including optional clearable due dates. |
| [`Feedback.tsx`](./src/components/ui/Feedback.tsx) | `LoadingState`, `EmptyState`, `ErrorState`, `ConfirmationModal` | Guarantees calm, predictable handling for every async state and destructive action — no silent failures or ambiguous empty screens. |
| [`Icon.tsx`](./src/components/ui/Icon.tsx) | `Icon`, `IconName` | Single source of truth wrapping the Feather icon set for uniform stroke weight, predictable sizing, and theme-token tinting (avoiding inconsistent platform emojis). |
| [`Inputs.tsx`](./src/components/ui/Inputs.tsx) | `ObsidianInput`, `AmountInput`, `SearchInput` | Accessible dark-surface text fields with focus borders, inline error states, currency badge prefixes, and clearable search bars built for fast mobile entry. |
| [`ObsidianCard.tsx`](./src/components/ui/ObsidianCard.tsx) | `ObsidianCard` | Hairline-bordered surface container providing subtle elevation depth (`surface` vs. `surfaceElevated`) without harsh drop shadows. |
| [`SkeletonLoader.tsx`](./src/components/ui/SkeletonLoader.tsx) | `SkeletonBlock`, `SkeletonCircle`, `ContactRowSkeleton`, `BalanceCardSkeleton`, `TransactionRowSkeleton`, `HomeScreenSkeleton`, `PersonDetailsSkeleton` | Reanimated 60fps shimmer placeholders that mirror exact target geometry to eliminate layout shift while SQLite queries resolve. |
| [`TransactionRow.tsx`](./src/components/ui/TransactionRow.tsx) | `TransactionRow` | Compact ledger line item uniting date stamp, human-readable transaction type label, description, and right-aligned signed amount for rapid scanning. |

---

## Obsidian Monochrome Design System

Defined in [`src/theme/colors.ts`](./src/theme/colors.ts), every screen shares a disciplined dark palette optimized for OLED contrast and long-session legibility:

| Token | Hex | Purpose |
| :--- | :--- | :--- |
| `background` | `#0D0D0E` | Primary app canvas (true near-black obsidian) |
| `surface` | `#18181B` | Standard cards, tab bar, bottom sheets |
| `surfaceElevated` | `#202023` | Inputs, avatars, interactive rows, nested cards |
| `surfaceHigh` | `#28282C` | Active segments and shimmer highlights |
| `border` / `borderStrong` | `#27272A` / `#3F3F46` | Crisp hairline structure & focused input states |
| `textPrimary` / `textSecondary` | `#FAFAFA` / `#A1A1AA` | High-legibility headings & supporting metadata |
| `positive` / `positiveSubtle` | `#22C55E` / `#14532D` | Money coming in (receivables & repayments received) |
| `negative` / `negativeSubtle` | `#EF4444` / `#450A0A` | Money going out (payables) & overdue alerts |
| `warning` / `warningSubtle` | `#F59E0B` / `#451A03` | Upcoming due dates & caution indicators |

---

## Architecture & Data Model

```mermaid
flowchart TD
    UI["16 Screens (src/screens)"] --> COMP["14 UI Primitives (src/components/ui)"]
    UI --> HOOKS["Data Hooks (useContacts, useTransactions, useSettings, useAutoRefresh)"]
    UI --> STORE["Zustand App Store (settings, currencies, readiness)"]
    HOOKS --> QUERIES["Typed SQLite Queries (src/db/queries/*)"]
    QUERIES --> DB[("SQLite DB · WAL Mode + Foreign Keys")]
    UI --> UTILS["Utilities (PDF, Backup JSON, Security/SecureStore, Haptics, Dates, Currency)"]
```

### SQLite Schema (`SCHEMA_VERSION = 2`)

- **`currencies`** — Supported currency definitions (`code`, `symbol`, `decimal_places`, `is_default`).
- **`contacts`** — People & business ledgers (`name`, `phone`, `email`, `category`, `notes`, `archived`).
- **`transactions`** — Financial ledger entries constrained to `RECEIVABLE`, `PAYMENT_RECEIVED`, `PAYABLE`, and `PAYMENT_MADE`, supporting soft deletes (`is_deleted`), due dates, and optional local attachment metadata (`attachment_uri`, `attachment_name`, `attachment_type`, `attachment_size`).
- **`settings`** — Profile display name, default currency reference, theme/accent preferences, and onboarding completion flag.
- **`schema_version`** — Idempotent migration tracker ensuring upgrades preserve existing user records.

---

## Tech Stack

| Layer | Technology & Version |
| :--- | :--- |
| **Framework** | Expo SDK `58` (`expo@^58.0.0`) · React Native `0.88.2` · React `19.3.0` |
| **Language** | TypeScript `6.0` (strict mode + path alias `@/*`) |
| **Navigation** | React Navigation `7` (`@react-navigation/native`, `bottom-tabs`, `native-stack`) |
| **State Management** | Zustand `5` + focused custom data hooks |
| **Persistence** | `expo-sqlite` (`~58.0.20`) · `expo-file-system` (`~58.0.18`) |
| **Security** | `expo-secure-store` (`~58.0.4`) · `expo-local-authentication` (`~58.0.3`) |
| **Media, Docs & Export** | `expo-image-picker` · `expo-document-picker` · `expo-print` · `expo-sharing` |
| **Motion & Graphics** | `react-native-reanimated` (`4.7.1`) · `react-native-worklets` (`0.13.3`) · `react-native-gesture-handler` (`~3.3.0`) · `react-native-svg` (`15.16.0`) |
| **Forms & Validation** | `react-hook-form` · `zod` · `date-fns` |

---

## Project Structure

```text
debit-credit/
├── App.tsx                     # Root boot sequence, DB init, auto-lock guard & navigator
├── app.json                    # Expo SDK 58 config & native plugins
├── assets/
│   ├── icon.png                # App icon (D&C Obsidian mark)
│   ├── splash-icon.png         # Splash artwork (expo-splash-screen)
│   └── screenshots/            # Hero banner + 16 edited showcase screenshots
└── src/
    ├── components/ui/          # 14 design-system UI primitives
    ├── db/                     # SQLite init, migrations, schema, types & query modules
    ├── hooks/                  # Reactive data hooks & foreground auto-refresh
    ├── navigation/             # Root stack + 5-slot bottom tab navigator with center FAB
    ├── screens/                # 16 feature screens
    ├── store/                  # Zustand global app store
    ├── theme/                  # Colors, typography, spacing & radius tokens
    └── utils/                  # Backup/restore, calculations, currency, dates, haptics, PDF, security
```

---

## Getting Started

### Prerequisites

- **Node.js `22.13+`**, `24.3+`, or `26+` (required by Expo SDK 58; odd-numbered Node releases are unsupported)
- **Expo Go** (matching SDK 58) on your phone or Android emulator — or **EAS CLI** for native builds

### Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Verify environment & config
npx expo-doctor@latest

# 3. Start the dev server
npx expo start --clear
```

Press **`a`** for Android emulator, **`i`** for iOS Simulator, or scan the QR code with Expo Go.

### Native Builds (APK / AAB / Store)

```bash
# Preview APK via EAS (installable on any Android device)
eas build --platform android --profile preview

# Production AAB via EAS (Google Play Store)
eas build --platform android --profile production

# Local Android debug APK (no EAS account needed)
npx expo prebuild --platform android --clean
cd android && ./gradlew assembleDebug
```

> **Note:** PIN lock, Face ID / Fingerprint authentication, and background auto-lock require a native development or production build (`eas build` or `expo run:android` / `expo run:ios`).

---

## Privacy & License

- All financial records, contact details, and receipt attachments stay **100% local** on the user's device.
- Nothing is transmitted to external servers, analytics platforms, or cloud databases.
- Released under the **[MIT License](./LICENSE)**.

<div align="center">
  <br />
  <sub>Built with focus by <a href="https://github.com/ZohaibAhmad01">Zohaib Ahmad</a></sub>
</div>
