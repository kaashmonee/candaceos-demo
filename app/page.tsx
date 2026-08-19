"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type View = "home" | "apps" | "fleet" | "activity";
type RunStatus = "idle" | "working" | "awaiting approval" | "succeeded" | "stopped";

type TranscriptEntry = {
  role: "you" | "copilot" | "tool";
  label?: string;
  text: string;
  state?: "working" | "done";
};

type DemoRun = {
  title: string;
  status: RunStatus;
  entries: TranscriptEntry[];
};

type DemoApp = {
  name: string;
  summary: string;
  node: string;
  revision: string;
  status: "running" | "planned";
  updated: string;
};

type Receipt = {
  kind: "run" | "approval" | "deploy";
  title: string;
  detail: string;
  status: "succeeded" | "approved" | "planned";
  id: string;
};

const starterRun: DemoRun = {
  title: "Confirm the control plane is online",
  status: "succeeded",
  entries: [
    { role: "you", text: "Reply exactly: CLAW ONLINE" },
    { role: "copilot", text: "CLAW ONLINE" },
  ],
};

const starterApps: DemoApp[] = [
  {
    name: "Home Notes",
    summary: "A private notes app, placed on the least busy node.",
    node: "bertha-prod",
    revision: "a91f07d2c8e4",
    status: "running",
    updated: "8m ago",
  },
];

const starterReceipts: Receipt[] = [
  {
    kind: "deploy",
    title: "Home Notes deployed",
    detail: "bertha-prod · immutable revision a91f07d2c8e4",
    status: "succeeded",
    id: "rcpt_8c0a",
  },
  {
    kind: "approval",
    title: "Deployment approved",
    detail: "Operator approved the exact Compose plan",
    status: "approved",
    id: "rcpt_7ef1",
  },
  {
    kind: "run",
    title: "Copilot run completed",
    detail: "All requested work finished without errors",
    status: "succeeded",
    id: "rcpt_31bd",
  },
];

const nodes = [
  { id: "candace-leader", role: "Leader", status: "Healthy", apps: 0, load: 18, labels: "edge · chicago" },
  { id: "bertha-prod", role: "Voter", status: "Healthy", apps: 1, load: 42, labels: "storage · production" },
  { id: "bertha-dev", role: "Voter", status: "Healthy", apps: 0, load: 27, labels: "development · media" },
];

const suggestions = [
  ["Deploy a notes app", "Deploy a private notes app on the least busy node"],
  ["Check fleet health", "Check every app and tell me what needs attention"],
  ["Build Garden Log", "Build a tiny app that tracks the tomatoes in my garden"],
] as const;

