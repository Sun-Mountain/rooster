[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

# 🐓 Rooster Web App

Rooster Web App is built and maintained by the Electric Sheep Cooperative.

Rooster is currently under construction and not ready for use.

Rooster is a web application that allows students to sign up for classes, track their session progress, manage profiles, and interact with program administrators. Admin users can manage sessions, classes, students, payments, and more through a dedicated dashboard.

## 📖 Table of Contents
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#💡-about-rooster">About Rooster</a>
      <ul>
        <li>
          <a href="#🚧-built-with">Built With</a>
        </li>
        <li>
          <a href="🧩-features">Features</a>
        </li>
        <li>
          <a href="📝-important-notes">Important Notes</a>
        </li>
      </ul>
    </li>
    <li>
      <a href="#🌱-getting-started">Getting Started</a>
      <ul>
        <li>
          <a href="#📋-prerequisites">Prerequisites</a>
        </li>
        <li>
          <a href="#🛠️-installation">Installation</a>
        </li>
        <li>
          <a href="#🧪-e2e-tests-playwright">E2E tests (Playwright)</a>
        </li>
      </ul>
    </li>
    <li>
      <a href="#📢-acknowledgements">Acknowledgements</a>
    </li>
  </ol>
</details>

## 💡 About Rooster

The Rooster Web App provides a full platform for managing classes, student registration, and progress tracking. It supports both student-facing and admin-facing functionality. Students can register for accounts, select classes, pay for sessions, and track progress. Admins can manage all program data from a clean dashboard.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 🚧 Built With

* [![Next][Next.js]][Next-url]
* [![Prisma][Prisma.io]][Prisma-url]
* [![PostgreSQL][PostgreSQL.org]][Postgres-url]
* [![TypeScript][Typescript.ts]][Typescript-url]

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 🧩 Features

✅ - Complete
⏳ - In Progress
❌ - Not Yet

* Student-Facing
  * ✅ Create and manage user profile (including emergency contacts and pronouns)
  * ✅ Auth via email + password
  * ⏳ Email confirmation + password recovery
  * ✅ Browse available live classes
  * ⏳ Sign up and pay for classes
  * ❌ View schedule and enrollment status
* Admin-Facing
  * ⏳ Admin dashboard with filtering, sorting, pagination
  * Create and manage:
    * ✅ Sessions
    * ✅ Classes
    * ⏳ Student profiles
    * ⏳ User accounts
  * ✅ Mark sessions as live for enrollment
  * ❌ Copy sessions and classes for quick reuse
  * ❌ Manage payments and enrollment
  * ❌ Send alerts and notifications
  * ⏳ Connect preferred POS system (Stripe/Square/PayPal/Venmo)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 📝 Important Notes

<p align="right">(<a href="#readme-top">back to top</a>)</p>

#### Sessions vs. Terms

There is a discrepancy in the database and the website. What are called "sessions" on the frontend are referred to "terms" on the backend.

This is because Sessions is the default word for a group of classes that repeat over a period of time and we did not want to confuse end users. However, sessions is used by `better-auth`, which is what Rooster uses for user authorization.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## 🌱 Getting Started

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 📋 Prerequisites

* Node ≥ 22
* PostgreSQL ≥ 17
* NPM or Yarn or PNPM

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 🛠️ Installation

Clone and navigate to the project folder:
```
git clone git@github.com:Sun-Mountain/rooster.git
cd rooster
```

Use preferred package manager to install 
```
pnpm / yarn / npm install
npx prisma generate
```

Create a `.env` file in the root folder:
```
APP_ENV=development
DATABASE_URL=
TEST_DATABASE_URL=
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=
```

Run the app:
```
pnpm / yarn / npm dev
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Comprehensive staging seed

**Destructive: this command wipes ALL application data in the target database**,
including existing users and authentication sessions. Back up staging first and
stop application writes while seeding. It does not change the schema or migrations.
The existing development seed and reset commands are unchanged.

```sh
pnpm exec prisma generate
# Set these in your shell or an untracked .env file, not in committed config:
export APP_ENV=staging
export STAGING_DATABASE_URL='postgresql://seed_user@staging-host:5432/rooster_staging'
# Supply STAGING_SEED_PASSWORD securely (12-128 characters).

# Apply existing migrations to staging before seeding:
DATABASE_URL="$STAGING_DATABASE_URL" pnpm exec prisma migrate deploy
pnpm db:seed:staging --confirm-database rooster_staging
pnpm test:seed:staging
```

The seed requires `APP_ENV=staging`, an explicit `STAGING_DATABASE_URL`, and an
exact database-name confirmation. It never falls back to `DATABASE_URL`.
Production markers in the target host/database and URL query options that could
override the target are rejected. `NODE_ENV=production` is allowed because staging
can run production builds. These checks cannot determine whether an unmarked
database is truly staging: verify the target and use staging-only credentials.
SSL URL options are supported. No credentials or password hashes are printed.

All 20 current Prisma models receive synthetic records with stable
`staging-seed-` IDs. Dates are relative to the seed run (UTC). Deletion, insertion,
and verification of every model's row count occur in one serializable transaction;
failure rolls back the wipe. Repeating the command rebuilds the same scenarios,
refreshing dates and password hashes. Run it manually, not on every container start.

Coverage includes:

- 40 users for pagination/search, all roles, verified/unverified email, full,
  partial, absent, null, empty, international, Unicode, punctuation, and long-name
  profiles; standard/custom pronouns; teacher profiles with and without details.
- Complete/partial/default contact records and emergency contacts; Indoor,
  Outdoor, Online, and unused locations; classes without offerings.
- Current/future `LIVE`, `DRAFT`, `ENDED`, and empty terms; repeated classes across
  terms; free, fractional, high-price, single-capacity, and large-capacity offerings.
- Empty, partial, full, and one-seat-left rosters; multiple enrollments, historical
  enrollments, term signups, co-teachers, missing locations, and unscheduled offerings.
- Every weekday, multiple schedules, multi-day arrays, overlapping schedules,
  and midnight/late-night time boundaries.
- Reserved/unreserved equipment, past/future reservations, multiline/empty notes.
- Empty/populated carts and one-time/weekly open practices.
- Better Auth credential accounts, a disabled-provider OAuth placeholder, expired
  sessions, and inert pending/expired verification records. No usable session or
  verification tokens are seeded, and no emails or external API calls are made.
  Obtain active sessions by signing in; email/reset flows must be tested through
  the application.

Sign in as `user@staging.example.test`, `admin@staging.example.test`, or
`super@staging.example.test` with the supplied `STAGING_SEED_PASSWORD`. Other
credential users share that password; `unverified@staging.example.test` is
intentionally blocked by email verification, and `minimal@staging.example.test`
has no working credential account. Passwords use Better Auth's own hash function.
Keep staging access restricted: these are privileged synthetic test accounts.

Legacy `RosterItem.classTermRosterId` values point to `ClassTermDetails.id`, as
the app expects. Unenforced term signup, teacher, and equipment links use matching
fixture IDs (`teacherid` points to `ClassTeacherProfile.id`, and equipment
`location` uses `Location.id`). Those models are not fully wired into the UI.
Payments, waitlists, cancellations, and other states absent from the schema are
not invented by this seed.

Optional destructive integration testing is available against a **disposable**
PostgreSQL database whose name contains `test`:

```sh
# Migrate the disposable database first; never point this at staging or production.
DATABASE_URL="$STAGING_SEED_TEST_DATABASE_URL" pnpm exec prisma migrate deploy
pnpm test:seed:staging
```

Set `STAGING_SEED_TEST_DATABASE_URL` to enable that test; without it, database
integration tests are skipped, while fixture and safety tests still run.

### Excel and CSV data import

Import user profiles and scheduled classes from two Excel (`.xlsx` or `.xls`) or
UTF-8 CSV files. Start with [roster.xlsx](scripts/examples/roster.xlsx) and
[classes.xlsx](scripts/examples/classes.xlsx), or the equivalent
[roster.csv](scripts/examples/roster.csv) and [classes.csv](scripts/examples/classes.csv).
Copy these templates and replace their example data. Run `pnpm exec prisma generate`
after installing dependencies, and apply existing database migrations before importing.
Back up the target database before importing; this command updates existing data.

```sh
# Validate both files without connecting to a database.
pnpm db:import --roster ./users.xlsx --classes ./classes.xlsx --dry-run

# Load DATABASE_URL from the environment or the root .env, then import.
pnpm db:import --roster ./users.xlsx --classes ./classes.xlsx

# Supply the database URL and password explicitly.
pnpm db:import --roster ./users.csv --classes ./classes.csv \
  --database-url 'postgresql://import_user@localhost:5432/rooster' \
  --database-password 'your-database-password'

# Run importer tests.
pnpm test:import

# Regenerate the Excel examples from the CSV templates.
pnpm db:import:examples
```

You can mix Excel and CSV inputs. Only the **first worksheet** of each Excel
workbook is imported; put the headers in its first row and one record per row.
Excel date cells and time cells are converted to `YYYY-MM-DD` and `HH:mm`,
including workbooks using the 1904 date system. Dates cannot include a time,
and times cannot include a date or seconds. Numeric prices, weeks, and capacities
are read independently of display formatting (such as currency symbols).
Text dates/times in those formats are also accepted. Format phone numbers and
postal codes as **Text** before entering data so Excel preserves `+` and leading
zeros; digits already lost by Excel cannot be recovered. The samples use text
for those fields and times, and native Excel dates for the date columns.
Formulas and cell errors are rejected: replace them with literal values before
importing. SheetJS is pinned to its official distribution in the lockfile.

`--database-url` overrides `DATABASE_URL`. The database password is selected from
`--database-password`, then `DATABASE_PASSWORD`, then the credentials already
embedded in the URL. A separately supplied password is used literally (no URL
encoding needed), including special characters, and overrides any URL password,
including a `password` query parameter. Existing URL options such as `sslmode`
are preserved. Dry-run does not connect to or validate the database.

Command-line secrets may be visible in process listings and shell history.
Prefer setting `DATABASE_PASSWORD` through your environment or a local, untracked
`.env` file rather than putting a real password directly in the command.

**Roster columns**

- Required columns: `email`, `firstName`, `lastName`.
- Optional columns: `pronouns`, `otherPronouns`, `street1`, `street2`, `city`,
  `state`, `zip`, `country`, `secondaryEmail`, `phone`, `preferredContact`,
  `emergencyName`, `emergencyRelationship`, `emergencyPhone`.
- Users match by case-insensitive email; imported emails are lowercased. Names
  and supplied profile/contact fields are updated. New users have role `USER`
  and `emailVerified=false`; existing roles and verification are preserved.
- No passwords, authentication accounts, invitations, or enrollments are created.
  Imported profiles alone cannot sign in with a password; provision authentication
  through a separate supported account workflow.

**Classes columns**

- Required columns: `className`, `termName`, `startDate`, `endDate`, `weeks`,
  `price`, `capacity`, `daysOfTheWeek`, `startTime`, `endTime`.
- Optional columns: `description` (class description), `termDescription`,
  `status` (`DRAFT`, `LIVE`, or `ENDED`), `termSpecificDescription`.
- Dates must be valid `YYYY-MM-DD`, and times must be 24-hour `HH:mm`.
  Times are stored as local wall-clock strings, without timezone conversion.
  Overnight schedules are not supported. Separate full weekday names with `|`
  (for example, `Monday|Wednesday`). Weeks and capacity must be positive integers;
  prices must be non-negative with at most two decimal places.
- Classes match by exact name. Term names follow the app's convention:
  whitespace becomes `-` and names are lowercased (`Spring 2027` becomes
  `spring-2027`). Term names identify terms across imports, so use distinct names
  for different years. New terms default to `DRAFT`.
- One row defines one weekly schedule. Repeat a class/term pair on multiple rows
  for additional schedules; repeat identical class, term, and offering metadata
  on every relevant row.
- The importer creates/updates `Class`, `Term`, `ClassTermDetails` (price and
  capacity), and `ClassInstance` (weekly schedule), plus users and supplied contact
  records. Existing locations are preserved.
- **Schedules for each included class/term pair are authoritative**: unchanged
  schedules retain their IDs; schedules absent from the input are removed and new
  schedules are created. Other class/term pairs and users absent from the input
  are not deleted.

Both files are validated before writing. Quoted commas, escaped quotes, multiline
fields, CRLF, and a UTF-8 BOM are supported. Headers are case-sensitive, unknown
headers are rejected, and blank/omitted optional values preserve existing data
(they cannot clear a field). Duplicate roster emails, duplicate schedules,
conflicting metadata, or ambiguous database matches cause an error.
All database changes run in one serializable transaction; failures roll back the
entire import and exit nonzero. Concurrent database changes can abort the
transaction; rerun after resolving the conflict. Dry-run validates file content
only, not existing database records. Success reports processed counts, not just
newly created records.

### 🧪 E2E tests (Playwright)

End-to-end tests live in `tests/` and use [`playwright.config.ts`](./playwright.config.ts). The config sets **baseURL** to `http://localhost:3000`, so specs should use relative URLs (e.g. `page.goto('/sign-in')`).

**Prerequisites**

- Install browser binaries once (per machine or CI image):

  ```
  npx playwright install
  ```

- **Start the Next.js dev server** before running tests (`npm run dev`, `pnpm dev`, etc.). The `webServer` block in `playwright.config.ts` is currently commented out, so Playwright does not start the app for you.

**Commands**

- Run all tests across configured projects (Chromium, Firefox, WebKit, Mobile Chrome, Mobile Safari, Edge, Chrome):

  ```
  npm run test:playwright
  ```

- Open [Playwright’s UI mode](https://playwright.dev/docs/test-ui-mode) for debugging:

  ```
  npm run test:playwright:ui
  ```

After a normal run, an **HTML report** is generated; open it with `npx playwright show-report` or follow the path printed in the terminal.


<p align="right">(<a href="#readme-top">back to top</a>)</p>

### 📝 Important Notes

<p align="right">(<a href="#readme-top">back to top</a>)</p>

#### Sessions vs. Terms

There is a discrepancy in the database and the website. What are called "sessions" on the frontend are referred to "terms" on the backend.

This is because Sessions is the default word for a group of classes that repeat over a period of time and we did not want to confuse end users. However, sessions is used by `better-auth`, which is what Rooster uses for user authorization.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## 📢 Acknowledgements

* [Material UI](https://mui.com/material-ui/getting-started/)

<p align="right">(<a href="#readme-top">back to top</a>)</p>


<!-- MARKDOWN LINKS & IMAGES -->
<!-- https://www.markdownguide.org/basic-syntax/#reference-style-links -->
[contributors-shield]: https://img.shields.io/github/contributors/Sun-Mountain/Rooster.svg?style=for-the-badge
[contributors-url]: https://github.com/Sun-Mountain/Rooster/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/Sun-Mountain/Rooster.svg?style=for-the-badge
[forks-url]: https://github.com/Sun-Mountain/Rooster/network/members
[stars-shield]: https://img.shields.io/github/stars/Sun-Mountain/Rooster.svg?style=for-the-badge
[stars-url]: https://github.com/Sun-Mountain/Rooster/stargazers
[issues-shield]: https://img.shields.io/github/issues/Sun-Mountain/Rooster.svg?style=for-the-badge
[issues-url]: https://github.com/Sun-Mountain/Rooster/issues
[license-shield]: https://img.shields.io/github/license/Sun-Mountain/Rooster.svg?style=for-the-badge
[license-url]: https://github.com/Sun-Mountain/Rooster/blob/master/LICENSE.txtp
[Next.js]: https://img.shields.io/badge/next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white
[Next-url]: https://nextjs.org/
[Prisma.io]: https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white
[Prisma-url]: https://www.prisma.io
[PostgreSQL.org]: https://img.shields.io/badge/Postgres-%23316192.svg?logo=postgresql&style=for-the-badge&logoColor=white
[Postgres-url]: https://www.postgresql.org
[Typescript.ts]: https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&style=for-the-badge&logoColor=fff
[Typescript-url]: https://www.typescriptlang.orgb
