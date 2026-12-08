import { useEffect, useState } from "react";

const layers = [
  { id: "apps", title: "Applications", text: "Editors, web servers, browsers and your own scripts. They run as ordinary programs, with no direct access to the hardware." },
  { id: "shell", title: "Shell", text: "Bash or Zsh reads the commands you type and starts programs for you. It is an ordinary program too, with no special powers." },
  { id: "libc", title: "System calls (via libc)", text: "The fixed list of requests a program may make of the kernel: open a file, read, write, start a process, open a network connection. The C library wraps them in friendly functions." },
  { id: "kernel", title: "Linux kernel", text: "The one program allowed to drive the hardware. It shares the CPU between programs, hands out memory, manages files and the network, and runs the device drivers." },
  { id: "hw", title: "Hardware", text: "CPU, memory, disks and network cards. Only the kernel talks to them directly. Everything above has to ask." },
];

export function ArchDiagram() {
  const [id, setId] = useState("shell");
  const cur = layers.find((l) => l.id === id)!;
  return (
    <div className="diagram">
      <p className="kicker">Interactive</p>
      <h3>Linux architecture</h3>
      <div className="stack">
        {layers.map((l) => (
          <button key={l.id} className="node" onClick={() => setId(l.id)} aria-pressed={id === l.id}>
            {l.title}
          </button>
        ))}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        {cur.text}
      </p>
    </div>
  );
}

/** Where each of the three standard streams points, for a few common command lines. */
type End = "keyboard" | "screen" | "file" | "pipe";
const FD_MODES: { tab: string; cmd: string; to: [End, End, End]; file?: string; say: string }[] = [
  {
    tab: "default",
    cmd: "grep error app.log",
    to: ["keyboard", "screen", "screen"],
    say: "By default all three streams are connected to your terminal: input from the keyboard, normal output and errors to the screen.",
  },
  {
    tab: "> file",
    cmd: "grep error app.log > hits.txt",
    to: ["keyboard", "file", "screen"],
    file: "hits.txt",
    say: "> points stream 1 at a file. Errors still go to stream 2, which is still the screen, so you see a problem even though the output is hidden.",
  },
  {
    tab: "2>&1",
    cmd: "grep error app.log > hits.txt 2>&1",
    to: ["keyboard", "file", "file"],
    file: "hits.txt",
    say: "2>&1 means: point stream 2 wherever stream 1 points right now. Because > came first, that is the file, so output and errors both land in hits.txt.",
  },
  {
    tab: "| pipe",
    cmd: "grep error app.log | wc -l",
    to: ["keyboard", "pipe", "screen"],
    say: "| connects stream 1 to the input of the next command. Only normal output goes through the pipe. Errors skip it and still reach the screen.",
  },
  {
    tab: "< file",
    cmd: "sort < names.txt",
    to: ["file", "screen", "screen"],
    file: "names.txt",
    say: "< feeds a file into stream 0, so the program reads the file as if you were typing it. The program does not even know a file is involved.",
  },
];

const FD_Y = [62, 112, 162];
const FD_NAMES = ["0  stdin", "1  stdout", "2  stderr"];

export function FdDiagram() {
  const [m, setM] = useState(0);
  const mode = FD_MODES[m];
  const label = (e: End) => (e === "keyboard" ? "⌨ keyboard" : e === "screen" ? "🖥 screen" : e === "pipe" ? "| wc -l" : `📄 ${mode.file}`);
  // Right-hand targets, one box per distinct place streams 1 and 2 go.
  const outs = [...new Set([mode.to[1], mode.to[2]])];
  const outY = (e: End) => (outs.length === 1 ? 137 : e === mode.to[1] ? 98 : 172);
  const narrow = useNarrow();
  return (
    <div className="diagram fd-diagram">
      <p className="kicker">Interactive</p>
      <h3>Where a program's three streams go</h3>
      <div className="row" role="group" aria-label="Command line">
        {FD_MODES.map((x, i) => (
          <button key={x.cmd} className="node" aria-pressed={m === i} onClick={() => setM(i)}>
            <code>{x.tab}</code>
          </button>
        ))}
      </div>
      <pre className="fd-cmd">$ {mode.cmd}</pre>
      {narrow ? <FdTall mode={mode} label={label} outs={outs} /> : (
      <svg viewBox="0 0 640 220" role="img" aria-label={`Streams for: ${mode.cmd}`}>
        <defs>
          <marker id="fd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
          </marker>
        </defs>
        {/* input source */}
        <rect x="20" y="40" width="140" height="44" rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" />
        <text x="90" y="67" textAnchor="middle" fill="var(--text)" fontSize="14">{label(mode.to[0])}</text>
        <path d={`M160 62 L248 ${FD_Y[0]}`} stroke="var(--accent)" strokeWidth="2" fill="none" markerEnd="url(#fd-arrow)" />
        {/* the program, with its three numbered sockets */}
        <rect x="250" y="34" width="150" height="152" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
        <text x="325" y="28" textAnchor="middle" fill="var(--muted)" fontSize="12">{mode.cmd.split(" ")[0]} (the program)</text>
        {FD_Y.map((y, i) => (
          <g key={i}>
            <rect x="262" y={y - 15} width="126" height="30" rx="7" fill="var(--surface-2)" stroke={i === 2 ? "var(--danger)" : "var(--border-strong)"} />
            <text x="325" y={y + 5} textAnchor="middle" fill="var(--text)" fontSize="13" fontFamily="var(--font-mono, monospace)">{FD_NAMES[i]}</text>
          </g>
        ))}
        {/* outputs */}
        {[1, 2].map((fd) => (
          <path
            key={fd}
            d={`M400 ${FD_Y[fd]} C 440 ${FD_Y[fd]}, 440 ${outY(mode.to[fd])}, 478 ${outY(mode.to[fd])}`}
            stroke={fd === 2 ? "var(--danger)" : "var(--accent)"}
            strokeWidth="2"
            fill="none"
            markerEnd="url(#fd-arrow)"
          />
        ))}
        {outs.map((e) => (
          <g key={e}>
            <rect x="480" y={outY(e) - 22} width="140" height="44" rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" />
            <text x="550" y={outY(e) + 5} textAnchor="middle" fill="var(--text)" fontSize="14">{label(e)}</text>
          </g>
        ))}
      </svg>
      )}
      <p>{mode.say}</p>
      <p className="muted">Every program starts with these three numbered streams already open. The shell sets up where they point before the program runs, which is why the program itself never needs to know.</p>
    </div>
  );
}

