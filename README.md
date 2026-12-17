# Talas!

A Serbian-language party game for a shared screen and **2–8 players**. Phones
act as controllers. Pick from 34 mini-games, or try a practice match with bots.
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
to test the controls. The TV and captain can pick **1, 3, 5, 7** or **Sve**
(all eligible games). A match contains no repeats. If your selection is smaller
than the requested length, the start button shows the actual number of games.

## Test any game

Open **Test igara** on the home screen or go to `http://127.0.0.1:3210/test`.
On Windows, [Probaj.cmd](Probaj.cmd) starts a separate loopback-only instance
at `http://127.0.0.1:3211/test`. Use [Pokreni.cmd](Pokreni.cmd) for a LAN party.

- **Probaj** opens that exact game with bots. Select **Nove** to see the 22
  additions. Choose 4, 6 or 8 total participants, including yourself.
- Select 3, 5 or 7 games, then use **Dodaj** in the order you want or **Dopuni**
  to fill empty slots at random. **Kreni** starts the sequence.
- Use **Pauza** to retry, skip to the next selected game or return to the
  catalog. A retry from the scoreboard replaces the last score.
- Tests have separate in-memory question and word history. For a one-game
  rehearsal with real phones, create a regular room, select **1** and
  choose **Igre → Samo ova** for the game you want.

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
