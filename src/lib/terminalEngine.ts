import {
  asFileText,
  breToJs,
  fail,
  lines,
  makeExtras,
  own,
  stripTrailingNewline,
  writeFileAt,
  writeProblem,
  type Result,
  type Runner,
} from "./terminalExtras";
import { globToRegExp, parseLine, wordText, type Word } from "./terminalShell";

/** `owner` is the user and group shown by ls -l; anything the learner creates is theirs. */
export type Node =
  | { kind: "dir"; name: string; children: Record<string, Node>; mode: string; owner?: string }
  | { kind: "file"; name: string; content: string; mode: string; owner?: string; target?: string };

export interface TermState {
  cwd: string[];
  home: string[];
  env: Record<string, string>;
  /** Shell variables that have been assigned but not exported. */
  vars: Record<string, string>;
  /** Exit status of the last pipeline, for `$?`. */
  status: number;
  history: string[];
  fs: Node;
}

function dir(name: string, children: Node[] = [], mode = "drwxr-xr-x"): Node {
  const rec: Record<string, Node> = {};
  for (const c of children) rec[c.name] = c;
  return { kind: "dir", name, children: rec, mode };
}

function file(name: string, content: string, mode = "-rw-r--r--"): Node {
  return { kind: "file", name, content, mode };
}

/** Marks a subtree as installed by the system, so ls -l shows root as its owner. */
function system(node: Node): Node {
  node.owner = "root";
  if (node.kind === "dir") Object.values(node.children).forEach(system);
  return node;
}

export function initialFs(): Node {
  // Every command the sandbox runs from PATH has a program in /usr/bin, so
  // `which ls` and `ls -l /usr/bin/ls` agree. passwd is the classic setuid
  // example the permission lessons point at.
  const programs = [...SIMULATED, ...Object.keys(EXTRA)].filter((n) => !SHELL_ONLY.has(n));
  const bin = dir("usr", [
    dir("bin", [...programs.map((n) => file(n, "", "-rwxr-xr-x")), file("passwd", "", "-rwsr-xr-x")]),
    dir("local", [dir("bin")]),
  ]);

  const home = dir("home", [
    dir("student", [
      dir("Documents", [file("notes.txt", "Welcome to Linux BashBound.\nPractice safely in simulation mode.\n")]),
      dir("Downloads"),
      dir("projects", [file("readme.md", "# projects\n")]),
      file(".bashrc", "export PATH=/usr/local/bin:/usr/bin:/bin\n"),
    ]),
  ]);
  home.owner = "root";

  return dir("/", [
    home,
    system(
      dir("etc", [
        file("hostname", "bashbound\n"),
        file("os-release", 'NAME="Linux BashBound Lab"\nID=bashbound\n'),
        file("passwd", "root:x:0:0:root:/root:/bin/bash\nstudent:x:1000:1000:Student:/home/student:/bin/bash\n"),
      ]),
    ),
    system(dir("dev", [file("null", "", "crw-rw-rw-")])),
    // World-writable with the sticky bit, exactly as on a real host.
    system(dir("tmp", [], "drwxrwxrwt")),
    system(bin),
    system(dir("var", [dir("log", [file("syslog", "INFO boot complete\nERROR disk simulated\nINFO ok\n")])])),
  ]);
}

export function freshState(): TermState {
  return {
    cwd: ["home", "student"],
    home: ["home", "student"],
    env: {
      HOME: "/home/student",
      USER: "student",
      PATH: "/usr/local/bin:/usr/bin:/bin",
      PWD: "/home/student",
    },
    vars: {},
    status: 0,
    history: [],
    fs: initialFs(),
  };
}

/** What `$name` expands to. Unset variables expand to nothing, as in bash. */
function lookup(state: TermState, name: string): string {
  if (name === "?") return String(state.status);
  if (name === "$") return "2451"; // the shell's PID in the ps sample output
  if (name === "0") return "bash";
  if (name === "#") return "0";
  return state.env[name] ?? state.vars[name] ?? "";
}

/**
 * Finds the node at `path`, following symbolic links on the way. The last
 * component is followed too unless `follow` is false, which is what ls -l
 * and readlink-style callers want: the link itself.
 */
function walk(root: Node, path: string[], follow = true, hops = 0): Node | null {
  let n = root;
  for (let i = 0; i < path.length; i += 1) {
    if (n.kind !== "dir") return null;
    const next = own(n.children, path[i]);
    if (!next) return null;
    if (next.kind === "file" && next.target !== undefined && (follow || i < path.length - 1)) {
      // Too many levels of symbolic links, as the kernel calls it.
      if (hops >= 8) return null;
      const base = next.target.startsWith("/") ? [] : path.slice(0, i);
      const resolved: string[] = [];
      for (const seg of [...base, ...next.target.split("/"), ...path.slice(i + 1)]) {
        if (seg === "..") resolved.pop();
        else if (seg && seg !== ".") resolved.push(seg);
      }
      return walk(root, resolved, follow, hops + 1);
    }
    n = next;
  }
  return n;
}

function resolve(state: TermState, raw: string): string[] | null {
  if (!raw || raw === ".") return [...state.cwd];
  if (raw === "~" || raw.startsWith("~/")) {
    const rest = raw === "~" ? [] : raw.slice(2).split("/").filter(Boolean);
    return [...state.home, ...rest];
  }
  const parts = raw.split("/").filter((p, i) => !(p === "" && i !== 0));
  const abs = raw.startsWith("/");
  const out = abs ? [] : [...state.cwd];
  const segs = raw.startsWith("/") ? raw.split("/").filter(Boolean) : parts;
  for (const s of segs) {
    if (s === "." || s === "") continue;
    if (s === "..") {
      out.pop();
      continue;
    }
    out.push(s);
  }
  return out;
}

/** printf's backslash escapes: \n, \t, \\, \0NNN octal and the rest. */
function unbackslash(text: string) {
  const simple: Record<string, string> = { n: "\n", t: "\t", r: "\r", a: "\x07", b: "\b", f: "\f", v: "\v", "\\": "\\", '"': '"', "'": "'" };
  return text.replace(/\\(0[0-7]{0,3}|.)/g, (all, c: string) =>
    c[0] === "0" ? String.fromCharCode(parseInt(c, 8)) : (simple[c] ?? all),
  );
}

/**
 * The printf builtin: escapes in the format, then %s %d %i %f %c %x %o %%
 * with flags, width and precision. The format is reused until every
 * argument is consumed, which is what makes `printf '%s\n' a b c` print three
 * lines.
 */
