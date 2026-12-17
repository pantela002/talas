# Talas!

A Serbian-language party game for a shared screen and **2–8 players**. Phones
act as controllers. Pick from 12 mini-games, or try a practice match with bots.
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
to test the controls. To play solo, select **Probaj protiv botova** instead.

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
