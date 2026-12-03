# App Store listing

[← Docs home](../README.md) · [Technical docs](README.md) · [App Store](app-store.md)

Copy-paste text for App Store Connect, field by field. Character counts are shown against Apple's limits. Replace `<site>` with the website's address and `<contact email>` with the support address (`VITE_CONTACT_EMAIL`).

Keep this page in step with the app: when a feature changes, update the description here as well as in the user guide.

## App Information (shared by iPhone and Mac)

| Field | Value |
|---|---|
| Name (30) | `Daily Checks` (12) |
| Subtitle (30) | `Routines, to-dos & streaks` (26) |
| Bundle ID | `app.dailychecks` |
| Primary category | **Productivity** |
| Secondary category | **Lifestyle** |
| Content rights | *Does not contain, show, or access third-party content* |
| Age rating | **4+**: answer **None** / **No** to every question, including *Unrestricted Web Access: No* |
| Price | **Free**, all countries and regions |

## Version page: iPhone

**Promotional text** (170). It can be changed anytime without a new build:

```
Plan your day by area of life, tick things off, and watch your streaks grow. Routines reset themselves every morning.
```

**Description** (4000):

```
Daily Checks is a simple daily checklist for everything you do: at home, at work and on your own projects.

PLAN YOUR DAY
• Group tasks into categories like Home, Office and Personal Project, with your own icons and colors
• Quick-add a task in one line, or add details: priority, due time and notes
• Look back or ahead with the week strip, and tick off a day you forgot

ROUTINES THAT RESET THEMSELVES
• Make a task repeat every day or on the weekdays you choose
• Every morning your routines are unchecked again, ready for the new day. Nothing to reset by hand
• One-off tasks you didn't finish move to Overdue, so nothing slips through

HISTORY & STREAKS
• A monthly calendar shows how much of each day you completed
• Keep a streak going for every routine, and for days when you finished everything
• See your best streak and your completion rate over the last 30 days

EVERYWHERE YOU ARE
• Your checklist syncs between your iPhone, your Mac and the web
• On the Mac, tick off today's tasks right from the menu bar

PRIVATE BY DESIGN
• No ads, no analytics, no tracking
• Sign in with a one-time code sent to your email. No password to remember
• Delete your account and all of its data at any time, right in the app
```

**Keywords** (100, separated by commas with no spaces; words already in the name and subtitle don't need repeating):

```
checklist,habit,tracker,todo,planner,tasks,daily planner,organizer,productivity,list,goals,schedule
```

| Field | Value |
|---|---|
| Support URL | `https://<site>/support` |
| Marketing URL (optional) | `https://<site>/` |
| Copyright | `2026 Dwi Sulfahnur` |
| Version | `0.0.4`. The build must match the version you attach |

## Version page: macOS

Use the same promotional text and keywords. In the description, replace the **EVERYWHERE YOU ARE** block with:

```
ON YOUR MAC
• Today's checklist lives in the menu bar: click a task to tick it off without opening the window
• Close the window and Daily Checks keeps running in the menu bar
• Your checklist syncs with your iPhone and the web
```

## App Privacy

**Privacy Policy URL:** `https://<site>/privacy`

**Data used to track you:** none. Answer *No, we do not use data for tracking*.

**Data collected:**

| Data type (Apple's name) | Linked to the user | Used for tracking | Purpose |
|---|---|---|---|
| Contact Info → **Email Address** | Yes | No | App Functionality |
| User Content → **Other User Content** (tasks, categories, notes) | Yes | No | App Functionality |
| Identifiers → **User ID** (account ID) | Yes | No | App Functionality |

Nothing else is collected: no location, no contacts, no usage data, no diagnostics.

## App Review Information

| Field | Value |
|---|---|
| Sign-in required | **Yes**. Fill in the review mailbox as the username and its password |
| Contact | Your name, phone number and `<contact email>` |

**Notes:**

```
Daily Checks signs in with a one-time code sent by email (no passwords).

To sign in:
1. On the sign-in screen, enter the demo email address given above and tap Continue.
2. Open that mailbox at <mailbox web address> with the same address and the password given above.
3. Copy the 6-digit code from the "Daily Checks" email into the app.

The demo account already has sample categories, routines and history.

Native features: on macOS, today's checklist is available from the menu bar icon, where tasks can be ticked off without opening the window; closing the window keeps the app in the menu bar.

Account deletion: tap the account menu (your initial in the top-right corner) → Delete account.
```

## Screenshots

| Slot | Size | How |
|---|---|---|
| iPhone 6.9" Display | 1320 × 2868 | iPhone 18 Pro Max simulator: `xcrun simctl io booted screenshot 01.png`. Other simulators give sizes Apple rejects (the iPhone 18 Pro gives 1206 × 2622) |
| Mac | 2880 × 1800 | Window sized to 1440 × 900 points. Capture with `screencapture -o -w 01.png` (`-o` leaves out the shadow) |

Suggested set, 3–5 for each platform:

1. Today with routines and streaks
2. Adding a task
3. History calendar
4. Categories
5. Mac only: the menu bar menu
