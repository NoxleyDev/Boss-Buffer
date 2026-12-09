# BOSS BUFFER 0.3.2 — Arcade Update

This version replaces the earlier GameZone mini-games with three playable arcade games, adds persistent personal records, includes the user-provided background music, generates sound effects, and fixes the Spanish welcome-status layout.

## Run

1. Extract the `BOSS-BUFFER-0.3.2` folder.
2. Open `index.html` in a recent Chrome, Edge or Firefox browser with WebGL enabled.
3. Choose English or Español in the opening menu.
4. Click **Start Day 1**. The supplied lounge music begins after this click, in line with browser audio autoplay rules.
5. Look towards the CRT monitor and press **E** to enter OfficeOS.
6. Open **WebBrowser → GameZone**.
7. Choose one of the three games. The game stage scrolls into view after you press Play.

## GameZone games

### Click Rush
- The original clicker is retained.
- Each round lasts 15 seconds.
- Tap the large button as many times as possible.
- The end screen shows your score and personal best.
- **Play Again** starts a fresh round.
- **View Record** displays the locally saved personal-best information.
- No lives are used in Click Rush.

### Snake
- A playable Snake game with a responsive canvas board.
- Controls: arrow keys or WASD. On-screen directional buttons are also available.
- Eat the glowing food to grow and earn 10 points per item.
- Hitting a wall or the snake's body costs one life.
- Each run has **3 lives**. The score is retained between lives; the game ends when all three are used.
- The end screen offers **Play Again** and **View Record**.

### Traffic Light
- A reaction game with changing **WAIT**, **STOP/ALTO** and **GO/¡YA!** phases.
- Click only while the green light is on.
- Clicking during WAIT or red costs one life. Missing a green window also costs one life.
- Each run has **3 lives**.
- Correct green-light clicks increase the score. The end screen offers **Play Again** and **View Record**.

## Personal records

- Click Rush, Snake and Traffic Light each have an independent personal-best score.
- Records are saved in browser `localStorage` under separate keys and shown on the GameZone cards and in each game's interface.
- If browser storage is disabled, an in-memory fallback keeps records for the current session.

## Music and sound effects

- The supplied music file is included as `assets/audio/boss-buffer-office-lounge.mp3`.
- The uploaded track's original filename was `andriih-elevator-elevator-music-599228.mp3`. It has been renamed for the game; the audio content itself has not been edited.
- The music loops in the background after the player starts the first day. It can be switched on or off from GameZone.
- Arcade sound effects (tap, game start, food, life lost, correct signal, mistake, record and game over) are synthesized with the Web Audio API; no extra sound-effect files are required.
- Music and sound effects have separate ON/OFF controls in GameZone.
- The user identified the supplied music as a Pixabay track; the file is included as user-provided audio.

## Interface fixes

- Fixed the welcome-card status line: the green status dot has its own styling, and the status text now has normal flexible width. This addresses the cramped, stacked Spanish text shown in the supplied screenshot.
- GameZone descriptions and buttons use responsive wrapping so longer Spanish labels do not overflow their cards.
- Selecting a game scrolls the browser page to the game stage, keeping the newly started game visible inside the computer window.

## Existing features retained

- Fixed 3D office view and monitor approach controls.
- E enters/leaves the computer; holding C zooms the office view.
- OfficeOS window manager, taskbar, Start menu, WorkTasks, MailBox, fictional browser pages, 10-minute workday and daily summaries.
- English and Spanish language selection.

## Still not included

- Boss character, door animation, SecurityCam feed and inspections.
- Suspicion and the three-warning dismissal system.
- CrazyGames SDK integration.

## Technical notes

- WebGL 1 is used directly for the office scene; there are no external libraries or network dependencies.
- GameZone mini-games are written in local JavaScript and use a Canvas 2D board for Snake.
- The music file is stored locally in the project; the game does not stream it from a website.
- The music starts after a user click to comply with browser autoplay restrictions.
