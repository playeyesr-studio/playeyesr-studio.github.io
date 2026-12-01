# Play EyesR private demo gate

This Worker serves two separate access endpoints while the studio site remains on GitHub Pages:

- `POST /access/mismatch-sniper`
- `POST /access/peculiar-turtle-rooms`

Each request must come from the configured studio origin and include the matching game's approved access code as JSON: `{"code":"…"}`. Codes are compared server-side, and the itch.io destinations are read only from Worker secrets. The Worker returns a destination only after successful validation. The authorized visitor can still share that itch.io URL, so this gate is for controlled playtests rather than DRM.

The Worker uses a Cloudflare rate-limit binding set to five attempts per minute per game and source IP. Cloudflare documents this binding as approximate and separately enforced per Cloudflare location; it is basic abuse throttling, not a strict global quota.

## Cloudflare setup

The Cloudflare dashboard, account, and authentication are not available in the website repository, so the first deploy and private secret entry must be completed by an account owner.

1. Create or use a Cloudflare account, enable a `workers.dev` subdomain, and install current Node.js if needed.
2. Install Wrangler and authenticate from PowerShell:

   ```powershell
   npm install --global wrangler
   wrangler login
   ```

3. In `wrangler.toml`, change `namespace_id` under `[[ratelimits]]` to a positive numeric ID not already used by another rate-limit binding in your Cloudflare account.
4. From this directory, add the four secrets. Wrangler prompts for each value; paste the corresponding private itch.io URL or strong access code into the prompt, not into a command argument or file:

   ```powershell
   wrangler secret put MISMATCH_ITCH_URL
   wrangler secret put TURTLE_ITCH_URL
   wrangler secret put MISMATCH_ACCESS_CODE
   wrangler secret put TURTLE_ACCESS_CODE
   ```

   Use the Mismatch Sniper link for `MISMATCH_ITCH_URL` and the Peculiar Turtle Rooms link for `TURTLE_ITCH_URL`. Keep the two codes different and at least 16 characters long. Send each code only to its approved testers. Rotating a game's code revokes that code for all its testers.
5. Deploy the Worker:

   ```powershell
   wrangler deploy
   ```

   Wrangler prints a URL in the form `https://playeyesr-demo-access.<your-workers.dev-subdomain>.workers.dev`.
6. In the website's `index.html`, set the `demo-access-api` meta tag's `content` to that Worker base URL (no trailing slash). Commit and push the website change to `main`; the existing GitHub Pages workflow will publish it. Until this endpoint is set, the website keeps showing the existing email request buttons.
7. Open the Demo Access section. Submit a wrong code to confirm it is rejected, then a correct code for each game to verify the matching itch.io page opens. Try six attempts within a minute to verify rate limiting. The code is cleared after a failed check.

The Worker rejects mismatched itch.io paths and requires these exact game paths:

- Mismatch Sniper: `playeyesr.itch.io/mismatch-sniper`
- Peculiar Turtle Rooms: `playeyesr.itch.io/peculiar-turtle-room`

Never put the itch.io secret URLs or access codes in `index.html`, `script.js`, `wrangler.toml`, `.dev.vars`, GitHub files, or logs. Use Cloudflare's secret prompt/dashboard. Local Wrangler development secrets belong only in an ignored `.dev.vars` file.

## Stronger per-tester access

The itch.io creator documentation distinguishes Draft, Restricted, and Public projects. A Draft page can be opened by anyone with its secret link. Restricted access can be granted to approved itch.io accounts with Download Keys; individual keys can be labeled, usage-tracked, and revoked. For per-tester revocation, set each itch.io project to Restricted and issue individual Download Keys instead of relying on a shared secret URL/code. Access-code rotation in this Worker revokes a game's shared code, but cannot revoke an itch.io URL already received by a tester.

## Local tests

With Node.js installed, run from the repository root:

```powershell
node --test demo-access-worker/test/access-worker.test.mjs
```

Tests use clearly fake local URLs and access codes. They do not contact itch.io or Cloudflare.
