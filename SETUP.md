# Call Time Report Generator – Setup Instructions

## Prerequisites
- A Google account with access to Google Docs and Google Apps Script.
- A Campaign Deputy account with an API key (not needed for mock-mode testing).

---

## Step 1 – Open the target Google Doc

Open (or create) the Google Doc you want to attach this script to.

---

## Step 2 – Open Apps Script

In the Google Doc menu:
**Extensions → Apps Script**

A new browser tab opens with the Apps Script editor.

---

## Step 3 – Create the script files

The default project contains one file (`Code.gs`). You need **eight** files total.

### 3a. Rename the default file
Click the pencil icon next to `Code.gs` and confirm the name is `Code.gs`.
Replace its contents with the code from **Code.gs** in this repository.

### 3b. Add the remaining files
For each file below, click **+** (Add a file) → **Script** (or **HTML** for the `.html` file), name it exactly as shown, and paste the corresponding code:

| File | Type |
|---|---|
| `Storage.gs` | Script |
| `ApiClient.gs` | Script |
| `Normalize.gs` | Script |
| `NoteParser.gs` | Script |
| `Metrics.gs` | Script |
| `DocWriter.gs` | Script |
| `Sidebar.html` | HTML |

> **Important:** File names are case-sensitive. Use exactly the names listed.

---

## Step 4 – Set the script timezone

1. In the Apps Script editor click **Project Settings** (gear icon ⚙️, left sidebar).
2. Under **General settings**, set **Time zone** to your local timezone (e.g. `America/New_York`).
3. Click **Save**.

This ensures `Session.getScriptTimeZone()` returns the correct zone when
DocWriter formats timestamps.

---

## Step 5 – Save and authorize

1. Click **Save project** (disk icon or Ctrl/Cmd+S).
2. Click **Run** → choose any function (e.g. `onOpen`) to trigger the OAuth consent screen.
3. Click **Review permissions → Allow**.

---

## Step 6 – Reload the Google Doc

Close the Apps Script tab and **reload the Google Doc**.
A new menu item **Call Time Report** will appear in the menu bar.

---

## Step 7 – Use the sidebar

1. **Call Time Report → Open sidebar** — the sidebar opens on the right.
2. **Add an account:**
   - Click **+ Add account**.
   - Enter a display name and your Campaign Deputy API key.
   - Click **Save account**.
3. **Select a time window** using a preset or custom start/end datetimes.
4. **(Optional) Enable Mock mode** to test doc writing without a live API call.
5. Click **Generate report**.
6. The doc updates in-place. The content between `[[CALL_TIME_REPORT_BEGIN]]`
   and `[[CALL_TIME_REPORT_END]]` is replaced on every run.

---

## Campaign Deputy API key

To obtain an API key, log into Campaign Deputy and navigate to
**Settings → Integrations → API**
(exact path may vary — contact Campaign Deputy support if not visible).

---

## Confirming the API mapping

`ApiClient.gs` contains a section called `CAMPAIGN_DEPUTY_API_MAPPING`.
Every field marked `TODO: NEEDS_CONFIRMATION_FROM_API_DOCS` must be verified
against the official Campaign Deputy API documentation before running in live
(non-mock) mode. Once confirmed, update only that section — no other file needs
to change.

---

## Mock mode

Enable **Mock mode** in the sidebar to run a full generate cycle using
10 hardcoded sample call events defined in `ApiClient.gs → getMockRawEvents()`.
This lets you verify doc formatting and the raw-notes section without a live
API key or a real Campaign Deputy account.

---

## Iterating on note parsing

All note-parsing logic lives exclusively in **NoteParser.gs**.
When you are ready to add hard/soft pledge detection:

1. Review the raw notes printed in the doc under **Notes pulled for this window:**.
2. Add pattern-matching rules to `NoteParser.parse()`.
3. Update `isSoftPledge`, `isHardPledge`, and `pledgeAmount` accordingly.
4. No other file needs to change — `Metrics.gs` and `DocWriter.gs` automatically
   pick up the new values.
