# Relay setup

The relay receives a submission from KnightWrite and emails it to the teacher. It also tells KnightWrite which features are on. It runs as a Google Apps Script web app under your westex.org account, and its settings live in a Google Sheet in your Drive.

## Updating to the settings Sheet (one time)

1. Open your KnightWrite relay project at script.google.com.
2. Replace all the code with everything from `Code.gs` and save.
3. In the function menu above the code, choose `setup`, then **Run**. Approve the new permissions: the script now reads its settings Sheet and saves files to Drive folders you name, as well as sending email.
4. The execution log prints a link to the Sheet named **KnightWrite settings**. It is also in your Drive. If the Sheet already exists, `setup` adds any missing columns and leaves your rows alone.
5. Choose **Deploy**, **Manage deployments**, the pencil icon, **Version: New version**, and **Deploy**. The URL stays the same, so KnightWrite needs no change.

Running `setup` again never makes a second Sheet.

## Using the Sheet

One row per class:

| Column | Meaning |
|---|---|
| Code | The class code students type on KnightWrite's welcome screen. Letters and numbers; capitals don't matter. |
| Teacher email | Where that class's submissions go. Leave blank to save to Drive only. |
| CC | Anyone to copy on each submission. Separate addresses with commas. |
| Drive folder | Paste a folder link to save each PDF, Word file, and process summary there. Leave blank for email only. |
| Label | The course name, for example English 10. It goes on the MLA and APA heading and in the teacher email. |
| Teacher code | The code that teacher uses on the class timer page. Keep it private. |
| Spellcheck | Tick to turn spellcheck on for that class. |
| Active | Untick to stop that class from submitting. |

Changes reach each Chromebook the next time KnightWrite opens, or within a few minutes while it is open. If a Chromebook is offline, it keeps the last setting it received. Only people you share the Sheet with can change it.

To check every class's folder, choose `checkFolders` in the function menu and click **Run**. The execution log lists each class code and whether the script can save there. Paste links as plain links or as chips; either works.

Each student gets a folder inside the class folder, named last name, first name (`Lovelace, Ada`). Files inside are named by date, time, title, and receipt, for example `2026-12-09 10.42 My Essay (K7QM-3XRA).pdf`; flags add `FLAG` after the time. Email attachments read `Lovelace, Ada - My Essay.pdf`. A folder is matched on the name the student types, so a misspelled name makes a second folder. They are created by your account, so share the folder with the colleague who teaches the class. If a folder can't be reached, the email still goes out with a note; with no email set, the student is told the submission failed.

## Class timer

Teachers open https://mistertlibrary.github.io/knightwrite/teacher.html in any browser, enter the class code and their teacher code, and start, extend, or stop the timer. Every student in that class sees it within a minute. After ten wrong teacher codes in a row, that class's timer page locks for ten minutes.

## What the relay enforces

- The recipient comes from the Sheet, never from the student's device.
- PDF, DOCX, and RTF attachments only, up to about 11 MB per submission.
- A repeated receipt within six hours is not emailed twice.
- At most 90 submissions per minute per class.
- Email counts against your daily Apps Script quota.
