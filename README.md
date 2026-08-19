# CandaceOS hosted demo

Interactive, browser-only companion to
[candace-server PR #78](https://github.com/kaashmonee/candace-server/pull/78).
It demonstrates the product loop: describe an outcome, inspect Copilot's plan,
approve the exact deployment, and watch Warden-fenced reconciliation complete.

**Live demo:** <https://kaashmonee.github.io/candaceos-demo/>

The fleet, apps, approvals, and receipts are simulated. This public page never
receives Copilot credentials and cannot reach Docker or a CandaceOS node.

## Develop

Requires Node.js 22.13 or newer.

```bash
npm install
npm run dev
npm run lint
npm test
```

`npm run build:pages` produces the static GitHub Pages artifact in
`pages-dist/`. The actual control plane and its Go-owned web UI remain in
`candace-server`; this repository is only the hosted product walkthrough.
