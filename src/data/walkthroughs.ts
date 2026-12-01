/**
 * Moving walkthroughs, one per lesson slug, shown at the top of the lesson's
 * visuals by <Walkthrough>. Format (full note in src/lib/flowEngine.ts):
 *   nodes: { id: "emoji Label@x,y" } with x,y in 0..100
 *   steps: [{ t, s, k?, tag?: problem|idea|fix|result,
 *             go: [["a>b: label", ...], ...] each inner list moves together,
 *             add/hide/down/up/cut/hot, note: { id: text }, m: { metric: value } }]
 *   "!" before a note or metric marks it bad, "+" marks it good.
 */
export const walkthroughs: Record<string, object> = {
  "what-is-linux": {
    title: "A program asks the kernel to read a file",
    nodes: { app: "💻 cat notes.txt@0,50", k: "🧠 Kernel@45,50", disk: "💽 Disk@95,12", ram: "🧮 Memory@95,88" },
    steps: [
      { t: "Programs can't touch hardware", s: "`cat` wants the contents of a file, but it isn't allowed to talk to the disk directly. Only the kernel can.", add: "app" },
      { t: "Ask with a system call", tag: "idea", s: "`cat` makes a **system call**, `read()`. That's the doorway from your program into the kernel.", go: [["app>k: read(fd, buf)"]] },
      { t: "The kernel does the work", s: "The kernel checks you're allowed, finds the file's blocks and asks the disk driver for them.", go: [["k>disk: fetch blocks"], ["disk>k: bytes"]] },
      { t: "Kept in memory for next time", s: "It also keeps a copy in the page cache, so the next read of the same file doesn't touch the disk at all.", go: [["k>ram: page cache"]] },
      { t: "Back to the program", tag: "result", s: "The bytes are copied into `cat`'s buffer and it prints them. Every program on Linux works through this same doorway.", go: [["k>app: 512 bytes"]], k: "The kernel is the only thing that talks to hardware. Everything else asks it." },
    ],
  },

  "boot-and-init": {
    title: "From power button to login prompt",
    nodes: { fw: "🔌 Firmware@0,50", gr: "🧭 GRUB@30,12", k: "🧠 Kernel@60,88", sd: "⚙️ systemd@100,50" },
    steps: [
      { t: "Power on", s: "The firmware (UEFI) tests the hardware and looks for something bootable on the disk.", add: "fw" },
      { t: "Bootloader", s: "It hands over to **GRUB**, which shows the menu and loads the chosen kernel plus a small starter filesystem (initramfs) into memory.", go: [["fw>gr: boot entry"]] },
      { t: "Kernel starts", s: "The kernel sets up memory and drivers, mounts the real root filesystem, and starts exactly one program: PID 1.", go: [["gr>k: vmlinuz + initramfs"]] },
      { t: "systemd brings up the rest", s: "PID 1 is **systemd**. It starts networking, logging, SSH and everything else, in parallel where it can.", go: [["k>sd: run /sbin/init"]], note: { sd: "PID 1" } },
      { t: "When it hangs", tag: "problem", s: "If a disk in `/etc/fstab` is missing, boot can stall waiting for it. `systemd-analyze blame` shows what took longest.", go: [["sd>k!: waiting for /data"]], k: "Firmware, bootloader, kernel, init: knowing the order tells you where to look." },
    ],
  },

  "terminal-shell": {
    title: "What happens when you type ls and press Enter",
    nodes: { you: "⌨️ You@0,50", sh: "🐚 bash@33,50", path: "🧭 $PATH@66,12", ls: "📦 /usr/bin/ls@66,88", k: "🧠 Kernel@100,50" },
    steps: [
      { t: "You press Enter", s: "The terminal sends the characters `ls` to bash, the shell.", go: [["you>sh: ls ⏎"]] },
      { t: "Find the program", s: "`ls` isn't built into bash, so bash searches each folder in **$PATH** in order until it finds an `ls` file.", go: [["sh>path: where is ls?"], ["path>sh: /usr/bin/ls"]] },
      { t: "Not found", tag: "problem", s: "If no folder has it, bash prints *command not found*. That's a shell error, not a kernel one.", go: [["sh>you!: command not found"]] },
      { t: "fork and exec", tag: "idea", s: "bash makes a copy of itself (**fork**) and the copy replaces itself with `ls` (**exec**). bash waits.", go: [["sh>ls: fork + exec"]], note: { sh: "waiting" } },
      { t: "ls asks the kernel", s: "`ls` reads the folder through system calls and writes names to your terminal.", go: [["ls>k: getdents()"], ["k>ls: names"], ["ls>you: file list"]] },
      { t: "Back to the prompt", tag: "result", s: "`ls` exits with a status code (0 means fine), bash stores it in `$?` and shows the prompt again.", go: [["ls>sh: exit 0"]] },
    ],
  },

  "env-and-path": {
    title: "Why a script can't find your command",
    nodes: { term: "🐚 Your shell@0,50", child: "🐚 Child script@50,50", cron: "⏳ cron job@100,50" },
    steps: [
      { t: "Your shell has a PATH", s: "You added `~/bin` to PATH in your shell, so `deploy` works when you type it.", add: "term", note: { term: "PATH=...:~/bin" } },
      { t: "Only exported vars travel", tag: "idea", s: "Child processes get a **copy** of exported variables. `export PATH` passes it down; a plain assignment doesn't.", go: [["term>child: copy of env"]] },
      { t: "Children can't change parents", s: "If the child changes PATH, only its own copy changes. Your shell never sees it.", go: [["child>term!: changes lost"]] },
      { t: "cron starts from scratch", tag: "problem", s: "cron doesn't read your `.bashrc`, so its PATH is tiny and `deploy` isn't found.", add: "cron", note: { cron: "!PATH=/usr/bin:/bin" } },
      { t: "Be explicit", tag: "fix", s: "In scripts and cron jobs, use full paths like `/home/riya/bin/deploy`, or set PATH at the top.", note: { cron: "+full path" }, k: "Environment flows down to children, never back up." },
    ],
  },

  "quoting-expansion": {
    title: "The space in the filename",
    nodes: { cmd: "⌨️ rm $f@0,50", sh: "🐚 bash expands@45,50", a: "📁 my@95,12", b: "📁 report.txt@95,88" },
    steps: [
      { t: "A variable with a space", s: "`f=\"my report.txt\"` and then `rm $f`. Looks fine.", add: "cmd" },
      { t: "Word splitting", tag: "problem", s: "Without quotes, bash splits the value on spaces. `rm` receives **two** arguments: `my` and `report.txt`.", go: [["cmd>sh: $f"], ["sh>a!: arg 1", "sh>b!: arg 2"]] },
      { t: "Wrong files touched", tag: "problem", s: "If a file called `my` exists, it's deleted. Your real file isn't.", note: { a: "!deleted" } },
      { t: "Quote it", tag: "fix", s: "`rm \"$f\"` keeps the value as one argument, spaces and all.", hide: "a", note: { b: "+my report.txt" }, go: [["sh>b: one argument"]] },
      { t: "The habit", tag: "result", s: "Quote every variable: `\"$f\"`, `\"$@\"`. Leave them unquoted only when you actually want splitting.", k: "Unquoted variables get split and globbed. Quoted ones stay as they are." },
    ],
  },

  "inodes-and-links": {
    title: "Hard links and symlinks",
    nodes: { a: "📄 notes.txt@0,12", hl: "📄 backup (hard link)@0,88", ino: "🗂️ inode 4821@50,50", data: "💾 Data blocks@100,12", sl: "🔗 latest (symlink)@100,88" },
    steps: [
      { t: "A name points at an inode", s: "A filename is just a label. It points to an **inode**, which holds the permissions, size and where the data lives.", add: "a ino data a-ino ino-data" },
      { t: "Hard link: another name", s: "`ln notes.txt backup` adds a second name for the same inode. Both are equally real.", add: "hl hl-ino", note: { ino: "links: 2" } },
      { t: "Delete one name", s: "Remove `notes.txt` and the data stays, because `backup` still points at it. Data is freed only when the link count hits 0.", hide: "a", note: { ino: "links: 1" } },
      { t: "Symlink: a pointer to a path", s: "`ln -s notes.txt latest` stores the **path**, not the inode.", add: "sl", go: [["sl>a!: notes.txt?"]] },
      { t: "Broken symlink", tag: "problem", s: "Since `notes.txt` is gone, `latest` now points at nothing. `ls -l` shows it in red.", note: { sl: "!dangling" }, k: "Hard links share an inode. Symlinks store a path, which can break." },
    ],
  },

  "mounts": {
    title: "Mounting a disk onto a folder",
    nodes: { root: "📁 / (root disk)@0,50", dir: "📁 /data@45,50", usb: "💽 /dev/sdb1@95,50" },
    steps: [
      { t: "One tree", s: "Linux has a single folder tree starting at `/`. There are no drive letters.", add: "root dir root-dir" },
      { t: "An empty folder", s: "`/data` is an ordinary folder on the root disk.", note: { dir: "empty" } },
      { t: "Mount the disk there", tag: "idea", s: "`mount /dev/sdb1 /data` attaches the second disk's filesystem at that folder.", go: [["usb>dir: mount"]], note: { dir: "+500 GB" } },
      { t: "Writes go to the new disk", s: "Anything saved under `/data` now lands on sdb1, not the root disk.", go: [["root>dir: save file"], ["dir>usb: write"]] },
      { t: "Make it survive a reboot", tag: "result", s: "Add a line to `/etc/fstab`, using the UUID from `blkid` rather than `/dev/sdb1`, since device names can change.", k: "Use the nofail option for disks that might be missing, so boot doesn't hang." },
    ],
  },

  "mode-bits": {
    title: "Can Arjun read this file?",
    nodes: { u: "🧑 arjun@0,50", k: "🛡️ Kernel check@45,50", f: "📄 salary.csv  rw-r-----@95,50" },
    steps: [
      { t: "The file", s: "`salary.csv` is owned by riya, group hr, with mode `rw-r-----` (640).", add: "f" },
      { t: "Arjun tries to read it", s: "Arjun runs `cat salary.csv`. The kernel checks permissions on every open.", go: [["u>k: open(read)"]] },
      { t: "Which set applies?", tag: "idea", s: "The kernel picks **one** set: owner if you're riya, group if you're in hr, otherwise *others*. Arjun is neither, so *others* applies: `---`.", note: { k: "others: ---" } },
      { t: "Denied", tag: "problem", s: "No read bit for others, so: *Permission denied*.", go: [["k>u!: EACCES"]] },
      { t: "Add him to the group", tag: "fix", s: "`usermod -aG hr arjun`. After he logs in again, the group set `r--` applies and the read works.", go: [["u>k: open(read)"], ["k>f: allowed"], ["f>u: contents"]], k: "Only one of owner, group or others is checked, not the best of the three." },
    ],
  },

  "special-bits-acl": {
    title: "How passwd edits a file you can't write",
    nodes: { u: "🧑 You@0,50", p: "📦 /usr/bin/passwd (setuid)@45,50", sh: "🗄️ /etc/shadow@95,50" },
    steps: [
      { t: "The problem", tag: "problem", s: "Passwords are stored in `/etc/shadow`, which only root can write. Yet any user can change their own password.", add: "u sh", note: { sh: "root only" } },
      { t: "The setuid bit", tag: "idea", s: "`passwd` has the **setuid** bit (`rwsr-xr-x`). It runs with its owner's rights, which is root, no matter who starts it.", add: "p", note: { p: "runs as root" } },
      { t: "Run it", s: "You run `passwd`. It runs as root but only does one narrow thing: change *your* entry.", go: [["u>p: passwd"], ["p>sh: update your line"]] },
      { t: "Why it's risky", tag: "result", s: "A bug in a setuid program gives an attacker root. Audit them with `find / -perm -4000`.", k: "Setuid borrows the file owner's power for one program. Keep the list short." },
    ],
  },

  "process-model": {
    title: "fork, exec and wait",
    nodes: { p: "🐚 bash (PID 100)@0,50", c: "🐚 copy (PID 101)@50,12", r: "📦 python app.py (PID 101)@50,88", z: "🪦 exit status@100,50" },
    steps: [
      { t: "fork: make a copy", s: "To run `python app.py`, bash first calls **fork()**. Now there are two nearly identical processes.", go: [["p>c: fork()"]] },
      { t: "exec: become the program", s: "The child calls **exec()** and is replaced by python. Same PID 101, new program.", hide: "c", go: [["p>r: exec(python)"]] },
      { t: "Parent waits", s: "bash calls **wait()** until the child finishes.", note: { p: "waiting" } },
      { t: "Child exits", s: "python finishes with exit code 0. Until the parent collects that code, the dead child is a **zombie**.", go: [["r>z: exit 0"]], note: { r: "zombie" } },
      { t: "Reaped", tag: "result", s: "bash collects the code and the zombie disappears. A parent that never waits leaves zombies piling up.", go: [["z>p: status 0"]], hide: "r", k: "Every new program on Linux starts as fork followed by exec." },
    ],
  },

  "jobs-signals": {
    title: "Ctrl+C, SIGTERM and kill -9",
    nodes: { you: "⌨️ You@0,50", k: "🧠 Kernel@40,50", app: "📦 server@85,50" },
    steps: [
      { t: "Ctrl+C", s: "Pressing Ctrl+C makes the terminal send **SIGINT** to the running program. Most programs stop.", go: [["you>k: Ctrl+C"], ["k>app: SIGINT"]] },
      { t: "Polite stop: SIGTERM", tag: "idea", s: "`kill 4120` sends **SIGTERM**. A well-written server catches it, finishes in-flight requests and closes files.", go: [["you>k: kill 4120"], ["k>app: SIGTERM"]], note: { app: "+cleaning up" } },
      { t: "It ignores you", tag: "problem", s: "A stuck program might not respond. It keeps running.", note: { app: "!still running" } },
      { t: "Last resort: SIGKILL", s: "`kill -9` can't be caught. The kernel just removes the process, with no cleanup, so temp files and locks may be left behind.", go: [["you>k: kill -9"], ["k>app!: SIGKILL"]], down: "app" },
      { t: "The order", tag: "result", s: "Try SIGTERM, wait a few seconds, then SIGKILL. systemd and Docker do exactly this on stop.", k: "SIGTERM asks. SIGKILL doesn't ask." },
    ],
  },

  "pipes-redirection": {
    title: "A pipe between two commands",
    nodes: { a: "📦 cat access.log@0,50", pipe: "🔀 pipe@50,50", b: "📦 grep 500@100,12", f: "📁 errors.txt@100,88" },
    steps: [
      { t: "Two programs, one line", s: "`cat access.log | grep 500 > errors.txt`. The shell sets up all the plumbing before either program starts.", add: "a b f" },
      { t: "stdout into the pipe", s: "The shell connects cat's output (fd 1) to the write end of a pipe.", go: [["a>pipe: lines"]] },
      { t: "Pipe into stdin", s: "grep reads the other end as its input (fd 0). Both run at the same time; grep starts filtering before cat is done.", go: [["pipe>b: lines"]] },
      { t: "Redirect to a file", s: "`>` points grep's output at `errors.txt` instead of the screen.", go: [["b>f: matching lines"]] },
      { t: "Errors go elsewhere", tag: "result", s: "Error messages use fd 2 (stderr), so they still reach your screen. Use `2>&1` if you want them in the file too.", k: "Programs read fd 0 and write fd 1; the shell decides where those go." },
    ],
  },

  "net-fundamentals": {
    title: "A request from your laptop to a server",
    nodes: { pc: "💻 Laptop@0,50", rt: "🔀 Home router@33,50", isp: "🌐 Internet@66,50", srv: "🖥️ Server :443@100,50" },
    steps: [
      { t: "Different network?", s: "Your laptop (192.168.1.5) wants 142.250.1.1. That's not on the local network, so it sends the packet to the **default gateway**.", go: [["pc>rt: to 142.250.1.1"]] },
      { t: "NAT", s: "The router swaps your private address for its public one and remembers the mapping.", note: { rt: "NAT 49.36.x.x" } },
      { t: "Hop by hop", s: "Routers across the internet pass the packet along, each one picking the next hop.", go: [["rt>isp: packet"], ["isp>srv: packet"]] },
      { t: "Port picks the program", s: "At the server, port 443 tells the kernel which program gets it: the web server.", note: { srv: "nginx" } },
      { t: "The reply", tag: "result", s: "The reply comes back the same way, and the router uses its NAT table to send it to your laptop.", go: [["srv>isp: reply"], ["isp>rt"], ["rt>pc"]], k: "IP finds the machine, the port finds the program." },
    ],
  },

  "name-resolution": {
    title: "Turning a name into an address",
    nodes: { app: "💻 curl example.in@0,50", hosts: "📒 /etc/hosts@33,12", res: "🧭 Resolver@33,88", dns: "🌐 DNS servers@70,50", srv: "🖥️ 93.184.x.x@100,8" },
    steps: [
      { t: "Need an IP", s: "curl knows a name, but connections need an IP address.", add: "app" },
      { t: "Check /etc/hosts first", s: "The system checks `/etc/hosts`. Handy for testing, but nothing for this name.", go: [["app>hosts: example.in?"], ["hosts>app: no entry"]] },
      { t: "Ask the resolver", s: "Next it asks the resolver listed in `/etc/resolv.conf`, which may answer from its cache.", go: [["app>res: lookup"], ["res>dns: A example.in"]] },
      { t: "Answer comes back", s: "DNS returns the address and how long to cache it (the TTL).", go: [["dns>res: 93.184.x.x, TTL 300"], ["res>app: 93.184.x.x"]] },
      { t: "Connect", tag: "result", s: "Now curl can open a connection. When a site *won't load*, `dig example.in` quickly tells you whether DNS is the problem.", go: [["app>srv: connect :443"]], k: "It's not always DNS, but check DNS first." },
    ],
  },

  "remote-access": {
    title: "Logging in with an SSH key",
    nodes: { you: "💻 Laptop (private key)@0,50", srv: "🖥️ Server@60,50", auth: "🔑 authorized_keys@100,12" },
    steps: [
      { t: "Keys, not passwords", s: "You have a key pair. The private key never leaves your laptop. The public key was added to the server's `~/.ssh/authorized_keys`.", add: "you srv auth srv-auth" },
      { t: "Check the server first", s: "On first connect you see the server's fingerprint. Accepting it stores it in `known_hosts`, so a fake server is detected next time.", go: [["you>srv: hello"], ["srv>you: host key"]] },
      { t: "A challenge", tag: "idea", s: "The server sends a challenge only the matching private key can sign.", go: [["srv>auth: is this key allowed?"], ["srv>you: sign this"]] },
      { t: "Signed and accepted", s: "Your laptop signs it. The server checks the signature with the public key. You're in, and no password crossed the network.", go: [["you>srv: signature"], ["srv>you: welcome"]] },
      { t: "Lock it down", tag: "result", s: "Once keys work, set `PasswordAuthentication no` and `PermitRootLogin no` in `sshd_config`.", k: "The private key proves who you are without ever being sent." },
    ],
  },

  "package-managers": {
    title: "What apt install does",
    nodes: { you: "🧑‍💻 apt install nginx@0,50", apt: "📦 apt@35,50", repo: "☁️ Repository@70,12", dpkg: "⚙️ dpkg@70,88", sys: "🖥️ System@100,50" },
    steps: [
      { t: "Refresh the list", s: "`apt update` downloads the latest package lists. It installs nothing.", go: [["apt>repo: package lists"]] },
      { t: "Work out dependencies", s: "nginx needs a few libraries. apt works out the full list so everything fits together.", go: [["you>apt: install nginx"]], note: { apt: "nginx + 4 deps" } },
      { t: "Download and check", s: "It downloads the `.deb` files and checks their signatures, so a tampered package is refused.", go: [["repo>apt: .deb files"]] },
      { t: "Install", s: "**dpkg** unpacks files into place and runs setup scripts. For nginx that includes starting the service.", go: [["apt>dpkg: unpack"], ["dpkg>sys: files + service"]] },
      { t: "Clean removal", tag: "result", s: "Because the package manager tracks every file, `apt remove` can take it all away again. Avoid copying binaries by hand for the same reason.", k: "update refreshes the list; upgrade installs newer versions." },
    ],
  },

  "bash-scripting": {
    title: "Making a script stop on the first error",
    nodes: { s: "📜 backup.sh@0,50", cd: "📁 cd /backups@40,12", rm: "🚨 rm -rf *@40,88", ok: "✅ Safe stop@100,50" },
    steps: [
      { t: "A small script", s: "The script goes into `/backups` and deletes old files. Two lines.", add: "s" },
      { t: "cd fails", tag: "problem", s: "If `/backups` isn't mounted, `cd` fails, but bash carries on by default.", go: [["s>cd!: No such directory"]] },
      { t: "rm runs in the wrong place", tag: "problem", s: "`rm -rf *` now runs in whatever folder the script started in. That's how people lose home directories.", go: [["s>rm!: deletes the wrong files"]] },
      { t: "set -euo pipefail", tag: "fix", s: "Put `set -euo pipefail` at the top. Now any failing command stops the script, unset variables are errors, and failures inside pipes count.", hide: "rm", go: [["s>cd!: fails"], ["cd>ok: script stops"]] },
      { t: "Even safer", tag: "result", s: "Write `cd /backups || exit 1` and run every script through **shellcheck**. It catches most of these traps.", k: "Bash keeps going after errors unless you tell it not to." },
    ],
  },

  "systemd": {
    title: "systemd restarts a crashed service",
    metrics: ["Status"],
    nodes: { sd: "⚙️ systemd@0,50", app: "📦 myapp.service@50,50", log: "📒 journal@100,50" },
    steps: [
      { t: "A unit file", s: "`myapp.service` says what to run, which user to run it as, and `Restart=on-failure`.", add: "sd app sd-app", m: { Status: "+active" } },
      { t: "It crashes", tag: "problem", s: "The app hits a bug and exits with code 1.", down: "app", m: { Status: "!failed" }, go: [["app>log!: exit code 1"]] },
      { t: "systemd notices", tag: "fix", s: "Because of `Restart=on-failure`, systemd waits a moment and starts it again.", up: "app", go: [["sd>app: restart"]], m: { Status: "+active" } },
      { t: "Read what happened", s: "All output went to the journal. `journalctl -u myapp -n 50` shows the crash.", go: [["log>sd: last 50 lines"]] },
      { t: "Crash loop", tag: "result", s: "If it keeps crashing, systemd stops trying after a limit. Fix the cause; restarts only buy time.", k: "systemctl status shows the state; journalctl shows the story." },
    ],
  },

  "logs-and-jobs": {
    title: "A cron job runs at 2 a.m.",
    nodes: { cron: "⏳ cron@0,50", job: "📜 backup.sh@50,50", mail: "📒 log file@100,12", fail: "🚨 Nobody noticed@100,88" },
    steps: [
      { t: "The schedule", s: "`0 2 * * * /opt/backup.sh` means minute 0, hour 2, every day.", add: "cron" },
      { t: "cron runs it", s: "At 2:00 cron starts the script with a very small environment.", go: [["cron>job: start"]] },
      { t: "Silent failure", tag: "problem", s: "The script fails, but its output goes nowhere. You find out weeks later when you need the backup.", go: [["job>fail!: error lost"]] },
      { t: "Keep the output", tag: "fix", s: "Append `>> /var/log/backup.log 2>&1` so both output and errors are saved, and check the exit code.", hide: "fail", go: [["job>mail: output + errors"]] },
      { t: "Alert on failure", tag: "result", s: "Better still, make the script ping a monitor when it succeeds. No ping means something broke.", k: "Silent jobs fail silently. Log everything and alert on missing success." },
    ],
  },

  "disks-partitions": {
    title: "The disk is full",
    metrics: ["/ used"],
    nodes: { app: "📦 App@0,50", root: "💽 / filesystem@50,50", logs: "📁 /var/log@100,12", del: "🗑️ Deleted but open@100,88" },
    steps: [
      { t: "Writes start failing", tag: "problem", s: "The app logs *No space left on device*.", go: [["app>root!: write fails"]], m: { "/ used": "!100%" } },
      { t: "Find the big folder", s: "`df -h` shows which filesystem is full. `du -sh /var/* | sort -h` shows where the space went.", go: [["root>logs: 38 GB of logs"]] },
      { t: "Delete, but nothing frees", tag: "problem", s: "You delete a huge log, yet `df` still says 100%. The app still has the file open, so the space isn't released.", go: [["logs>del: still open"]], m: { "/ used": "!100%" } },
      { t: "Restart or truncate", tag: "fix", s: "`lsof | grep deleted` finds it. Restart the app, or truncate with `: > file` instead of deleting.", hide: "del", m: { "/ used": "+41%" } },
      { t: "Stop it happening again", tag: "result", s: "Set up logrotate, and alert at 80% full, not 100%.", k: "A file's space is freed only when the last name and the last open handle are gone." },
    ],
  },

  "linux-security": {
    title: "A firewall in front of a server",
    nodes: { net: "🌐 Internet@0,50", fw: "🛡️ Firewall@40,50", ssh: "🔑 SSH :22@90,8", web: "🖥️ Web :443@90,50", db: "🐘 Postgres :5432@90,92" },
    steps: [
      { t: "Default deny", s: "Start by blocking everything incoming, then open only what's needed.", add: "net fw net-fw" },
      { t: "Web is allowed", s: "Port 443 is open to everyone, because that's the point of a web server.", go: [["net>fw: :443"], ["fw>web: allowed"]] },
      { t: "SSH only from the office", s: "Port 22 is allowed only from your office or VPN address.", go: [["net>fw: :22 from office"], ["fw>ssh: allowed"]] },
      { t: "Database blocked", tag: "result", s: "Postgres is never exposed to the internet. Only the app on the same machine or private network can reach it.", go: [["net>fw: :5432"], ["fw>net!: dropped"]], add: "db", k: "Open the smallest number of ports to the smallest set of addresses." },
    ],
  },

  "performance-basics": {
    title: "When memory runs out: the OOM killer",
    metrics: ["Free memory"],
    nodes: { a: "📦 Java app@0,50", b: "📦 Postgres@50,12", k: "🧠 Kernel@50,88", oom: "🚨 OOM killer@100,50" },
    steps: [
      { t: "Memory fills up", s: "The Java app's memory keeps growing. Free memory drops toward zero.", go: [["a>k: more memory please"]], m: { "Free memory": "!120 MB" } },
      { t: "Swap and slowdown", tag: "problem", s: "The system starts swapping to disk and everything gets slow. Load average climbs.", note: { k: "!swapping" } },
      { t: "The kernel picks a victim", s: "With nothing left, the kernel's **OOM killer** chooses the process using the most memory and kills it.", go: [["k>oom: out of memory"], ["oom>a!: SIGKILL"]], down: "a", m: { "Free memory": "+3.1 GB" } },
      { t: "Find the evidence", s: "`dmesg | grep -i oom` or `journalctl -k` shows *Killed process ... (java)*.", note: { k: "logged" } },
      { t: "Fix the cause", tag: "result", s: "Give the app a heap limit below what the machine has, or a memory limit via systemd or a container, so one service can't take everything.", k: "If a process vanishes without a log line of its own, check for the OOM killer." },
    ],
  },

  "tcp-and-sockets": {
    title: "The TCP three-way handshake",
    nodes: { c: "💻 Client@0,50", s: "🖥️ Server :443@100,50" },
    steps: [
      { t: "SYN", s: "The client asks to open a connection and picks a starting sequence number.", go: [["c>s: SYN"]] },
      { t: "SYN-ACK", s: "The server, listening on 443, agrees and sends its own sequence number.", go: [["s>c: SYN-ACK"]] },
      { t: "ACK", s: "The client confirms. The connection is **ESTABLISHED** and data can flow.", go: [["c>s: ACK"]], note: { c: "+ESTABLISHED", s: "+ESTABLISHED" } },
      { t: "Nobody listening", tag: "problem", s: "If nothing listens on the port, the server replies with RST: *Connection refused*. A firewall dropping it instead gives a *timeout*.", go: [["c>s: SYN"], ["s>c!: RST"]] },
      { t: "See it yourself", tag: "result", s: "`ss -tlnp` lists what's listening; `ss -tn` shows open connections and their states.", k: "Refused means nobody listening; timeout usually means a firewall." },
    ],
  },

  "namespaces-cgroups": {
    title: "What a container really is",
    nodes: { host: "🖥️ Host kernel@0,50", ns: "🧱 Namespaces@50,12", cg: "🧮 cgroups@50,88", c: "📦 Container process@100,50" },
    steps: [
      { t: "Just a process", s: "A container is an ordinary Linux process. There's no separate kernel inside it.", add: "host c host-c" },
      { t: "Namespaces: what it can see", tag: "idea", s: "**Namespaces** give it its own view: its own process list (it sees itself as PID 1), its own network, its own hostname and filesystem.", go: [["host>ns: new PID, net, mount ns"], ["ns>c: private view"]] },
      { t: "cgroups: what it can use", s: "**cgroups** limit how much CPU and memory it may use.", go: [["host>cg: 512 MB, 1 CPU"], ["cg>c: limits"]] },
      { t: "Hit the limit", tag: "problem", s: "If it goes over 512 MB, the kernel kills it inside its cgroup. The host and other containers are fine.", go: [["cg>c!: OOM killed"]] },
      { t: "Why it matters", tag: "result", s: "Containers start in milliseconds because nothing boots. They share the host kernel, which is also why isolation is weaker than a VM.", k: "Namespaces control what a process sees; cgroups control what it can use." },
    ],
  },

  "production-linux": {
    title: "Triage on a slow server",
    nodes: { you: "🧑‍💻 You@0,50", up: "🧮 uptime / top@40,8", mem: "🧠 free -h@40,92", disk: "💽 df -h / iostat@80,50" },
    steps: [
      { t: "Users say it's slow", tag: "problem", s: "Don't guess. Check the big four in order: CPU, memory, disk, network.", add: "you" },
      { t: "Load and CPU", s: "`uptime` gives load average; `top` shows which process is using CPU.", go: [["you>up: load 12 on 4 cores"]], note: { up: "!overloaded" } },
      { t: "Memory", s: "`free -h`: is it swapping? Check the *available* column, not *free*.", go: [["you>mem: 200 MB available"]] },
      { t: "Disk", s: "`df -h` for space, `iostat -x 1` for disks stuck at 100% busy.", go: [["you>disk: /var at 99%"]], note: { disk: "!full" } },
      { t: "Write it down", tag: "result", s: "Note what you saw and what you changed. Next time the notes become a runbook.", k: "Measure first. Most slowdowns are one of CPU, memory, disk or network." },
    ],
  },
};