// On a phone the side-by-side drawing would shrink its labels to about 6px, so phones get the
// same picture stacked top to bottom: input, then the program, then where its output goes.
function useNarrow() {
  const q = "(max-width: 560px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return narrow;
}

function FdTall({ mode, label, outs }: { mode: (typeof FD_MODES)[number]; label: (e: End) => string; outs: End[] }) {
  const sock = [142, 180, 218];
  const boxX = (e: End) => (outs.length === 1 ? 170 : e === mode.to[1] ? 90 : 250);
  return (
    <svg viewBox="0 0 340 360" role="img" aria-label={`Streams for: ${mode.cmd}`}>
      <defs>
        <marker id="fd-arrow-t" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
        </marker>
      </defs>
      <rect x="85" y="8" width="170" height="44" rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" />
      <text x="170" y="36" textAnchor="middle" fill="var(--text)" fontSize="15">{label(mode.to[0])}</text>
      <path d="M170 52 L170 90" stroke="var(--accent)" strokeWidth="2" fill="none" markerEnd="url(#fd-arrow-t)" />
      <rect x="55" y="92" width="230" height="148" rx="12" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
      <text x="170" y="114" textAnchor="middle" fill="var(--muted)" fontSize="13">{mode.cmd.split(" ")[0]} (the program)</text>
      {sock.map((y, i) => (
        <g key={i}>
          <rect x="85" y={y - 15} width="170" height="30" rx="7" fill="var(--surface-2)" stroke={i === 2 ? "var(--danger)" : "var(--border-strong)"} />
          <text x="170" y={y + 5} textAnchor="middle" fill="var(--text)" fontSize="14" fontFamily="var(--font-mono, monospace)">{FD_NAMES[i]}</text>
        </g>
      ))}
      {[1, 2].map((fd) => {
        const from = fd === 1 ? 130 : 210, to = boxX(mode.to[fd]) + (outs.length === 1 ? (fd === 1 ? -20 : 20) : 0);
        return <path key={fd} d={`M${from} 240 C ${from} 270, ${to} 270, ${to} 298`} stroke={fd === 2 ? "var(--danger)" : "var(--accent)"} strokeWidth="2" fill="none" markerEnd="url(#fd-arrow-t)" />;
      })}
      {outs.map((e) => (
        <g key={e}>
          <rect x={boxX(e) - 75} y="300" width="150" height="44" rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" />
          <text x={boxX(e)} y="328" textAnchor="middle" fill="var(--text)" fontSize="15">{label(e)}</text>
        </g>
      ))}
    </svg>
  );
}

export function UnixCompare() {
  const rows = [
    ["History", "Started at Bell Labs in 1969, then split into BSD and System V families", "A Unix-like kernel started in 1991 by Linus Torvalds"],
    ["Kernel", "Several (macOS uses XNU, FreeBSD has its own)", "The Linux kernel, under the GPLv2 licence"],
    ["Licensing", "A mix of commercial and BSD-style licences", "Kernel under the GPL; the rest varies by package"],
    ["POSIX", "Many systems are officially certified as UNIX", "Very compatible in practice, but distributions are not certified"],
    ["Commands", "Often BSD versions of the tools (as on macOS)", "Usually GNU coreutils, with systemd"],
    ["Examples", "macOS, FreeBSD, AIX, Solaris", "Debian, RHEL, Ubuntu, Fedora, Arch"],
  ];
  return (
    <div className="diagram">
      <h3>Linux vs Unix</h3>
      <div className="stack">
        {rows.map((r) => (
          <div key={r[0]} className="grid-3">
            <strong>{r[0]}</strong>
            <span className="muted">{r[1]}</span>
            <span>{r[2]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