function printf(format: string, args: string[]) {
  const spec = /%([-+ 0#]*)(\d*)(?:\.(\d+))?([sdifcxXo%])/g;
  const one = (rest: string[]) => {
    let used = 0;
    const text = unbackslash(format).replace(spec, (_m, flags: string, width: string, precision: string | undefined, conv: string) => {
      if (conv === "%") return "%";
      const arg = rest[used] ?? "";
      used += 1;
      let body: string;
      if (conv === "s") body = precision === undefined ? arg : arg.slice(0, Number(precision));
      else if (conv === "c") body = arg.slice(0, 1);
      else if (conv === "f") body = (Number(arg) || 0).toFixed(precision === undefined ? 6 : Number(precision));
      else {
        const n = Math.trunc(Number(arg) || 0);
        const base = conv === "x" || conv === "X" ? 16 : conv === "o" ? 8 : 10;
        body = Math.abs(n).toString(base);
        if (conv === "X") body = body.toUpperCase();
        if (n < 0) body = `-${body}`;
        else if (flags.includes("+")) body = `+${body}`;
      }
      const w = Number(width) || 0;
      if (flags.includes("-")) return body.padEnd(w);
      if (flags.includes("0") && conv !== "s" && conv !== "c") {
        const sign = /^[-+]/.test(body) ? body[0] : "";
        return sign + body.slice(sign.length).padStart(w - sign.length, "0");
      }
      return body.padStart(w);
    });
    return { text, used };
  };

  let { text, used } = one(args);
  let rest = args.slice(used);
  while (used > 0 && rest.length) {
    const more = one(rest);
    text += more.text;
    rest = rest.slice(more.used);
  }
  return text;
}

/** "-rwsr-xr-x" to its permission bits, special bits included. */
function modeBits(mode: string): number {
  let bits = 0;
  for (let i = 0; i < 9; i += 1) {
    // s and t stand in for x; their capitals mean the special bit without x.
    if (!"-ST".includes(mode[i + 1])) bits |= 1 << (8 - i);
  }
  if ("sS".includes(mode[3])) bits |= 0o4000;
  if ("sS".includes(mode[6])) bits |= 0o2000;
  if ("tT".includes(mode[9])) bits |= 0o1000;
  return bits;
}

/** Permission bits to the nine characters after the type in `ls -l`. */
function modeString(bits: number): string {
  const chars = [..."rwxrwxrwx"].map((c, i) => (bits & (1 << (8 - i)) ? c : "-"));
  const special = (i: number, bit: number, letter: string) => {
    if (bits & bit) chars[i] = chars[i] === "x" ? letter : letter.toUpperCase();
  };
  special(2, 0o4000, "s");
  special(5, 0o2000, "s");
  special(8, 0o1000, "t");
  return chars.join("");
}

/**
 * Applies a chmod mode — octal like 750 or 4755, or symbolic like u+x,go-w —
 * to `bits`. Returns null when the mode is not valid.
 */
function applyMode(bits: number, mode: string, isDir: boolean): number | null {
  if (/^[0-7]{1,5}$/.test(mode)) {
    const value = parseInt(mode, 8) & 0o7777;
    // GNU chmod keeps a directory's setuid and setgid bits under a numeric
    // mode unless a fifth digit says otherwise (00755).
    return isDir && mode.length < 5 ? value | (bits & 0o6000) : value;
  }

  const CLASS: Record<string, number> = { u: 0o4700, g: 0o2070, o: 0o1007, a: 0o7777 };
  let out = bits;
  for (const clause of mode.split(",")) {
    const m = /^([ugoa]*)([-+=])([rwxXst]*)$/.exec(clause);
    if (!m) return null;
    const [, who, op, perms] = m;
    // With no class named, the umask (022 here) limits what is granted.
    const scope = who ? [...who].reduce((acc, c) => acc | CLASS[c], 0) : 0o7777 & ~0o022;
    let want = 0;
    for (const p of perms) {
      if (p === "r") want |= 0o444;
      if (p === "w") want |= 0o222;
      if (p === "x" || (p === "X" && (isDir || out & 0o111))) want |= 0o111;
      if (p === "s") want |= 0o6000;
      if (p === "t") want |= 0o1000;
    }
    want &= scope;
    if (op === "+") out |= want;
    if (op === "-") out &= ~want;
    if (op === "=") out = (out & ~(who ? scope : 0o777)) | want;
  }
  return out;
}

/**
 * A stable inode number per node. Hard links share a node, so they share a
 * number — which is what `stat -c %i a b` is meant to show.
 */
const inodes = new WeakMap<Node, number>();
let nextInode = 1_048_589;
function inode(node: Node) {
  if (!inodes.has(node)) inodes.set(node, (nextInode += 7));
  return inodes.get(node)!;
}

/** How many directory entries point at `node`: names for a file, subdirectories plus 2 for a directory. */
function linkCount(root: Node, node: Node): number {
  if (node.kind === "dir") return 2 + Object.values(node.children).filter((c) => c.kind === "dir").length;
  let count = 0;
  const visit = (n: Node) => {
    if (n.kind !== "dir") return;
    for (const child of Object.values(n.children)) {
      if (child === node) count += 1;
      visit(child);
    }
  };
  visit(root);
  return Math.max(1, count);
}

function parentAndName(path: string[]) {
  if (!path.length) return { parent: [] as string[], name: "" };
  return { parent: path.slice(0, -1), name: path[path.length - 1] };
}

/** The \w of bash's prompt: the working directory with $HOME shown as ~. */
export function promptPath(state: TermState) {
  const inHome = state.home.every((p, i) => state.cwd[i] === p);
  if (inHome) return ["~", ...state.cwd.slice(state.home.length)].join("/");
  return "/" + state.cwd.join("/");
}

export const SIMULATED = [
  "help",
  "clear",
  "reset",
  "pwd",
  "whoami",
  "hostname",
  "uname",
  "id",
  "date",
  "env",
  "export",
  "unset",
  "history",
  "echo",
  "printf",
  "ls",
  "cd",
  "mkdir",
  "touch",
  "cat",
  "head",
  "tail",
  "wc",
  "grep",
  "rm",
  "cp",
  "mv",
  "chmod",
  "ln",
  "stat",
  "file",
  "type",
  "which",
  "man",
];

/** Commands bash runs itself rather than from PATH. */
const BUILTINS = new Set(["cd", "echo", "pwd", "printf", "export", "unset", "history", "type", "help"]);
/** Builtins with no program of the same name on disk, so `which` finds nothing. */
const SHELL_ONLY = new Set(["cd", "export", "unset", "history", "type", "help"]);

/** Whether the sandbox runs `name`, counting the filters in terminalExtras. */
function isSimulated(name: string) {
  return SIMULATED.includes(name) || Object.hasOwn(EXTRA, name);
}

/**
 * Runs one simple command (no pipes, no redirection).
 *
 * `argv` arrives already split and unquoted by the shell layer. `stdin` is the
 * previous stage's output when this command is part of a pipeline. Filters
 * fall back to it when given no file operand, which is what makes
 * `cat file | grep x` behave the way it does on a real shell.
 *
 * runCommand() below is the entry point; it handles the shell syntax and then
 * calls in here per stage.
 */
function runBuiltin(
  state: TermState,
  argv: string[],
  stdin = "",
): Result {
  if (!argv.length) return { output: "", state };
  const next: TermState = {
    ...state,
    env: { ...state.env },
    cwd: [...state.cwd],
    history: state.history,
  };
  const cmd = argv[0];
  const args = argv.slice(1);

  // An own-property check: a plain lookup also finds Object.prototype, so
  // typing `toString` or `constructor` ran it as a command and wrecked the
  // terminal state.
  if (Object.hasOwn(EXTRA, cmd)) return EXTRA[cmd](next, args, stdin);

  switch (cmd) {
    case "help":
      return {
        output: [
          "Simulation Mode: an in-browser lab. Nothing here runs on your machine.",
          "",
          "  Files     ls cd pwd mkdir touch cat head tail stat file cp mv rm ln chmod du tree find",
          "  Text      grep sed cut tr sort uniq wc nl tac tee seq basename dirname",
          "  System    whoami id uname hostname env export unset date history ps df free uptime type which man",
          "  Shell     help clear reset",
          "",
          "  Pipes     cat /var/log/syslog | grep ERROR | wc -l",
          "  Lists     cd /tmp; ls",
          "  Redirect  echo hi > out.txt   >> appends   < reads   2> errors   2>&1 both",
          "  Vars      echo $HOME    NAME=value    export NAME    echo $?",
          "  Globs     ls *.txt",
          "  Tab       completes commands and paths",
          "",
          "ps, df, free and uptime print fixed sample output. These are illustrations, not live readings.",
          "Control flow, command substitution and && are not simulated; the Bash module covers those.",
          "Destructive paths such as / are refused.",
        ].join("\n"),
        state: next,
      };
    case "clear":
      return { output: "__CLEAR__", state: next };
    case "reset":
      return { output: "Environment reset.", state: freshState() };
    case "pwd":
      next.env.PWD = "/" + next.cwd.join("/");
      return { output: next.env.PWD || "/", state: next };
    case "whoami":
      return { output: next.env.USER, state: next };
    case "hostname":
      return { output: "bashbound", state: next };
    case "uname": {
      // Fields always print in this order, whichever flags pick them.
      const fields: [string, string][] = [
        ["s", "Linux"],
        ["n", "bashbound"],
        ["r", "6.8.0-lab"],
        ["v", "#1 SMP PREEMPT_DYNAMIC"],
        ["m", "x86_64"],
        ["o", "GNU/Linux"],
      ];
      const flags = args.join("").replace(/-/g, "");
      const bad = [...flags].find((c) => !"snrvmoa".includes(c));
      if (bad) return fail(next, `uname: invalid option -- '${bad}'`);
      const picked = flags.includes("a") ? fields : fields.filter(([c]) => flags.includes(c));
      return { output: (picked.length ? picked : fields.slice(0, 1)).map(([, v]) => v).join(" "), state: next };
    }
    case "id": {
      const flags = args.join("").replace(/-/g, "");
      const name = flags.includes("n");
      if (flags.includes("u")) return { output: name ? "student" : "1000", state: next };
      if (flags.includes("g")) return { output: name ? "student" : "1000", state: next };
      if (flags.includes("G")) return { output: name ? "student" : "1000", state: next };
      return { output: "uid=1000(student) gid=1000(student) groups=1000(student)", state: next };
    }
    case "date":
      return { output: new Date().toUTCString(), state: next };
    case "env":
      return {
        output: Object.entries(next.env)
          .map(([k, v]) => `${k}=${v}`)
          .join("\n"),
        state: next,
      };
    case "history":
      return {
        output: next.history.map((h, i) => `${String(i + 1).padStart(4, " ")}  ${h}`).join("\n"),
        state: next,
      };
    case "echo": {
      // bash's echo takes -n, -e and -E only as leading words made of those letters.
      let words = args;
      let escapes = false;
      while (words.length && /^-[neE]+$/.test(words[0])) {
        if (words[0].includes("e")) escapes = true;
        if (words[0].includes("E")) escapes = false;
        words = words.slice(1);
      }
      const text = words.join(" ");
      return { output: escapes ? unbackslash(text) : text, state: next };
    }
    case "ls": {
      const flags = args.filter((a) => /^-[a-zA-Z1]+$/.test(a)).join("");
      const long = flags.includes("l");
      const all = flags.includes("a");
      // Dotfiles are hidden unless -a (or -A, which leaves out . and ..).
      const hidden = all || flags.includes("A");
      // -d lists a directory itself rather than what is inside it.
      const asEntry = flags.includes("d");
      // Every non-flag word is an operand. A glob expands to many of them, so
      // listing only the first would drop most of the match.
      const targets = args.filter((a) => !a.startsWith("-"));
      const operands = targets.length ? targets : ["."];

      const describe = (name: string, node: Node) => {
        if (!long) return name;
        const owner = node.owner ?? next.env.USER;
        const link = node.kind === "file" ? node.target : undefined;
        const size = link ?? (node.kind === "file" ? node.content : null);
        return `${node.mode}  ${owner} ${owner}  ${size === null ? 4096 : size.length}  ${name}${link === undefined ? "" : ` -> ${link}`}`;
      };

      const blocks: string[] = [];
      const errors: string[] = [];
      const loose: string[] = [];

      for (const target of operands) {
        const path = resolve(next, target);
        // ls -l and ls -d describe a symlink itself; plain ls follows it.
        const node = path ? walk(next.fs, path, !long && !asEntry) : null;
        if (!node) {
          errors.push(`ls: cannot access '${target}': No such file or directory`);
          continue;
        }
        if (node.kind === "file" || asEntry) {
          loose.push(describe(target, node));
          continue;
        }

        const names = Object.keys(node.children)
          .filter((n) => hidden || !n.startsWith("."))
          .sort();
        if (flags.includes("r")) names.reverse();
        const shown = all ? [".", "..", ...names] : names;
        const parent = walk(next.fs, (path ?? []).slice(0, -1)) ?? node;
        const rows = shown.map((name) =>
          describe(name, name === "." ? node : name === ".." ? parent : node.children[name]),
        );
        const body = long || flags.includes("1") ? rows.join("\n") : rows.join("  ");
        // Only label directories when more than one thing is being listed.
        blocks.push(operands.length > 1 ? `${target}:\n${body}` : body);
      }

      const parts = [...(loose.length ? [long || flags.includes("1") ? loose.join("\n") : loose.join("  ")] : []), ...blocks];
      return {
        output: parts.join("\n\n"),
        error: errors.length ? errors.join("\n") : undefined,
        status: errors.length ? 2 : 0,
        state: next,
      };
    }
    case "cd": {
      if (args.length > 1) return fail(next, "bash: cd: too many arguments");
      // `cd -` goes back to $OLDPWD and, as in bash, prints where it landed.
      const back = args[0] === "-";
      if (back && !next.env.OLDPWD) return fail(next, "bash: cd: OLDPWD not set");
      const dest = back ? next.env.OLDPWD : (args[0] ?? next.env.HOME ?? "/");
      const path = resolve(next, dest) ?? [];
      const node = walk(next.fs, path);
      if (!node) return fail(next, `bash: cd: ${dest}: No such file or directory`);
      if (node.kind !== "dir") return fail(next, `bash: cd: ${dest}: Not a directory`);
      next.env.OLDPWD = "/" + next.cwd.join("/");
      next.cwd = path;
      next.env.PWD = "/" + path.join("/");
      return { output: back ? next.env.PWD : "", state: next };
    }
    case "mkdir": {
      const pflag = args.some((a) => /^-[a-z]*p/.test(a)) || args.includes("--parents");
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return fail(next, "mkdir: missing operand");
      const errors: string[] = [];
      for (const name of names) {
        const path = resolve(next, name) ?? [];
        // With -p every missing level is made and an existing directory is
        // fine; without it only the last level is, and it must be new.
        let cur: Node = next.fs;
        let problem = "";
        for (let i = 0; i < path.length && !problem; i += 1) {
          if (cur.kind !== "dir") problem = "Not a directory";
          else {
            const child = own(cur.children, path[i]);
            const last = i === path.length - 1;
            if (!child) {
              if (last || pflag) cur.children[path[i]] = dir(path[i]);
              else problem = "No such file or directory";
            } else if (last && (!pflag || child.kind !== "dir")) {
              problem = "File exists";
            }
            if (!problem) cur = cur.children[path[i]];
          }
        }
        if (!path.length && !pflag) problem = "File exists";
        if (problem) errors.push(`mkdir: cannot create directory '${name}': ${problem}`);
      }
      return errors.length ? fail(next, errors.join("\n")) : { output: "", state: next };
    }
    case "touch": {
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return fail(next, "touch: missing file operand");
      const errors: string[] = [];
      for (const name of names) {
        const path = resolve(next, name) ?? [];
        // Touching something that exists, / included, changes nothing here.
        if (walk(next.fs, path)) continue;
        const { parent, name: base } = parentAndName(path);
        const parentNode = walk(next.fs, parent);
        if (!parentNode || parentNode.kind !== "dir") {
          errors.push(`touch: cannot touch '${name}': ${parentNode ? "Not a directory" : "No such file or directory"}`);
          continue;
        }
        parentNode.children[base] = file(base, "");
      }
      return errors.length ? fail(next, errors.join("\n")) : { output: "", state: next };
    }
    case "cat": {
      const read = readInput(next, args, stdin);
      if (read.error) return fail(next, `cat: ${read.error}`);
      return { output: read.text, state: next };
    }
    case "head":
    case "tail": {
      // -n N, -nN and -N. `tail -n +N` starts at line N; `head -n -N` drops
      // the last N. -f is accepted and prints the current contents.
      let spec = "10";
      const files: string[] = [];
      for (let i = 0; i < args.length; i += 1) {
        const a = args[i];
        if (a === "-n" || a === "--lines") spec = args[(i += 1)] ?? "";
        else if (/^-n.+/.test(a)) spec = a.slice(2);
        else if (/^-\d+$/.test(a)) spec = a.slice(1);
        else if (["-f", "-F", "-q", "-v"].includes(a)) continue;
        else if (a.startsWith("-") && a !== "-") return fail(next, `${cmd}: invalid option -- '${a.slice(1)}'`);
        else files.push(a);
      }
      if (!/^[+-]?\d+$/.test(spec)) return fail(next, `${cmd}: invalid number of lines: '${spec}'`);
      const count = Math.abs(Number(spec));

      const take = (text: string) => {
        const all = lines(text);
        if (cmd === "head") return spec.startsWith("-") ? all.slice(0, Math.max(0, all.length - count)) : all.slice(0, count);
        if (spec.startsWith("+")) return all.slice(Math.max(0, count - 1));
        return count === 0 ? [] : all.slice(-count);
      };

      if (files.length < 2) {
        const read = readInput(next, files, stdin);
        if (read.error) return fail(next, `${cmd}: cannot open '${files[0]}' for reading: ${read.error.split(": ").pop()}`);
        return { output: take(read.text).join("\n"), state: next };
      }
      // Several files each get a ==> name <== header, as in coreutils.
      const blocks: string[] = [];
      const errors: string[] = [];
      for (const name of files) {
        const read = readInput(next, [name], "");
        if (read.error) errors.push(`${cmd}: cannot open '${name}' for reading: ${read.error.split(": ").pop()}`);
        else blocks.push([`==> ${name} <==`, ...take(read.text)].join("\n"));
      }
      return { output: blocks.join("\n\n"), error: errors.join("\n") || undefined, status: errors.length ? 1 : 0, state: next };
    }
    case "wc": {
      const flags = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join("");
      const files = args.filter((a) => !/^-[a-zA-Z]+$/.test(a));
      // Columns always come in the order lines, words, chars, bytes,
      // whichever flags select them; no flags means -lwc.
      const columns = [..."lwmc"].filter((c) => flags.includes(c));
      if (!columns.length) columns.push("l", "w", "c");

      const count = (text: string) => {
        // Piped output arrives without its final newline; a file keeps it.
        const whole = asFileText(text);
        const values: Record<string, number> = {
          l: lines(text).length,
          w: text.trim() ? text.trim().split(/\s+/).length : 0,
          m: [...whole].length,
          c: new TextEncoder().encode(whole).length,
        };
        return columns.map((c) => values[c]);
      };

      const rows: { counts: number[]; label: string }[] = [];
      const errors: string[] = [];
      let fileBytes = 0;
      if (!files.length) rows.push({ counts: count(stdin), label: "" });
      for (const name of files) {
        const read = readInput(next, [name], "");
        if (read.error) errors.push(`wc: ${read.error}`);
        else {
          rows.push({ counts: count(read.text), label: name });
          fileBytes += new TextEncoder().encode(read.text).length;
        }
      }
      if (files.length > 1) {
        rows.push({ counts: columns.map((_, i) => rows.reduce((sum, r) => sum + r.counts[i], 0)), label: "total" });
      }

      // GNU pads every column to one width: none for a lone number from one
      // input, otherwise the digits in the files' total size, and at least
      // seven when reading a pipe.
      const width =
        rows.length === 1 && columns.length === 1 ? 1 : Math.max(files.length ? 1 : 7, String(fileBytes).length);
      const output = rows
        .map((r) => [...r.counts.map((n) => String(n).padStart(width)), ...(r.label ? [r.label] : [])].join(" "))
        .join("\n");
      return { output, error: errors.join("\n") || undefined, status: errors.length ? 1 : 0, state: next };
    }
    case "grep": {
      const opts = new Set<string>();
      const patterns: string[] = [];
      const operands: string[] = [];
      for (let i = 0; i < args.length; i += 1) {
        const a = args[i];
        if (a === "-e") patterns.push(args[(i += 1)] ?? "");
        else if (/^-[a-zA-Z]+$/.test(a)) for (const c of a.slice(1)) opts.add(c);
        else if (a.startsWith("--")) return fail(next, `grep: option '${a}' is not simulated here`, 2);
        else operands.push(a);
      }
      const unsupported = [...opts].find((c) => !"ivncEFwxolLhHqsrR".includes(c));
      if (unsupported) return fail(next, `grep: -${unsupported} is not simulated here`, 2);
      if (!patterns.length) {
        if (!operands.length) return fail(next, "Usage: grep [OPTION]... PATTERNS [FILE]...", 2);
        patterns.push(operands.shift()!);
      }

      // Basic regular expressions unless -E, fixed strings with -F.
      const source = patterns
        .map((p) => (opts.has("F") ? p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : opts.has("E") ? p : breToJs(p)))
        .map((p) => (opts.has("x") ? `^(?:${p})$` : opts.has("w") ? `(?<!\\w)(?:${p})(?!\\w)` : p))
        .join("|");
      let re: RegExp;
      try {
        re = new RegExp(source, `g${opts.has("i") ? "i" : ""}`);
      } catch {
        return fail(next, "grep: Invalid regular expression", 2);
      }

      // Each operand becomes one or more named inputs; -r walks directories.
      const recursive = opts.has("r") || opts.has("R");
      const errors: string[] = [];
      const inputs: { name: string; text: string }[] = [];
      const collect = (name: string, node: Node) => {
        if (node.kind === "file") inputs.push({ name, text: node.content });
        else if (!recursive) errors.push(`grep: ${name}: Is a directory`);
        else for (const key of Object.keys(node.children).sort()) collect(`${name.replace(/\/$/, "")}/${key}`, node.children[key]);
      };
      if (!operands.length && recursive) operands.push(".");
      for (const name of operands) {
        const node = walk(next.fs, resolve(next, name) ?? []);
        if (node) collect(name, node);
        else errors.push(`grep: ${name}: No such file or directory`);
      }
      if (!operands.length) inputs.push({ name: "(standard input)", text: stdin });

      const label = opts.has("H") || (!opts.has("h") && (operands.length > 1 || recursive));
      const out: string[] = [];
      let matched = false;
      for (const { name, text } of inputs) {
        const prefix = label ? `${name}:` : "";
        let count = 0;
        lines(text).forEach((line, i) => {
          re.lastIndex = 0;
          if (re.test(line) === opts.has("v")) return;
          count += 1;
          if (opts.has("c") || opts.has("l") || opts.has("L") || opts.has("q")) return;
          const where = `${prefix}${opts.has("n") ? `${i + 1}:` : ""}`;
          if (opts.has("o") && !opts.has("v")) {
            // matchAll starts from lastIndex, which test() just moved.
            re.lastIndex = 0;
            for (const m of line.matchAll(re)) if (m[0]) out.push(`${where}${m[0]}`);
          } else {
            out.push(`${where}${line}`);
          }
        });
        if (count) matched = true;
        if (opts.has("c")) out.push(`${prefix}${count}`);
        if (opts.has("l") && count) out.push(name);
        if (opts.has("L") && !count) out.push(name);
      }

      // 0 on a match, 1 on none, 2 on trouble — how scripts test grep.
      const status = errors.length && !(opts.has("q") && matched) ? 2 : matched ? 0 : 1;
      return {
        output: opts.has("q") ? "" : out.join("\n"),
        error: errors.length && !opts.has("s") ? errors.join("\n") : undefined,
        status,
        state: next,
      };
    }
    case "rm": {
      const flags = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join("");
      const rec = /[rR]/.test(flags) || args.includes("--recursive");
      const force = flags.includes("f") || args.includes("--force");
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return force ? { output: "", state: next } : fail(next, "rm: missing operand");

      // Checked on the resolved path, not the spelling: ~, /home/student/,
      // and ../.. from inside home all name the same protected directory.
      const errors: string[] = [];
      for (const name of names) {
        const path = resolve(next, name) ?? [];
        const last = name.split("/").filter(Boolean).pop();
        if (last === "." || last === "..") {
          errors.push(`rm: refusing to remove '.' or '..' directory: skipping '${name}'`);
          continue;
        }
        if (!path.length) {
          errors.push(
            rec
              ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe"
              : "rm: cannot remove '/': Is a directory",
          );
          continue;
        }
        if (path.length <= next.home.length && path.every((p, i) => p === next.home[i])) {
          errors.push(`rm: refusing to remove '${name}' in Simulation Mode: it holds the lab's home directory`);
          continue;
        }
        const { parent, name: base } = parentAndName(path);
        const parentNode = walk(next.fs, parent);
        const target = parentNode?.kind === "dir" ? own(parentNode.children, base) : undefined;
        if (!parentNode || parentNode.kind !== "dir" || !target) {
          if (!force) errors.push(`rm: cannot remove '${name}': No such file or directory`);
          continue;
        }
        if (target.kind === "dir" && !rec) {
          errors.push(`rm: cannot remove '${name}': Is a directory`);
          continue;
        }
        delete parentNode.children[base];
      }
      return errors.length ? fail(next, errors.join("\n")) : { output: "", state: next };
    }
    case "cp":
    case "mv": {
      const flags = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join("");
      const recursive = cmd === "mv" || /[rRa]/.test(flags) || args.includes("--recursive");
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return fail(next, `${cmd}: missing file operand`);
      if (names.length < 2) return fail(next, `${cmd}: missing destination file operand after '${names[0]}'`);

      const destName = names[names.length - 1];
      const destPath = resolve(next, destName) ?? [];
      const intoDir = walk(next.fs, destPath)?.kind === "dir";
      const sources = names.slice(0, -1);
      if (sources.length > 1 && !intoDir) return fail(next, `${cmd}: target '${destName}' is not a directory`);

      const errors: string[] = [];
      for (const srcName of sources) {
        const srcPath = resolve(next, srcName) ?? [];
        // mv moves a symlink itself; cp copies what it points at.
        const srcNode = walk(next.fs, srcPath, cmd === "cp");
        if (!srcNode) {
          errors.push(`${cmd}: cannot stat '${srcName}': No such file or directory`);
          continue;
        }
        if (srcNode.kind === "dir" && !recursive) {
          errors.push(`cp: -r not specified; omitting directory '${srcName}'`);
          continue;
        }
        const base = srcPath[srcPath.length - 1] ?? "";
        const target = intoDir ? [...destPath, base] : destPath;
        const shown = intoDir ? `${destName.replace(/\/+$/, "")}/${base}` : destName;
        const src = srcPath.join("/");

        if (cmd === "mv" && srcPath.length <= next.home.length && srcPath.every((p, i) => p === next.home[i])) {
          errors.push(`mv: refusing to move '${srcName}' in Simulation Mode: it holds the lab's home directory`);
          continue;
        }
        // Without these two checks mv deleted the file it had just "moved"
        // onto itself, and moving a directory into itself lost it entirely.
        if (target.join("/") === src) {
          errors.push(`${cmd}: '${srcName}' and '${shown}' are the same file`);
          continue;
        }
        if (srcNode.kind === "dir" && target.join("/").startsWith(`${src}/`)) {
          errors.push(`${cmd}: cannot ${cmd === "mv" ? "move" : "copy"} '${srcName}' to a subdirectory of itself, '${shown}'`);
          continue;
        }

        const { parent, name } = parentAndName(target);
        const parentNode = walk(next.fs, parent);
        if (!parentNode || parentNode.kind !== "dir") {
          errors.push(
            cmd === "mv"
              ? `mv: cannot move '${srcName}' to '${shown}': No such file or directory`
              : `cp: cannot create regular file '${shown}': No such file or directory`,
          );
          continue;
        }
        if (own(parentNode.children, name)?.kind === "dir" && srcNode.kind !== "dir") {
          errors.push(`${cmd}: cannot overwrite directory '${shown}' with non-directory`);
          continue;
        }

        // mv keeps the very same node (its owner, and any hard links to it);
        // cp makes a new one that belongs to whoever made it.
        const placed = cmd === "mv" ? srcNode : structuredClone(srcNode);
        if (cmd === "cp") {
          const mine = (n: Node) => {
            delete n.owner;
            if (n.kind === "dir") Object.values(n.children).forEach(mine);
          };
          placed.name = name;
          mine(placed);
        }
        parentNode.children[name] = placed;
        if (cmd === "mv") {
          const from = parentAndName(srcPath);
          const fromNode = walk(next.fs, from.parent);
          if (fromNode?.kind === "dir") delete fromNode.children[from.name];
        }
      }
      return errors.length ? fail(next, errors.join("\n")) : { output: "", state: next };
    }
    case "printf":
      if (!args.length) return fail(next, "printf: usage: printf [-v var] format [arguments]", 2);
      return { output: printf(args[0], args.slice(1)), state: next };
    case "export": {
      if (!args.length) {
        return {
          output: Object.entries(next.env)
            .map(([k, v]) => `declare -x ${k}="${v}"`)
            .join("\n"),
          state: next,
        };
      }
      next.vars = { ...next.vars };
      for (const a of args) {
        const eq = a.indexOf("=");
        const key = eq === -1 ? a : a.slice(0, eq);
        // `export NAME` promotes an existing shell variable to the environment.
        const value = eq === -1 ? next.vars[key] : a.slice(eq + 1);
        delete next.vars[key];
        if (value !== undefined) next.env[key] = value;
      }
      return { output: "", state: next };
    }
    case "unset": {
      next.vars = { ...next.vars };
      for (const a of args) {
        delete next.env[a];
        delete next.vars[a];
      }
      return { output: "", state: next };
    }
    case "type":
    case "which": {
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return cmd === "type" ? { output: "", state: next } : fail(next, "", 1);
      const found: string[] = [];
      const missing: string[] = [];
      for (const name of names) {
        const builtin = BUILTINS.has(name);
        const external = isSimulated(name) && !SHELL_ONLY.has(name);
        if (cmd === "type") {
          if (builtin) found.push(`${name} is a shell builtin`);
          else if (external) found.push(`${name} is /usr/bin/${name}`);
          else missing.push(`bash: type: ${name}: not found`);
        } else if (external) {
          found.push(`/usr/bin/${name}`);
        } else {
          // which only searches PATH, so a builtin such as cd has no answer.
          missing.push("");
        }
      }
      const error = missing.filter(Boolean).join("\n");
      return { output: found.join("\n"), error: error || undefined, status: missing.length ? 1 : 0, state: next };
    }
    case "stat": {
      // -c FORMAT (or --format=FORMAT) takes a value; everything else that
      // is not an option is a file.
      let format: string | null = null;
      const names: string[] = [];
      for (let i = 0; i < args.length; i += 1) {
        if (args[i] === "-c") format = args[(i += 1)] ?? "";
        else if (args[i].startsWith("--format=")) format = args[i].slice(9);
        else if (!args[i].startsWith("-")) names.push(args[i]);
      }
      if (!names.length) return fail(next, "stat: missing operand");

      const out: string[] = [];
      const errors: string[] = [];
      for (const name of names) {
        const node = walk(next.fs, resolve(next, name) ?? [], false);
        if (!node) {
          errors.push(`stat: cannot statx '${name}': No such file or directory`);
          continue;
        }
        const size = node.kind === "file" ? (node.target ?? node.content).length : 4096;
        const type = node.kind === "dir" ? "directory" : node.target !== undefined ? "symbolic link" : node.mode[0] === "c" ? "character special file" : size ? "regular file" : "regular empty file";
        const octal = modeBits(node.mode).toString(8).padStart(4, "0");
        const owner = node.owner ?? next.env.USER;
        const uid = owner === "root" ? 0 : 1000;
        const fields: Record<string, string> = {
          n: name,
          s: String(size),
          F: type,
          A: node.mode,
          a: modeBits(node.mode).toString(8),
          U: owner,
          G: owner,
          u: String(uid),
          g: String(uid),
          i: String(inode(node)),
          h: String(linkCount(next.fs, node)),
        };
        if (format !== null) {
          out.push(format.replace(/%(.)/g, (all, c: string) => (c === "%" ? "%" : (fields[c] ?? all))));
        } else {
          out.push(
            [
              `  File: ${name}${node.kind === "file" && node.target !== undefined ? ` -> ${node.target}` : ""}`,
              `  Size: ${String(size).padEnd(10)}\tBlocks: ${String(Math.ceil(size / 4096) * 8).padEnd(10)} IO Block: 4096   ${type}`,
              `Inode: ${fields.i}      Links: ${fields.h}`,
              `Access: (${octal}/${node.mode})  Uid: (${String(uid).padStart(5)}/${owner.padStart(8)})   Gid: (${String(uid).padStart(5)}/${owner.padStart(8)})`,
            ].join("\n"),
          );
        }
      }
      return { output: out.join("\n"), error: errors.join("\n") || undefined, status: errors.length ? 1 : 0, state: next };
    }
    case "file": {
      const name = args[0];
      if (!name) return fail(next, "file: missing operand");
      const node = walk(next.fs, resolve(next, name)!);
      // file reports problems on stdout and still exits 0.
      if (!node) return { output: `${name}: cannot open \`${name}' (No such file or directory)`, state: next };
      if (node.kind === "dir") return { output: `${name}: directory`, state: next };
      if (node.mode.startsWith("c")) return { output: `${name}: character special (1/3)`, state: next };
      // The programs in /usr/bin are stand-ins with no bytes of their own.
      if (!node.content && node.owner === "root" && node.mode[3] !== "-") return { output: `${name}: ELF 64-bit LSB pie executable, x86-64, dynamically linked`, state: next };
      return { output: `${name}: ${node.content ? "ASCII text" : "empty"}`, state: next };
    }
    case "chmod": {
      // -x is a mode, not an option, so only the real options are set aside.
      const operands = args.filter((a) => !["-R", "-v", "-c", "-f", "--recursive"].includes(a));
      const recursive = args.includes("-R") || args.includes("--recursive");
      const [mode, ...names] = operands;
      if (!mode) return fail(next, "chmod: missing operand");
      if (!names.length) return fail(next, `chmod: missing operand after '${mode}'`);
      if (applyMode(0, mode, false) === null) return fail(next, `chmod: invalid mode: '${mode}'`);

      const errors: string[] = [];
      const visit = (node: Node) => {
        node.mode = node.mode[0] + modeString(applyMode(modeBits(node.mode), mode, node.kind === "dir")!);
        if (recursive && node.kind === "dir") Object.values(node.children).forEach(visit);
      };
      for (const name of names) {
        const node = walk(next.fs, resolve(next, name) ?? []);
        if (node) visit(node);
        else errors.push(`chmod: cannot access '${name}': No such file or directory`);
      }
      return errors.length ? fail(next, errors.join("\n")) : { output: "", state: next };
    }
    case "ln": {
      const flags = args.filter((a) => /^-[a-zA-Z]+$/.test(a)).join("");
      const sym = flags.includes("s");
      const kind = sym ? "symbolic" : "hard";
      const names = args.filter((a) => !a.startsWith("-"));
      if (!names.length) return fail(next, "ln: missing file operand");
      const target = names[0];
      const targetBase = target.split("/").filter(Boolean).pop() ?? target;

      // With one operand the link goes in the current directory; a
      // directory as the second operand gets the link inside it.
      let shown = names[1] ?? targetBase;
      let destPath = resolve(next, shown) ?? [];
      if (walk(next.fs, destPath)?.kind === "dir") {
        destPath = [...destPath, targetBase];
        shown = `${shown.replace(/\/+$/, "")}/${targetBase}`;
      }
      const { parent, name } = parentAndName(destPath);
      const dirNode = walk(next.fs, parent);
      if (!dirNode || dirNode.kind !== "dir") {
        return fail(next, `ln: failed to create ${kind} link '${shown}': No such file or directory`);
      }
      if (own(dirNode.children, name) && !flags.includes("f")) {
        return fail(next, `ln: failed to create ${kind} link '${shown}': File exists`);
      }

      if (sym) {
        // A symlink stores the path as written; it may dangle.
        dirNode.children[name] = { kind: "file", name, content: "", mode: "lrwxrwxrwx", target };
        return { output: "", state: next };
      }
      const source = walk(next.fs, resolve(next, target) ?? []);
      if (!source) return fail(next, `ln: failed to access '${target}': No such file or directory`);
      if (source.kind === "dir") return fail(next, `ln: ${target}: hard link not allowed for directory`);
      // A hard link is a second name for the same node, so a change made
      // through either name shows through the other.
      dirNode.children[name] = source;
      return { output: "", state: next };
    }
    case "man": {
      // Skip a section such as 2 or 1p: `man 1p printf` is about printf.
      const name = args.find((a) => !/^\d\w*$/.test(a) && !a.startsWith("-"));
      if (!name) return fail(next, "What manual page do you want?");
      if (isSimulated(name)) {
        return { output: `${name.toUpperCase()}(1)  Simulation Mode\n\nTYPE help FOR THE LAB COMMAND LIST.\nOn a real host run: man ${name}`, state: next };
      }
      return fail(next, `No simulated man page for ${name}. Open the Commands explorer in this site.`, 16);
    }
    default:
      // 127 is bash's "command not found".
      return fail(next, `bash: ${cmd}: command not simulated. Type help. Simulation Mode never executes host commands.`, 127);
  }
}

/* ==========================================================================
   Shell layer: pipes, redirection, globbing, completion.
   ========================================================================== */

/**
 * Reads a filter's input: the named files if any were given, otherwise the
 * piped stdin. This is what makes `grep x file` and `cat file | grep x` agree.
 */
function readInput(state: TermState, files: string[], stdin: string): { text: string; error?: string } {
  if (!files.length) return { text: stdin };
  let text = "";
  for (const name of files) {
    const node = walk(state.fs, resolve(state, name) ?? []);
    if (!node) return { text: "", error: `${name}: No such file or directory` };
    if (node.kind !== "file") return { text: "", error: `${name}: Is a directory` };
    text += node.content;
  }
  return { text };
}

const EXTRA: Record<string, Runner> = makeExtras({ walk, resolve, readInput });

/**
 * Turns parsed words into argv: variables are filled in, then unquoted `*`
 * and `?` expand against the filesystem, leaving non-matching words alone. A
 * quoted pattern reaches the command as typed, which is what
 * `find . -name '*.txt'` depends on. An unquoted variable that expands to
 * nothing disappears, as it does in bash.
 */
function expandWords(state: TermState, args: Word[]): string[] {
  return args.flatMap((w) => {
    const word = wordText(w, (name) => lookup(state, name));
    if (!word && !w.quoted) return [];
    if (!w.glob) return [word];
    const slash = word.lastIndexOf("/");
    const dirPart = slash === -1 ? "." : word.slice(0, slash) || "/";
    const basePart = slash === -1 ? word : word.slice(slash + 1);
    const node = walk(state.fs, resolve(state, dirPart) ?? []);
    if (!node || node.kind !== "dir") return [word];
    const re = globToRegExp(basePart);
    const hits = Object.keys(node.children)
      .filter((n) => re.test(n) && (basePart.startsWith(".") || !n.startsWith(".")))
      .sort()
      .map((n) => (slash === -1 ? n : `${word.slice(0, slash)}/${n}`));
    return hits.length ? hits : [word];
  });
}

/**
 * The sandbox entry point: parses one command line, runs each pipeline stage
 * in turn, and applies redirection. Returns the text to print plus the new
 * filesystem and shell state.
 */
export function runCommand(state: TermState, line: string): { output: string; state: TermState } {
  const trimmed = line.trim();
  if (!trimmed) return { output: "", state };

  const recorded: TermState = { ...state, history: [...state.history, trimmed] };

  const parsed = parseLine(trimmed);
  if (parsed.error) return { output: parsed.error, state: { ...recorded, status: 2 } };

  let current = recorded;
  const printed: string[] = [];

  for (const pipeline of parsed.pipelines) {
    let output = "";
    let status = 0;

    for (const stage of pipeline) {
      const expand = (w: Word) => wordText(w, (n) => lookup(current, n));

      // NAME=value words before the command. On their own they set shell
      // variables; in front of a command they would only reach that
      // command's environment, which nothing in the sandbox reads.
      const assignments: [string, string][] = [];
      let start = 0;
      for (; start < stage.words.length; start += 1) {
        const head = stage.words[start].parts[0];
        const m = typeof head === "string" ? /^([A-Za-z_][A-Za-z0-9_]*)=/.exec(head) : null;
        if (!m) break;
        const value = expand(stage.words[start]).slice(m[0].length);
        assignments.push([m[1], value]);
      }
      if (start === stage.words.length) {
        const env = { ...current.env };
        const vars = { ...current.vars };
        for (const [key, value] of assignments) {
          if (key in env) env[key] = value;
          else vars[key] = value;
        }
        current = { ...current, env, vars };
        output = "";
        status = 0;
        continue;
      }

      // Redirections are set up before the command runs, left to right, so
      // `> out 2>&1` and `2>&1 > out` differ exactly as they do in bash. A
      // sink is the pipe (or terminal) for stdout, the terminal for stderr,
      // or a file path.
      type Sink = "stdout" | "stderr" | string[];
      let out: Sink = "stdout";
      let err: Sink = "stderr";
      let stdin = output;
      let broken = "";
      for (const r of stage.redirects) {
        if ("dup" in r) {
          if (r.fd === 2) err = out;
          else out = err;
          continue;
        }
        const name = expand(r.target);
        const path = resolve(current, name) ?? [];
        if (r.fd === 0) {
          const node = walk(current.fs, path);
          if (!node || node.kind !== "file") {
            broken = `bash: ${name}: ${node ? "Is a directory" : "No such file or directory"}`;
            break;
          }
          stdin = node.content;
          continue;
        }
        // `> Documents` must not replace the directory, and a missing parent
        // is an error, not a silent no-op.
        const problem = path.join("/") === "dev/null" ? null : writeProblem(current.fs, path, walk);
        if (problem) {
          broken = `bash: ${name}: ${problem}`;
          break;
        }
        current = { ...current, fs: writeFileAt(current.fs, path, "", r.append, walk) };
        if (r.fd !== 2) out = path;
        if (r.fd !== 1) err = path;
      }
      if (broken) {
        printed.push(broken);
        output = "";
        status = 1;
        continue;
      }

      const result = runBuiltin(current, expandWords(current, stage.words.slice(start)), stdin);

      // clear and reset are whole-terminal actions; they end the line.
      if (result.output === "__CLEAR__") return result;

      current = result.state;
      status = result.status ?? 0;

      // Errors print as they happen and never travel down a pipe or into a
      // file unless 2> or 2>&1 sends them there.
      let piped = "";
      const send = (sink: Sink, text: string) => {
        if (!text) return;
        if (sink === "stdout") piped = piped ? `${piped}\n${text}` : text;
        else if (sink === "stderr") printed.push(stripTrailingNewline(text));
        else current = { ...current, fs: writeFileAt(current.fs, sink, asFileText(text), true, walk) };
      };
      send(err, result.error ?? "");
      send(out, result.output);
      output = piped;
    }

    // A file's own trailing newline is the end of its last line, not a blank
    // line before the next command's output.
    if (output) printed.push(stripTrailingNewline(output));
    current = { ...current, status };
  }

  return { output: printed.join("\n"), state: current };
}

/**
 * Tab completion: command names for the first word, filesystem entries after.
 * Returns the candidates so the component can decide whether to complete or
 * list them.
 */
export function completionsFor(state: TermState, line: string): string[] {
  const parts = line.split(/\s+/);
  const word = parts[parts.length - 1] ?? "";

  if (parts.length <= 1) {
    return [...new Set([...SIMULATED, ...Object.keys(EXTRA)])].filter((n) => n.startsWith(word)).sort();
  }

  const slash = word.lastIndexOf("/");
  const dirPart = slash === -1 ? "." : word.slice(0, slash) || "/";
  const basePart = slash === -1 ? word : word.slice(slash + 1);
  const node = walk(state.fs, resolve(state, dirPart) ?? []);
  if (!node || node.kind !== "dir") return [];

  return Object.keys(node.children)
    .filter((n) => n.startsWith(basePart) && (basePart.startsWith(".") || !n.startsWith(".")))
    .sort()
    .map((n) => {
      const suffix = node.children[n].kind === "dir" ? "/" : "";
      return slash === -1 ? n + suffix : `${word.slice(0, slash)}/${n}${suffix}`;
    });
}
