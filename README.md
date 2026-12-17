# Talas!

A Serbian-language party game for a shared screen and **2–8 players**. Phones
act as controllers. Pick from 43 mini-games, or try a practice match with bots.
See [Uputstvo.txt](Uputstvo.txt) for the rules in Serbian.

## Run locally

Install Node.js with npm (tested on Node 24). From the project root:

```sh
npm ci
npm test
npm start
```

Open `http://127.0.0.1:3210` and choose **Napravi sobu**. For local play, connect
the phones to the same Wi-Fi and scan the QR code. Use **Isprobaj džojstik**
to test the controls. The TV and captain can pick **1, 3, 5 or 7 games** per
match. **Uključi sve** puts every game back in the pool without changing this
length. A match contains no repeats. If fewer selected games are eligible,
the start button shows the actual number of games. All 43 are eligible with
4, 6 or 8 players (including bots).

### Fullscreen phone controls

Scan the QR code, enter a name and tap **Uđi u sobu**. The controller requests
fullscreen on that tap, not on page load, because browsers require a user
gesture. The four-corner button toggles fullscreen without leaving the room.
If the browser denies the request the controller still works in the tab.

On iPhones without tab fullscreen, use Safari's **Share → Add to Home Screen**
and keep **Open as Web App** enabled if shown. Launch the shortcut and enter
the current room code. The shortcut opens `/join`, not the old room invite.

## Test any game

Open **Test igara** on the home screen or go to `http://127.0.0.1:3210/test`.
On Windows, [Probaj.cmd](Probaj.cmd) starts a separate loopback-only instance
at `http://127.0.0.1:3211/test`. Use [Pokreni.cmd](Pokreni.cmd) for a LAN party.

- **Probaj** opens that exact game with bots. Select **Nove** to see the 31
  additions to the original 12, newest first. Choose 4, 6 or 8 total
  participants, including yourself.
- Select 3, 5 or 7 games, then use **Dodaj** in the order you want or **Dopuni**
  to fill empty slots at random. **Kreni** starts the sequence.
- Use **Pauza** to retry, skip to the next selected game or return to the
  catalog. A retry from the scoreboard replaces the last score.
- Tests have separate in-memory question and word history. For a one-game
  rehearsal with real phones, create a regular room, select **1** and
  choose **Igre → Samo ova** for the game you want.

The first nine games include a speedboat circuit, bouncing bubbles, sliding
on ice, growing a school of fish, team lighthouse defense, matching signals,
a timed tug of war, four rotating crew stations and free-text drawing guesses.
**Skrivena skica** accepts Latin spellings without diacritics (`dj` for `đ`).
Only the artist receives the word until the reveal.

## Deploy to Railway

1. Create a **service** using the project root containing [package.json](package.json).
   Use **Deploy from GitHub repo**, or run [`railway up`](https://docs.railway.com/cli/up)
   from the source directory using the Railway CLI. A CLI upload does not require a
   GitHub connection. Do not deploy just the `public` directory or the Windows ZIP.
2. Use **Railpack**, no custom build command, and `npm start`. Leave `PORT` to
   Railway. The same Node server serves the TV, controllers, and `/live` WebSockets.
3. Keep **one replica in one region** near the players. Set the healthcheck
   path to `/health`. A successful check returns `{"status":"ok"}`.
4. For question history across deployments, attach a persistent volume at
   `/app/.state`. Talas uses Railway's `RAILWAY_VOLUME_MOUNT_PATH` automatically.
   Only the seen question and word IDs persist. Active rooms and scores are
   in memory: restarting or redeploying ends matches. Deploy between games.
5. Under **Settings → Networking → Public Networking**, select **Generate Domain**.
   Open the HTTPS address and create a room. Scan the QR with a phone on mobile
   data to verify that the room code is filled in and the player appears on the TV.
6. To update a GitHub-backed service, verify that the source branch is `main`
   and compare the active deployment commit with GitHub. If it is stale, use
   [Deploy Latest Commit](https://docs.railway.com/deployments/github-autodeploys)
   in Railway's command palette, not **Redeploy** on the old build. Refresh
   the TV and phones. The home screen should show 43 games and `/test` should
   offer 1, 3, 5 and 7.

### Use your domain

Add a custom domain such as `play.example.com` to the same service. Set the
**CNAME and TXT** records exactly as shown by Railway and wait for HTTPS
activation. See [Railway's domain guide](https://docs.railway.com/networking/domains/working-with-domains).

Invites use the HTTPS domain opened on the TV, with `RAILWAY_PUBLIC_DOMAIN`
as a fallback. To always use a specific domain, set `PUBLIC_URL` to its HTTPS
origin, e.g. `https://play.example.com`, without a path. Set this only after
the domain works. The QR code and copy button use the same link.

### Hosting expectations

Anyone with access to the site can create rooms. Players join with a four-letter
code, not an account. Share codes only with your group. Phones can join over
the internet, but players still need to see the shared screen. This project
does not stream the TV view to remote players.
