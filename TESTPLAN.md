# KnightWrite kiosk test plan

For one managed Chromebook in a test organizational unit. Run every check in kiosk mode, launched from the sign-in screen.

## Admin console setup

- Kiosk app: `https://mistertlibrary.github.io/knightwrite/` added as a web app.
- Allowed origins: `https://mistertlibrary.github.io`, `https://script.google.com`, `https://script.googleusercontent.com`.
- Chrome Enhanced Spell Check: off. Basic spell check: on.

## Checks

| # | Check | How | Pass |
|---|---|---|---|
| 1 | Launch | Start KnightWrite from the sign-in screen Apps menu | Opens full screen to the welcome form; a wrong class code is refused |
| 2 | Lockdown | Try Ctrl+T, Ctrl+N, Alt+Tab, Ctrl+L, and the launcher key | Nothing opens outside KnightWrite |
| 3 | Exit | Sign out | Returns to the sign-in screen; draft is still there on relaunch |
| 4 | Autosave | Type, wait 2 seconds, exit kiosk, relaunch | Text and formatting return |
| 5 | Crash recovery | Type, then hold the power button to force off; restart and relaunch | Text from before the shutdown returns |
| 6 | Restart storage | Restart the Chromebook normally and relaunch | Draft, student info, and version history return |
| 7 | Offline start | Turn off Wi-Fi, relaunch | KnightWrite opens and works |
| 8 | Submit | Submit a short document | Receipt appears; teacher email arrives with PDF and DOCX |
| 9 | Offline submit | Turn off Wi-Fi, submit, turn Wi-Fi back on | Banner says waiting; email arrives after reconnect |
| 10 | Print | Ctrl+P with a two-page MLA document | Print dialog opens; printout matches the PDF |
| 11 | Downloads | File, Download as PDF, DOCX, RTF | Each file saves, or note what kiosk does instead |
| 12 | Paste | Copy text before launching kiosk, then paste | Paste is refused with a message |
| 13 | Accents | Switch to an international keyboard, type é ñ ü | Characters appear; palette also works |
| 14 | Spelling | Type a misspelled word | Red underline; right-click offers suggestions |
| 15 | Fonts | Choose Times New Roman, Arial, Courier New | Each displays; PDF line breaks match the screen |
| 16 | Dyslexic font | Accessibility, Typeface on screen, Dyslexic | OpenDyslexic displays |
| 17 | Screen reader | Turn on ChromeVox | Menus, toolbar, and dialogs are announced |
| 18 | Timer | On another device, open teacher.html, start 2 minutes | Countdown appears on the Chromebook within a minute; notice at zero; survives relaunch |
| 19 | Retention | Leave a submitted draft for seven days | Draft and history clear on the next launch |
| 20 | Update | Push a new version, relaunch twice | New version number in About |
| 21 | Running mode | Tools, About KnightWrite | Reads "Running as: full screen (kiosk-style)." Note the exact line either way |
| 22 | Sleep | Mid-draft, close the lid for one minute, reopen | No flag email; page still editable |
| 23 | Sign out | Sign out mid-draft without submitting | No flag email; draft returns on relaunch |
| 24 | Flag outside kiosk | Open the site in a normal Chrome tab, switch tabs for 15 seconds | Flag email arrives marked "browser tab"; page locks; reopening unlocks |

## Record

For each failure, note the Chromebook model, ChromeOS version, and what happened.