function StatusPill({ status }: { status: string }) {
  const tone = ["succeeded", "running", "healthy", "approved"].includes(status.toLowerCase())
    ? "positive"
    : ["working", "awaiting approval", "planned"].includes(status.toLowerCase())
      ? "attention"
      : "neutral";
  return (
    <span className={`status-pill tone-${tone}`}>
      <span className="status-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

function Mark({ children, tone = "forest" }: { children: React.ReactNode; tone?: "forest" | "mint" }) {
  return <span className={`summary-mark ${tone}`}>{children}</span>;
}

export default function Home() {
  const [view, setView] = useState<View>("home");
  const [prompt, setPrompt] = useState("");
  const [run, setRun] = useState<DemoRun>(starterRun);
  const [approval, setApproval] = useState(false);
  const [apps, setApps] = useState<DemoApp[]>(starterApps);
  const [receipts, setReceipts] = useState<Receipt[]>(starterReceipts);
  const [toast, setToast] = useState("");
  const timers = useRef<number[]>([]);

  useEffect(() => {
    return () => timers.current.forEach(window.clearTimeout);
  }, []);

  function later(callback: () => void, delay: number) {
    timers.current.push(window.setTimeout(callback, delay));
  }

  function navigate(next: View) {
    setView(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function showToast(message: string) {
    setToast(message);
    later(() => setToast(""), 2600);
  }

  function startDemo(event: FormEvent) {
    event.preventDefault();
    const request = prompt.trim() || "Build a tiny app that tracks the tomatoes in my garden";
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setApproval(false);
    setRun({
      title: request,
      status: "working",
      entries: [
        { role: "you", text: request },
        { role: "copilot", text: "I’ll scaffold the app, test it, then ask before placing it on the fleet." },
      ],
    });
    setPrompt("");
    showToast("Copilot is planning the work.");

    later(() => {
      setRun((current) => ({
        ...current,
        entries: [
          ...current.entries,
          { role: "tool", label: "workspace.write", text: "Created apps/garden-log and its Compose definition", state: "done" },
          { role: "tool", label: "go test ./...", text: "12 checks passed", state: "done" },
        ],
      }));
    }, 650);

    later(() => {
      setApproval(true);
      setRun((current) => ({
        ...current,
        status: "awaiting approval",
        entries: [
          ...current.entries,
          { role: "copilot", text: "The revision is tested. I need your approval before Warden-fenced deployment." },
        ],
      }));
      showToast("One consequential action needs you.");
    }, 1350);
  }

  function resolveApproval(decision: "approve" | "reject") {
    setApproval(false);
    if (decision === "reject") {
      setRun((current) => ({
        ...current,
        status: "stopped",
        entries: [...current.entries, { role: "copilot", text: "Understood. The tested revision is saved, but nothing was deployed." }],
      }));
      showToast("Nothing changed on the fleet.");
      return;
    }

    setRun((current) => ({
      ...current,
      status: "working",
      entries: [
        ...current.entries,
        { role: "tool", label: "candace_reconcile_app", text: "Dispatching revision 9c4b2a771f03 with Warden term 42", state: "working" },
      ],
    }));
    showToast("Approved. The fenced deployment is running.");

    later(() => {
      setRun((current) => ({
        ...current,
        status: "succeeded",
        entries: [
          ...current.entries.slice(0, -1),
          { role: "tool", label: "candace_reconcile_app", text: "Garden Log is healthy on bertha-dev", state: "done" },
          { role: "copilot", text: "Garden Log is live. I recorded the revision, fence, approval, and deployment receipt." },
        ],
      }));
      setApps((current) => {
        if (current.some((app) => app.name === "Garden Log")) return current;
        return [
          {
            name: "Garden Log",
            summary: "Track varieties, harvests, and notes from the garden.",
            node: "bertha-dev",
            revision: "9c4b2a771f03",
            status: "running",
            updated: "just now",
          },
          ...current,
        ];
      });
      setReceipts((current) => [
        {
          kind: "deploy",
          title: "Garden Log deployed",
          detail: "bertha-dev · Warden term 42 · revision 9c4b2a771f03",
          status: "succeeded",
          id: "rcpt_demo",
        },
        ...current,
      ]);
      showToast("Garden Log is healthy on bertha-dev.");
    }, 1100);
  }

  function stopRun() {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setApproval(false);
    setRun((current) => ({
      ...current,
      status: "stopped",
      entries: [...current.entries, { role: "copilot", text: "Stopped safely. No unapproved action was dispatched." }],
    }));
    showToast("Run stopped safely.");
  }

  return (
    <div className="demo-frame">
      <div className="demo-ribbon" role="note">
        <strong>Interactive hosted demo</strong>
        <span>Simulated fleet state — no credentials or containers are touched.</span>
      </div>
      <div className="app-shell">
        <aside className="sidebar" aria-label="CandaceOS navigation">
          <button className="brand" onClick={() => navigate("home")} aria-label="CandaceOS home">
            <span className="brand-mark" aria-hidden="true"><span /><span /><span /></span>
            <span>Candace<span className="brand-os">OS</span></span>
          </button>

          <nav className="primary-nav" aria-label="Primary">
            {([
              ["home", "⌂", "Home", ""],
              ["apps", "□", "Apps", String(apps.length)],
              ["fleet", "⌁", "Fleet", String(nodes.length)],
              ["activity", "↺", "Activity", ""],
            ] as const).map(([id, glyph, label, count]) => (
              <button key={id} className={`nav-item ${view === id ? "is-active" : ""}`} onClick={() => navigate(id)} aria-current={view === id ? "page" : undefined}>
                <span className="nav-glyph" aria-hidden="true">{glyph}</span><span>{label}</span>
                {count && <span className="nav-count">{count}</span>}
              </button>
            ))}
          </nav>

          <div className="sidebar-status">
            <div className="system-line">
              <span className="connection-light" aria-hidden="true" />
              <span><strong>Healthy</strong><small>3 nodes · quorum healthy</small></span>
            </div>
            <div className="version">hosted demo · core dev</div>
          </div>
        </aside>

        <main className="main-content">
          <header className="topbar">
            <div><p className="eyebrow">Your private compute fleet</p><p className="topbar-title">CandaceOS</p></div>
            <div className="topbar-actions">
              <a href="https://github.com/kaashmonee/candace-server/pull/78" target="_blank" rel="noreferrer" className="source-link">View source ↗</a>
              <div className="live-state" role="status"><span className="live-dot" aria-hidden="true" />Connected</div>
            </div>
          </header>

          {view === "home" && (
            <section className="view is-active" aria-labelledby="home-title">
              <div className="hero">
                <p className="kicker">Copilot, across your whole fleet</p>
                <h1 id="home-title">What do you want?</h1>
                <p className="hero-copy">Describe the outcome. CandaceOS will plan it, pick a node, and stop for you when an action needs approval.</p>
                <form className="prompt-box" onSubmit={startDemo}>
                  <label className="visually-hidden" htmlFor="prompt">What do you want CandaceOS to do?</label>
                  <textarea id="prompt" rows={3} value={prompt} onChange={(event) => setPrompt(event.target.value)} onKeyDown={(event) => {
                    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) event.currentTarget.form?.requestSubmit();
                  }} placeholder="Build me a tiny app that tracks the tomatoes in my garden…" />
                  <div className="prompt-actions"><span className="prompt-hint">Ctrl Enter to send</span><button className="send-button" type="submit">Make it happen <span aria-hidden="true">→</span></button></div>
                </form>
                <div className="suggestions" aria-label="Prompt suggestions">
                  {suggestions.map(([label, value]) => <button key={label} type="button" onClick={() => setPrompt(value)}>{label}</button>)}
                </div>
              </div>

              <div className="home-grid">
                <section className="panel attention-panel" aria-labelledby="attention-title">
                  <div className="panel-heading"><div><p className="section-label">Attention</p><h2 id="attention-title">Needs you</h2></div><span className="count-badge">{approval ? 1 : 0}</span></div>
                  {approval ? (
                    <article className="approval-card">
                      <div className="approval-topline"><span className="approval-icon">!</span><span className="risk-label">Fleet mutation · high</span><time>now</time></div>
                      <h3>Deploy Garden Log</h3>
                      <p>Run the tested Compose revision <code>9c4b2a771f03</code> on <strong>bertha-dev</strong> under Warden term 42.</p>
                      <div className="approval-proof"><span>✓ Source digest pinned</span><span>✓ Quorum healthy</span></div>
                      <div className="approval-actions"><button className="button secondary" type="button" onClick={() => resolveApproval("reject")}>Not now</button><button className="button primary" type="button" onClick={() => resolveApproval("approve")}>Approve</button></div>
                    </article>
                  ) : (
                    <div className="empty-state compact"><span className="empty-check" aria-hidden="true">✓</span><div><strong>Nothing waiting on you</strong><p>CandaceOS pauses here before consequential actions.</p></div></div>
                  )}
                </section>

                <section className="panel run-panel" aria-labelledby="run-title">
                  <div className="panel-heading run-heading"><div><p className="section-label">Current run</p><h2 id="run-title">{run.status === "working" || run.status === "awaiting approval" ? "Copilot is working" : "Latest Copilot run"}</h2></div><StatusPill status={run.status} /></div>
                  <div className="run-summary"><div><strong>{run.title}</strong><span>{run.entries.length} updates · started just now</span></div>{(run.status === "working" || run.status === "awaiting approval") && <button className="text-button danger" type="button" onClick={stopRun}>Stop run</button>}</div>
                  <ol className="transcript" aria-live="polite">
                    {run.entries.map((entry, index) => (
                      <li key={`${entry.role}-${index}`} className={`transcript-entry entry-${entry.role}`}>
                        {entry.role === "tool" ? <div className="tool-card"><div className="tool-card-head"><span className="tool-symbol">›_</span><strong>{entry.label}</strong><StatusPill status={entry.state || "done"} /></div><p>{entry.text}</p></div> : <><div className="message-role">{entry.role === "you" ? "You" : "Copilot"}</div><p>{entry.text}</p></>}
                      </li>
                    ))}
                  </ol>
                </section>
              </div>

              <section className="overview-section">
                <div className="section-heading"><div><p className="section-label">At a glance</p><h2>Fleet</h2></div><button onClick={() => navigate("fleet")}>See all nodes →</button></div>
                <div className="fleet-strip">
                  <article className="fleet-summary-card"><Mark>L</Mark><div><span>Leader</span><strong>candace-leader</strong></div></article>
                  <article className="fleet-summary-card"><Mark tone="mint">Q</Mark><div><span>Quorum</span><strong>2 of 2 required</strong></div></article>
                  {nodes.map((node) => <article className="node-mini-card" key={node.id}><span className="node-light" /><div><strong>{node.id}</strong><span>{node.role} · {node.apps} apps</span></div><span className="node-load">{node.load}%</span></article>)}
                </div>
              </section>

              <div className="overview-split">
                <section className="overview-section">
                  <div className="section-heading"><div><p className="section-label">Running on CandaceOS</p><h2>Apps</h2></div><button onClick={() => navigate("apps")}>Manage apps →</button></div>
                  <div className="app-preview-grid">{apps.slice(0, 2).map((app) => <article className="app-mini-card" key={app.name}><div className="app-monogram">{app.name[0]}</div><div className="app-mini-body"><strong>{app.name}</strong><span>{app.node}</span></div><StatusPill status={app.status} /></article>)}</div>
                </section>
                <section className="overview-section">
                  <div className="section-heading"><div><p className="section-label">Proof, not promises</p><h2>Recent receipts</h2></div><button onClick={() => navigate("activity")}>View activity →</button></div>
                  <ol className="receipt-preview">{receipts.slice(0, 3).map((receipt) => <li key={receipt.id}><span className="receipt-mark" /><div><strong>{receipt.title}</strong><span>{receipt.detail}</span></div></li>)}</ol>
                </section>
              </div>
            </section>
          )}

          {view === "apps" && (
            <section className="view is-active">
              <div className="view-header"><div><p className="kicker">Build once, place anywhere</p><h1>Apps</h1><p>Every app and its current deployment across your CandaceOS fleet.</p></div><button className="button primary" onClick={() => { navigate("home"); setPrompt("Create a new app for "); }}>Create an app</button></div>
              <div className="app-grid">{apps.map((app) => <article className="app-card" key={app.name}><div className="app-card-head"><div className="app-monogram large">{app.name[0]}</div><StatusPill status={app.status} /></div><h2>{app.name}</h2><p>{app.summary}</p><dl className="app-details"><div><dt>Node</dt><dd>{app.node}</dd></div><div><dt>Revision</dt><dd className="mono">{app.revision}</dd></div><div><dt>Updated</dt><dd>{app.updated}</dd></div></dl><button className="text-button" onClick={() => { navigate("home"); setPrompt(`Update ${app.name} so that `); }}>Ask Copilot →</button></article>)}</div>
            </section>
          )}

          {view === "fleet" && (
            <section className="view is-active">
              <div className="view-header"><div><p className="kicker">Warden owns fleet truth</p><h1>Fleet</h1><p>Membership, term, labels, load, and placement—one authoritative view.</p></div><div className="term-card"><span>Current term</span><strong>42</strong></div></div>
              <div className="fleet-health"><div><Mark>L</Mark><span><small>Leader</small><strong>candace-leader</strong></span></div><div><Mark tone="mint">Q</Mark><span><small>Quorum</small><strong>Healthy · 3 online</strong></span></div><div><Mark>F</Mark><span><small>Fence</small><strong>Term 42 · authoritative</strong></span></div></div>
              <div className="node-grid">{nodes.map((node) => <article className="node-card" key={node.id}><div className="node-card-head"><div><span className="node-light" /><h2>{node.id}</h2></div><StatusPill status={node.status} /></div><p className="node-labels">{node.labels}</p><dl className="node-stats"><div><dt>Role</dt><dd>{node.role}</dd></div><div><dt>Apps</dt><dd>{node.apps}</dd></div><div><dt>CPU</dt><dd>{node.load}%</dd></div></dl><div className="load-track"><span style={{ width: `${node.load}%` }} /></div><p className="last-seen">Last report just now</p></article>)}</div>
            </section>
          )}

          {view === "activity" && (
            <section className="view is-active">
              <div className="view-header"><div><p className="kicker">Append-only evidence</p><h1>Activity</h1><p>Every run, approval, fence, and deployment leaves a durable receipt.</p></div><button className="button secondary" onClick={() => showToast("Receipt export prepared for the demo.")}>Export receipts</button></div>
              <ol className="activity-list">{receipts.map((receipt) => <li key={receipt.id}><div className={`activity-icon ${receipt.kind}`}>{receipt.kind === "deploy" ? "D" : receipt.kind === "approval" ? "A" : "R"}</div><div className="activity-copy"><div><strong>{receipt.title}</strong><StatusPill status={receipt.status} /></div><p>{receipt.detail}</p><code>{receipt.id}</code></div><time>{receipt.id === "rcpt_demo" ? "just now" : "8m ago"}</time></li>)}</ol>
            </section>
          )}

          <footer className="site-footer"><span>CandaceOS hosted product demo</span><span>Copilot plans · Warden fences · node agents execute</span></footer>
        </main>
      </div>
      <div className={`toast ${toast ? "is-visible" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
