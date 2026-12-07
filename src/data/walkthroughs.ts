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
      { t: "Programs can't touch hardware", s: "`cat` wants to show you what is in `notes.txt`, but no ordinary program is allowed to talk to the disk directly. If every program could, one buggy app could scribble over another's files. So Linux gives that job to one trusted piece of software: the kernel.", add: "app" },
      { t: "Ask with a system call", tag: "idea", s: "`cat` asks the kernel for help with a **system call**, here `read()`. A system call is the only doorway from a normal program into the kernel. The program pauses while the kernel takes over.", go: [["app>k: read(fd, buf)"]] },
      { t: "The kernel does the work", s: "The kernel first checks that you are allowed to read this file. Then it works out which blocks on the disk hold the data and asks the disk driver to fetch them. `cat` never needs to know what kind of disk it is.", go: [["k>disk: fetch blocks"], ["disk>k: bytes"]] },
      { t: "Kept in memory for next time", s: "On the way back, the kernel keeps a copy of those blocks in spare memory, called the **page cache**. Read the same file again and it comes straight from memory, which is far faster. That is why a second `grep` over a big log feels instant.", go: [["k>ram: page cache"]] },
      { t: "Back to the program", tag: "result", s: "The kernel copies the bytes into `cat`'s memory, and `cat` writes them to your terminal, which is another system call. Every program on Linux works through this same doorway, from `ls` to a database.", go: [["k>app: 512 bytes"]], k: "The kernel is the only thing that talks to hardware. Everything else asks it." },
    ],
  },

  "boot-and-init": {
    title: "From power button to login prompt",
    nodes: { fw: "🔌 Firmware@0,50", gr: "🧭 GRUB@30,12", k: "🧠 Kernel@60,88", sd: "⚙️ systemd@100,50" },
    steps: [
      { t: "Power on", s: "You press the power button. The firmware (UEFI on modern machines) wakes up, checks that the memory and devices respond, and looks through the disks for something it can start.", add: "fw" },
      { t: "Bootloader", s: "It finds the bootloader, usually **GRUB**. GRUB shows the menu where you can pick a kernel, then loads that kernel into memory along with the **initramfs**, a tiny temporary filesystem holding just enough drivers to reach the real disk.", go: [["fw>gr: boot entry"]] },
      { t: "Kernel starts", s: "The kernel takes over. It sets up memory, finds the hardware, uses the initramfs to load disk drivers, and mounts the real root filesystem. Then it starts exactly one program, with process ID 1. Every other process will descend from it.", go: [["gr>k: vmlinuz + initramfs"]] },
      { t: "systemd brings up the rest", s: "On most distributions PID 1 is **systemd**. It reads its unit files and starts everything else: logging, networking, SSH, your web server. Services that do not depend on each other start in parallel, which is why boots are quick.", go: [["k>sd: run /sbin/init"]], note: { sd: "PID 1" } },
      { t: "When it hangs", tag: "problem", s: "When boot hangs, knowing this order tells you where to look. A disk listed in `/etc/fstab` that is missing can make systemd wait. Once the system is up, `systemd-analyze blame` lists which services took longest to start.", go: [["sd>k!: waiting for /data"]], k: "Firmware, bootloader, kernel, init: knowing the order tells you where to look." },
    ],
  },

  "terminal-shell": {
    title: "What happens when you type ls and press Enter",
    nodes: { you: "⌨️ You@0,50", sh: "🐚 bash@33,50", path: "🧭 $PATH@66,12", ls: "📦 /usr/bin/ls@66,88", k: "🧠 Kernel@100,50" },
    steps: [
      { t: "You press Enter", s: "You type `ls` and press Enter. The terminal sends those characters to **bash**, the shell. The shell is just a program whose job is to read your commands and start other programs.", go: [["you>sh: ls ⏎"]] },
      { t: "Find the program", s: "`ls` is not built into bash. It is a separate program file. So bash looks through each folder listed in **$PATH**, in order, until it finds a file called `ls`, usually `/usr/bin/ls`.", go: [["sh>path: where is ls?"], ["path>sh: /usr/bin/ls"]] },
      { t: "Not found", tag: "problem", s: "If no folder in PATH has it, bash prints *command not found*. That message comes from bash, not the kernel. It usually means a typo, a missing package, or a PATH that does not include the folder you expected.", go: [["sh>you!: command not found"]] },
      { t: "fork and exec", tag: "idea", s: "To run it, bash makes a copy of itself (**fork**). The copy then replaces its own program with `ls` (**exec**). The original bash waits. This two-step is how almost every program on Linux gets started.", go: [["sh>ls: fork + exec"]], note: { sh: "waiting" } },
      { t: "ls asks the kernel", s: "`ls` asks the kernel, through system calls, for the list of names in the current folder. It then writes those names to the terminal. The terminal just displays whatever bytes it receives.", go: [["ls>k: getdents()"], ["k>ls: names"], ["ls>you: file list"]] },
      { t: "Back to the prompt", tag: "result", s: "`ls` finishes with an exit status, where 0 means it worked. bash saves that number in `$?` and shows the prompt again. Scripts use that number to decide whether to carry on.", go: [["ls>sh: exit 0"]] },
    ],
  },

  "env-and-path": {
    title: "Why a script can't find your command",
    nodes: { term: "🐚 Your shell@0,50", child: "🐚 Child script@50,50", cron: "⏳ cron job@100,50" },
    steps: [
      { t: "Your shell has a PATH", s: "You added `~/bin` to PATH in your shell, so typing `deploy` just works. PATH is an **environment variable**: a named value that every process carries around with it.", add: "term", note: { term: "PATH=...:~/bin" } },
      { t: "Only exported vars travel", tag: "idea", s: "When your shell starts another program, the child gets a **copy** of the exported variables. `export PATH` marks PATH to be passed down. A variable set without `export` stays inside your shell only.", go: [["term>child: copy of env"]] },
      { t: "Children can't change parents", s: "The child can change its copy, but that does not affect the parent. This is why running a script that sets variables does not change your shell, unless you load it with `source` so it runs inside your shell.", go: [["child>term!: changes lost"]] },
      { t: "cron starts from scratch", tag: "problem", s: "cron is different. It starts jobs on its own, without your login shell, and does not read your `.bashrc`. Its PATH is a short default like `/usr/bin:/bin`, so `deploy` cannot be found and the job fails at 2 a.m.", add: "cron", note: { cron: "!PATH=/usr/bin:/bin" } },
      { t: "Be explicit", tag: "fix", s: "In scripts and cron jobs, do not rely on PATH. Use full paths such as `/home/riya/bin/deploy`, or set PATH yourself on the first lines. Then the script behaves the same whoever starts it.", note: { cron: "+full path" }, k: "Environment flows down to children, never back up." },
    ],
  },

  "quoting-expansion": {
    title: "The space in the filename",
    nodes: { cmd: "⌨️ rm $f@0,50", sh: "🐚 bash expands@45,50", a: "📁 my@95,12", b: "📁 report.txt@95,88" },
    steps: [
      { t: "A variable with a space", s: "You store a filename with a space in a variable, `f=\"my report.txt\"`, and then run `rm $f`. It looks harmless, and with names that have no spaces it works fine.", add: "cmd" },
      { t: "Word splitting", tag: "problem", s: "Before running the command, bash expands `$f`. Without quotes, it then splits the result wherever there is a space. So `rm` receives **two** arguments: `my` and `report.txt`, neither of which is your file.", go: [["cmd>sh: $f"], ["sh>a!: arg 1", "sh>b!: arg 2"]] },
      { t: "Wrong files touched", tag: "problem", s: "`rm` does what it was told. If a file called `my` exists, it is deleted. `report.txt` is deleted too if one exists. The file you meant, `my report.txt`, is left untouched.", note: { a: "!deleted" } },
      { t: "Quote it", tag: "fix", s: "Put double quotes round the variable: `rm \"$f\"`. Now bash expands it but does not split it, so `rm` gets one argument, `my report.txt`, spaces and all.", hide: "a", note: { b: "+my report.txt" }, go: [["sh>b: one argument"]] },
      { t: "The habit", tag: "result", s: "Make it a habit: quote every variable, `\"$f\"`, and use `\"$@\"` to pass along all of a script's arguments. Leave quotes off only when you really want splitting. `shellcheck` flags every unquoted variable for you.", k: "Unquoted variables get split and globbed. Quoted ones stay as they are." },
    ],
  },

  "inodes-and-links": {
    title: "Hard links and symlinks",
    nodes: { a: "📄 notes.txt@0,12", hl: "📄 backup (hard link)@0,88", ino: "🗂️ inode 4821@50,50", data: "💾 Data blocks@100,12", sl: "🔗 latest (symlink)@100,88" },
    steps: [
      { t: "A name points at an inode", s: "A filename is just a label in a folder. It points to an **inode**, a small record that holds the file's owner, permissions and size, and where its data sits on the disk. The name itself is not stored in the inode. `ls -i` shows each file's inode number.", add: "a ino data a-ino ino-data" },
      { t: "Hard link: another name", s: "`ln notes.txt backup` creates a **hard link**: a second name pointing at the same inode. Neither name is the \"original\". Both are equally real, and a change made through one shows up through the other.", add: "hl hl-ino", note: { ino: "links: 2" } },
      { t: "Delete one name", s: "Delete `notes.txt` and the data is still there, because `backup` still points to the inode. The inode keeps a count of how many names point at it, and the data is only freed when that count reaches 0.", hide: "a", note: { ino: "links: 1" } },
      { t: "Symlink: a pointer to a path", s: "`ln -s notes.txt latest` creates a **symbolic link** (symlink). It does not point at the inode. It stores the path `notes.txt` as text, and follows that path each time you use it.", add: "sl", go: [["sl>a!: notes.txt?"]] },
      { t: "Broken symlink", tag: "problem", s: "Since `notes.txt` has been deleted, the path inside `latest` leads nowhere. It is now a broken symlink, and `ls -l` shows it in red. Symlinks are handy because they can point across disks and at folders, but they break when the target moves.", note: { sl: "!dangling" }, k: "Hard links share an inode. Symlinks store a path, which can break." },
    ],
  },

  "mounts": {
    title: "Mounting a disk onto a folder",
    nodes: { root: "📁 / (root disk)@0,50", dir: "📁 /data@45,50", usb: "💽 /dev/sdb1@95,50" },
    steps: [
      { t: "One tree", s: "Linux has a single tree of folders, starting at `/`. There are no drive letters like `C:` or `D:`. Every disk, USB stick or network share appears somewhere inside that one tree.", add: "root dir root-dir" },
      { t: "An empty folder", s: "`/data` starts out as an ordinary, empty folder on the root disk. A folder used like this is called a **mount point**.", note: { dir: "empty" } },
      { t: "Mount the disk there", tag: "idea", s: "`mount /dev/sdb1 /data` attaches the filesystem on the second disk at that folder. From now on, opening `/data` shows the contents of sdb1. Anything that was in the folder before is hidden until you unmount.", go: [["usb>dir: mount"]], note: { dir: "+500 GB" } },
      { t: "Writes go to the new disk", s: "Programs do not need to know any of this. A file saved as `/data/report.csv` simply lands on sdb1, not on the root disk. `df -h /data` confirms which disk a path is really on.", go: [["root>dir: save file"], ["dir>usb: write"]] },
      { t: "Make it survive a reboot", tag: "result", s: "A mount made by hand is forgotten at reboot. To keep it, add a line to `/etc/fstab`. Use the disk's UUID from `blkid` instead of `/dev/sdb1`, because device names can change when disks are added. Add `nofail` for disks that might be missing, so boot does not hang.", k: "Use the nofail option for disks that might be missing, so boot doesn't hang." },
    ],
  },

  "mode-bits": {
    title: "Can Arjun read this file?",
    nodes: { u: "🧑 arjun@0,50", k: "🛡️ Kernel check@45,50", f: "📄 salary.csv  rw-r-----@95,50" },
    steps: [
      { t: "The file", s: "`salary.csv` belongs to the user riya and the group hr. Its mode is `rw-r-----` (640): the owner can read and write, the group can read, and everyone else gets nothing.", add: "f" },
      { t: "Arjun tries to read it", s: "Arjun runs `cat salary.csv`. Every time a program opens a file, the kernel checks the permissions before handing anything over.", go: [["u>k: open(read)"]] },
      { t: "Which set applies?", tag: "idea", s: "The kernel picks exactly **one** of the three sets. If you are the owner, it uses the owner bits. Otherwise, if you are in the group, it uses the group bits. Otherwise it uses *others*. Arjun is not riya and not in hr, so the *others* set applies: `---`.", note: { k: "others: ---" } },
      { t: "Denied", tag: "problem", s: "There is no read bit for others, so the open fails with *Permission denied*. `cat` never sees a single byte of the file.", go: [["k>u!: EACCES"]] },
      { t: "Add him to the group", tag: "fix", s: "The fix is to give Arjun access through the group: `usermod -aG hr arjun`. Group membership is read at login, so he must log out and back in. Then the group set `r--` applies and the read works.", go: [["u>k: open(read)"], ["k>f: allowed"], ["f>u: contents"]], k: "Only one of owner, group or others is checked, not the best of the three." },
    ],
  },

  "special-bits-acl": {
    title: "How passwd edits a file you can't write",
    nodes: { u: "🧑 You@0,50", p: "📦 /usr/bin/passwd (setuid)@45,50", sh: "🗄️ /etc/shadow@95,50" },
    steps: [
      { t: "The problem", tag: "problem", s: "Password hashes live in `/etc/shadow`, which only root can write. Yet any user can run `passwd` and change their own password. How does a normal user's program write a root-only file?", add: "u sh", note: { sh: "root only" } },
      { t: "The setuid bit", tag: "idea", s: "`passwd` has the **setuid** bit set, which shows as `rwsr-xr-x`, with an `s` where the owner's `x` would be. A setuid program runs with the rights of the file's owner, here root, no matter who starts it.", add: "p", note: { p: "runs as root" } },
      { t: "Run it", s: "So when you run `passwd`, it runs as root. It is written carefully to do one narrow thing: check your old password and change only *your* line in the shadow file.", go: [["u>p: passwd"], ["p>sh: update your line"]] },
      { t: "Why it's risky", tag: "result", s: "That power is also the danger. A bug in any setuid-root program can hand an attacker full root access. Check which ones exist with `find / -perm -4000`, and keep that list short.", k: "Setuid borrows the file owner's power for one program. Keep the list short." },
    ],
  },

  "process-model": {
    title: "fork, exec and wait",
    nodes: { p: "🐚 bash (PID 100)@0,50", c: "🐚 copy (PID 101)@50,12", r: "📦 python app.py (PID 101)@50,88", z: "🪦 exit status@100,50" },
    steps: [
      { t: "fork: make a copy", s: "To run `python app.py`, bash first calls **fork()**. The kernel makes a near-perfect copy of bash, with a new process ID, 101. For a moment there are two bash processes.", go: [["p>c: fork()"]] },
      { t: "exec: become the program", s: "The copy then calls **exec()**, which throws away its bash program and loads python in its place. It keeps the same process ID, 101, and its open files, so it still writes to your terminal.", hide: "c", go: [["p>r: exec(python)"]] },
      { t: "Parent waits", s: "Meanwhile the original bash calls **wait()** and sleeps until its child finishes. That is why your prompt does not come back while the program is running.", note: { p: "waiting" } },
      { t: "Child exits", s: "python finishes with exit code 0. The process is gone, but the kernel keeps a tiny record holding the exit code until the parent asks for it. A finished process in this state is called a **zombie**.", go: [["r>z: exit 0"]], note: { r: "zombie" } },
      { t: "Reaped", tag: "result", s: "bash collects the exit code, and the zombie record disappears. That is called reaping. A buggy parent that never calls wait leaves zombies piling up, which shows as `Z` in `ps`.", go: [["z>p: status 0"]], hide: "r", k: "Every new program on Linux starts as fork followed by exec." },
    ],
  },

  "jobs-signals": {
    title: "Ctrl+C, SIGTERM and kill -9",
    nodes: { you: "⌨️ You@0,50", k: "🧠 Kernel@40,50", app: "📦 server@85,50" },
    steps: [
      { t: "Ctrl+C", s: "Pressing Ctrl+C does not kill anything by itself. The terminal sends the signal **SIGINT** to the program in the foreground. By default that ends the program, but a program can catch it and clean up first.", go: [["you>k: Ctrl+C"], ["k>app: SIGINT"]] },
      { t: "Polite stop: SIGTERM", tag: "idea", s: "`kill 4120` sends **SIGTERM** to process 4120. Despite the name, `kill` just sends a signal. SIGTERM is a polite request to stop. A well-written server catches it, finishes the requests in progress, closes its files and exits.", go: [["you>k: kill 4120"], ["k>app: SIGTERM"]], note: { app: "+cleaning up" } },
      { t: "It ignores you", tag: "problem", s: "Sometimes nothing happens. The program is stuck, or it ignores SIGTERM, and keeps running. A program can do that, because SIGTERM is only a request.", note: { app: "!still running" } },
      { t: "Last resort: SIGKILL", s: "`kill -9` sends **SIGKILL**, which no program can catch or ignore. The kernel removes the process on the spot. Nothing gets cleaned up, so temporary files, lock files and half-written data can be left behind.", go: [["you>k: kill -9"], ["k>app!: SIGKILL"]], down: "app" },
      { t: "The order", tag: "result", s: "So the right order is: SIGTERM, wait a few seconds, then SIGKILL only if needed. `systemctl stop` and `docker stop` do exactly this, waiting a set time before forcing it.", k: "SIGTERM asks. SIGKILL doesn't ask." },
    ],
  },

  "pipes-redirection": {
    title: "A pipe between two commands",
    nodes: { a: "📦 cat access.log@0,50", pipe: "🔀 pipe@50,50", b: "📦 grep 500@100,12", f: "📁 errors.txt@100,88" },
    steps: [
      { t: "Two programs, one line", s: "`cat access.log | grep 500 > errors.txt` runs two programs at once. Before either starts, the shell reads the whole line and sets up where each program's input and output will go.", add: "a b f" },
      { t: "stdout into the pipe", s: "Every program writes normal output to **file descriptor 1** (stdout). Here the shell connects cat's stdout to the write end of a **pipe**, a small buffer inside the kernel.", go: [["a>pipe: lines"]] },
      { t: "Pipe into stdin", s: "grep reads from **file descriptor 0** (stdin), which the shell has connected to the read end of the pipe. Both programs run at the same time: grep filters lines as soon as cat produces them, without waiting for the whole file.", go: [["pipe>b: lines"]] },
      { t: "Redirect to a file", s: "`>` tells the shell to point grep's stdout at `errors.txt` instead of the screen. The shell opens and empties the file before grep starts. Use `>>` to add to the end instead of overwriting.", go: [["b>f: matching lines"]] },
      { t: "Errors go elsewhere", tag: "result", s: "Error messages go to **file descriptor 2** (stderr), which still points at your screen. That is deliberate, so you see problems even when output is redirected. Add `2>&1` to send errors into the same file as the output.", k: "Programs read fd 0 and write fd 1; the shell decides where those go." },
    ],
  },

  "net-fundamentals": {
    title: "A request from your laptop to a server",
    nodes: { pc: "💻 Laptop@0,50", rt: "🔀 Home router@33,50", isp: "🌐 Internet@66,50", srv: "🖥️ Server :443@100,50" },
    steps: [
      { t: "Different network?", s: "Your laptop (192.168.1.5) wants to reach 142.250.1.1. It compares that address with its own network and sees it is not local. So it sends the packet to its **default gateway**, your home router.", go: [["pc>rt: to 142.250.1.1"]] },
      { t: "NAT", s: "Your laptop's address is private and means nothing on the internet. The router swaps it for its own public address and notes the swap in a table. This is **NAT**, and it is how many devices at home share one public address.", note: { rt: "NAT 49.36.x.x" } },
      { t: "Hop by hop", s: "The packet crosses the internet hop by hop. Each router along the way looks at the destination and passes the packet to the next router that is closer. No single router knows the whole path. `traceroute` shows the hops.", go: [["rt>isp: packet"], ["isp>srv: packet"]] },
      { t: "Port picks the program", s: "At the server, the IP address got the packet to the right machine. The **port**, 443, tells the kernel which program should get it: here, the web server listening for HTTPS.", note: { srv: "nginx" } },
      { t: "The reply", tag: "result", s: "The reply travels back the same way to the router's public address. The router looks up its NAT table, sees the connection belongs to your laptop, and forwards it. IP finds the machine. The port finds the program.", go: [["srv>isp: reply"], ["isp>rt"], ["rt>pc"]], k: "IP finds the machine, the port finds the program." },
    ],
  },

  "name-resolution": {
    title: "Turning a name into an address",
    nodes: { app: "💻 curl example.in@0,50", hosts: "📒 /etc/hosts@33,12", res: "🧭 Resolver@33,88", dns: "🌐 DNS servers@70,50", srv: "🖥️ 93.184.x.x@100,8" },
    steps: [
      { t: "Need an IP", s: "You run `curl example.in`. curl knows the name, but network connections only work with IP addresses. So before anything else, the name has to be turned into an address.", add: "app" },
      { t: "Check /etc/hosts first", s: "The system checks `/etc/hosts` first, a plain text file of name and address pairs. It is handy for testing, such as pointing a name at a new server before the real DNS changes. Here it has no entry for this name.", go: [["app>hosts: example.in?"], ["hosts>app: no entry"]] },
      { t: "Ask the resolver", s: "Next it asks the DNS resolver listed in `/etc/resolv.conf`, often your router or a public resolver. If someone asked for this name recently, the resolver answers from its cache. If not, it asks the DNS servers responsible for that domain.", go: [["app>res: lookup"], ["res>dns: A example.in"]] },
      { t: "Answer comes back", s: "The answer comes back with the address and a **TTL**, how many seconds the answer may be cached. That is why a DNS change can take a while to reach everyone: old answers stay cached until their TTL runs out.", go: [["dns>res: 93.184.x.x, TTL 300"], ["res>app: 93.184.x.x"]] },
      { t: "Connect", tag: "result", s: "Now curl can connect to the address. When a site will not load, run `dig example.in` first. If that returns no address or the wrong one, the problem is DNS, and you can stop looking at the web server.", go: [["app>srv: connect :443"]], k: "It's not always DNS, but check DNS first." },
    ],
  },

  "remote-access": {
    title: "Logging in with an SSH key",
    nodes: { you: "💻 Laptop (private key)@0,50", srv: "🖥️ Server@60,50", auth: "🔑 authorized_keys@100,12" },
    steps: [
      { t: "Keys, not passwords", s: "SSH keys come in pairs. The **private key** stays on your laptop and is never sent anywhere. The **public key** was copied to the server and added to `~/.ssh/authorized_keys`. It is safe to share, because it cannot be used to log in.", add: "you srv auth srv-auth" },
      { t: "Check the server first", s: "The first time you connect, SSH shows the server's fingerprint and asks you to confirm it. Your answer is saved in `known_hosts`. If a different machine pretends to be that server later, the fingerprint will not match and SSH warns you loudly.", go: [["you>srv: hello"], ["srv>you: host key"]] },
      { t: "A challenge", tag: "idea", s: "The server picks a random challenge. Only someone who holds the private key matching one of the public keys in `authorized_keys` can sign it correctly.", go: [["srv>auth: is this key allowed?"], ["srv>you: sign this"]] },
      { t: "Signed and accepted", s: "Your laptop signs the challenge with the private key and sends back the signature. The server checks it using the public key. It matches, so you are logged in, and no password or key ever crossed the network.", go: [["you>srv: signature"], ["srv>you: welcome"]] },
      { t: "Lock it down", tag: "result", s: "Once key login works, turn off the weaker options in `/etc/ssh/sshd_config`: `PasswordAuthentication no` stops password-guessing bots, and `PermitRootLogin no` makes people log in as themselves first. Keep a second session open while you test, so a mistake cannot lock you out.", k: "The private key proves who you are without ever being sent." },
    ],
  },

  "package-managers": {
    title: "What apt install does",
    nodes: { you: "🧑‍💻 apt install nginx@0,50", apt: "📦 apt@35,50", repo: "☁️ Repository@70,12", dpkg: "⚙️ dpkg@70,88", sys: "🖥️ System@100,50" },
    steps: [
      { t: "Refresh the list", s: "`apt update` downloads the latest list of available packages and their versions from your repositories. It does not install or upgrade anything. Without it, apt would work from an old list and might ask for files that no longer exist.", go: [["apt>repo: package lists"]] },
      { t: "Work out dependencies", s: "You run `apt install nginx`. nginx needs several libraries to run, and those may need others. apt works out the full list, picking versions that all fit together, and shows you what it is about to install.", go: [["you>apt: install nginx"]], note: { apt: "nginx + 4 deps" } },
      { t: "Download and check", s: "apt downloads the `.deb` files and checks their signatures against the repository's key. A package that has been tampered with fails the check and is refused.", go: [["repo>apt: .deb files"]] },
      { t: "Install", s: "**dpkg** does the actual installing. It unpacks each file into place, records exactly which files belong to which package, and runs the package's setup scripts. For nginx, that includes creating its user and starting the service.", go: [["apt>dpkg: unpack"], ["dpkg>sys: files + service"]] },
      { t: "Clean removal", tag: "result", s: "Because every file is recorded, `apt remove nginx` can remove it cleanly later, and upgrades replace exactly the right files. A program copied in by hand has no such record, which is why it ends up forgotten and out of date.", k: "update refreshes the list; upgrade installs newer versions." },
    ],
  },

  "bash-scripting": {
    title: "Making a script stop on the first error",
    nodes: { s: "📜 backup.sh@0,50", cd: "📁 cd /backups@40,12", rm: "🚨 rm -rf *@40,88", ok: "✅ Safe stop@100,50" },
    steps: [
      { t: "A small script", s: "A two-line backup clean-up script: go into `/backups`, then delete everything there. It has run fine every night for months.", add: "s" },
      { t: "cd fails", tag: "problem", s: "One night `/backups` is not mounted, so `cd /backups` fails. bash prints an error and carries on to the next line. By default, a failed command does not stop a bash script.", go: [["s>cd!: No such directory"]] },
      { t: "rm runs in the wrong place", tag: "problem", s: "`rm -rf *` now runs in whatever folder the script started in, perhaps your home folder or `/`. It deletes everything there. Real people have lost whole servers to exactly these two lines.", go: [["s>rm!: deletes the wrong files"]] },
      { t: "set -euo pipefail", tag: "fix", s: "Put `set -euo pipefail` near the top of every script. `-e` stops the script when a command fails. `-u` treats a misspelled or unset variable as an error. `pipefail` makes a failure anywhere in a pipe count, not just the last command.", hide: "rm", go: [["s>cd!: fails"], ["cd>ok: script stops"]] },
      { t: "Even safer", tag: "result", s: "Be explicit as well: `cd /backups || exit 1` stops even if someone removes the `set` line later. Run every script through **shellcheck**, which catches unquoted variables, unchecked `cd` and many other traps before they bite.", k: "Bash keeps going after errors unless you tell it not to." },
    ],
  },

  "systemd": {
    title: "systemd restarts a crashed service",
    metrics: ["Status"],
    nodes: { sd: "⚙️ systemd@0,50", app: "📦 myapp.service@50,50", log: "📒 journal@100,50" },
    steps: [
      { t: "A unit file", s: "`myapp.service` is a small unit file. It tells systemd which command to run, which user to run it as, and what to do if it fails. `Restart=on-failure` means: if it exits with an error, start it again.", add: "sd app sd-app", m: { Status: "+active" } },
      { t: "It crashes", tag: "problem", s: "At 3 a.m. the app hits a bug and exits with code 1. Without a supervisor it would simply stay down until someone noticed.", down: "app", m: { Status: "!failed" }, go: [["app>log!: exit code 1"]] },
      { t: "systemd notices", tag: "fix", s: "systemd is the parent of the service, so it learns immediately that it exited. Because of `Restart=on-failure`, it waits a short delay and starts the app again. Users may see a blip instead of an outage.", up: "app", go: [["sd>app: restart"]], m: { Status: "+active" } },
      { t: "Read what happened", s: "Everything the app printed went to the journal, systemd's log, along with timestamps. `journalctl -u myapp -n 50` shows the last 50 lines, including the error just before the crash.", go: [["log>sd: last 50 lines"]] },
      { t: "Crash loop", tag: "result", s: "If the app crashes again and again in a short time, systemd gives up after a set number of tries and marks it failed. That is deliberate: a crash loop needs a fix, not more restarts. `systemctl status myapp` shows the state and the last few log lines.", k: "systemctl status shows the state; journalctl shows the story." },
    ],
  },

  "logs-and-jobs": {
    title: "A cron job runs at 2 a.m.",
    nodes: { cron: "⏳ cron@0,50", job: "📜 backup.sh@50,50", mail: "📒 log file@100,12", fail: "🚨 Nobody noticed@100,88" },
    steps: [
      { t: "The schedule", s: "The crontab line `0 2 * * * /opt/backup.sh` has five time fields: minute 0, hour 2, any day of the month, any month, any weekday. So it runs at 2:00 every night.", add: "cron" },
      { t: "cron runs it", s: "At 2:00 cron starts the script. It runs without your login shell, with a small environment and a short PATH, and with no terminal to print to.", go: [["cron>job: start"]] },
      { t: "Silent failure", tag: "problem", s: "The script fails, perhaps because a command is not on cron's PATH. Its error message has nowhere to go, and nobody is watching. You find out weeks later, on the day you need to restore a backup.", go: [["job>fail!: error lost"]] },
      { t: "Keep the output", tag: "fix", s: "Append `>> /var/log/backup.log 2>&1` to the cron line. `>>` adds normal output to the log file and `2>&1` sends errors to the same place, so every run leaves a record you can read.", hide: "fail", go: [["job>mail: output + errors"]] },
      { t: "Alert on failure", tag: "result", s: "A log only helps if someone reads it. Better: have the script ping a monitoring service when it **succeeds**. If the ping does not arrive on time, the monitor alerts you. That way you also hear about the job that never started.", k: "Silent jobs fail silently. Log everything and alert on missing success." },
    ],
  },

  "disks-partitions": {
    title: "The disk is full",
    metrics: ["/ used"],
    nodes: { app: "📦 App@0,50", root: "💽 / filesystem@50,50", logs: "📁 /var/log@100,12", del: "🗑️ Deleted but open@100,88" },
    steps: [
      { t: "Writes start failing", tag: "problem", s: "The app starts failing with *No space left on device*. Writes fail, logs stop, and databases may refuse to work.", go: [["app>root!: write fails"]], m: { "/ used": "!100%" } },
      { t: "Find the big folder", s: "`df -h` shows which filesystem is full, here `/`. Then `du -sh /var/* | sort -h` adds up each folder and sorts by size, so the biggest culprit ends up at the bottom. Repeat one level deeper until you find it.", go: [["root>logs: 38 GB of logs"]] },
      { t: "Delete, but nothing frees", tag: "problem", s: "It is a 40 GB log file, so you delete it. But `df` still says 100%. The app still has the file open, and the kernel only frees the space once nothing is using it, even though the name is gone.", go: [["logs>del: still open"]], m: { "/ used": "!100%" } },
      { t: "Restart or truncate", tag: "fix", s: "`lsof | grep deleted` lists files that are deleted but still open, and which process holds them. Restart that process to release the space. Next time, empty a live log with `: > file` instead of deleting it, which frees the space at once.", hide: "del", m: { "/ used": "+41%" } },
      { t: "Stop it happening again", tag: "result", s: "Prevent it happening again. Set up logrotate so logs are compressed and old ones removed. Alert when a disk reaches 80%, not 100%, so you have time to act before things break.", k: "A file's space is freed only when the last name and the last open handle are gone." },
    ],
  },

  "linux-security": {
    title: "A firewall in front of a server",
    nodes: { net: "🌐 Internet@0,50", fw: "🛡️ Firewall@40,50", ssh: "🔑 SSH :22@90,8", web: "🖥️ Web :443@90,50", db: "🐘 Postgres :5432@90,92" },
    steps: [
      { t: "Default deny", s: "A firewall decides which incoming connections are allowed. The safe starting point is **default deny**: block everything, then open only what the server really needs. Anything you forget stays closed instead of open.", add: "net fw net-fw" },
      { t: "Web is allowed", s: "Port 443 (HTTPS) is open to everyone, because serving web pages to the public is the whole point of this server.", go: [["net>fw: :443"], ["fw>web: allowed"]] },
      { t: "SSH only from the office", s: "Port 22 (SSH) is allowed only from your office or VPN address. Bots scan the whole internet for SSH all day, and hiding it from them removes most login attacks at once.", go: [["net>fw: :22 from office"], ["fw>ssh: allowed"]] },
      { t: "Database blocked", tag: "result", s: "Postgres on port 5432 is never opened to the internet. Only the app, on the same machine or private network, can reach it. Databases left open to the internet are one of the most common causes of data leaks.", go: [["net>fw: :5432"], ["fw>net!: dropped"]], add: "db", k: "Open the smallest number of ports to the smallest set of addresses." },
    ],
  },

  "performance-basics": {
    title: "When memory runs out: the OOM killer",
    metrics: ["Free memory"],
    nodes: { a: "📦 Java app@0,50", b: "📦 Postgres@50,12", k: "🧠 Kernel@50,88", oom: "🚨 OOM killer@100,50" },
    steps: [
      { t: "Memory fills up", s: "The Java app's memory use keeps growing, maybe from a leak or a cache with no limit. `free -h` shows the available memory dropping towards zero.", go: [["a>k: more memory please"]], m: { "Free memory": "!120 MB" } },
      { t: "Swap and slowdown", tag: "problem", s: "The kernel starts moving memory pages out to swap on disk to make room. Disk is thousands of times slower than memory, so everything slows to a crawl. Load average climbs and SSH becomes sluggish.", note: { k: "!swapping" } },
      { t: "The kernel picks a victim", s: "When there is nothing left to free, the kernel's **OOM killer** steps in. It scores every process, mostly by how much memory it uses, and kills the highest scorer to save the system. Here that is the Java app, but it could just as easily have been Postgres.", go: [["k>oom: out of memory"], ["oom>a!: SIGKILL"]], down: "a", m: { "Free memory": "+3.1 GB" } },
      { t: "Find the evidence", s: "The killed app gets no chance to log anything, so its own logs just stop. The evidence is in the kernel log: `dmesg | grep -i oom` or `journalctl -k` shows *Out of memory: Killed process ... (java)*.", note: { k: "logged" } },
      { t: "Fix the cause", tag: "result", s: "Fix the cause, not the symptom. Give the JVM a heap limit well below the machine's memory, and set a memory limit for the service in systemd or the container. Then one runaway service hits its own limit and cannot take down everything else.", k: "If a process vanishes without a log line of its own, check for the OOM killer." },
    ],
  },

  "tcp-and-sockets": {
    title: "The TCP three-way handshake",
    nodes: { c: "💻 Client@0,50", s: "🖥️ Server :443@100,50" },
    steps: [
      { t: "SYN", s: "Before any data moves, TCP sets up a connection. The client sends a **SYN** packet to port 443: \"I would like to connect\", along with a starting sequence number it will use to count bytes.", go: [["c>s: SYN"]] },
      { t: "SYN-ACK", s: "The server is listening on 443, so it replies with **SYN-ACK**: \"agreed, I got your number, here is mine\". Both sides now know each other's starting numbers.", go: [["s>c: SYN-ACK"]] },
      { t: "ACK", s: "The client sends a final **ACK**. The connection is now **ESTABLISHED**, and both sides can send data. That took one full round trip before the first byte of the request, which is why far-away servers feel slow.", go: [["c>s: ACK"]], note: { c: "+ESTABLISHED", s: "+ESTABLISHED" } },
      { t: "Nobody listening", tag: "problem", s: "If nothing is listening on the port, the server's kernel replies with **RST**, and you see *Connection refused* straight away. If a firewall silently drops the packet, nothing comes back at all and you get a *timeout* after a long wait. That difference tells you where to look.", go: [["c>s: SYN"], ["s>c!: RST"]] },
      { t: "See it yourself", tag: "result", s: "Check it yourself on the server. `ss -tlnp` lists every port something is listening on, and which program owns it. `ss -tn` shows current connections and their states.", k: "Refused means nobody listening; timeout usually means a firewall." },
    ],
  },

  "namespaces-cgroups": {
    title: "What a container really is",
    nodes: { host: "🖥️ Host kernel@0,50", ns: "🧱 Namespaces@50,12", cg: "🧮 cgroups@50,88", c: "📦 Container process@100,50" },
    steps: [
      { t: "Just a process", s: "A container is not a small virtual machine. It is an ordinary Linux process, running on the host's kernel. There is no second kernel inside it and nothing boots.", add: "host c host-c" },
      { t: "Namespaces: what it can see", tag: "idea", s: "**Namespaces** change what the process can see. In its own PID namespace it sees itself as PID 1 and none of the host's processes. It also gets its own network interfaces, hostname and view of the filesystem. As far as it can tell, it is alone on the machine.", go: [["host>ns: new PID, net, mount ns"], ["ns>c: private view"]] },
      { t: "cgroups: what it can use", s: "**cgroups** limit what it can use: how much CPU time, how much memory, how fast it can read the disk. The kernel enforces these limits for the whole group of processes.", go: [["host>cg: 512 MB, 1 CPU"], ["cg>c: limits"]] },
      { t: "Hit the limit", tag: "problem", s: "Say the container has a 512 MB memory limit and tries to use more. The kernel's OOM killer acts inside that cgroup only and kills the container's process. The host and the other containers keep running normally.", go: [["cg>c!: OOM killed"]] },
      { t: "Why it matters", tag: "result", s: "Because nothing boots, a container starts in milliseconds and uses little extra memory. The trade-off is that every container shares the host's kernel, so a kernel bug can affect all of them. That is why containers isolate less strongly than virtual machines.", k: "Namespaces control what a process sees; cgroups control what it can use." },
    ],
  },

  "production-linux": {
    title: "Triage on a slow server",
    nodes: { you: "🧑‍💻 You@0,50", up: "🧮 uptime / top@40,8", mem: "🧠 free -h@40,92", disk: "💽 df -h / iostat@80,50" },
    steps: [
      { t: "Users say it's slow", tag: "problem", s: "Users say the server is slow. Resist guessing or restarting things. Check the four usual suspects in a fixed order: CPU, memory, disk, then network. Usually one of them is clearly the problem.", add: "you" },
      { t: "Load and CPU", s: "`uptime` shows the load average: roughly how many processes are running or waiting. Compare it with the number of CPU cores. Then `top`, sorted by CPU, shows which process is busy.", go: [["you>up: load 12 on 4 cores"]], note: { up: "!overloaded" } },
      { t: "Memory", s: "`free -h` shows memory. Look at the *available* column, not *free*, because Linux uses spare memory for the file cache and gives it back when needed. If swap use is high and growing, memory is the problem.", go: [["you>mem: 200 MB available"]] },
      { t: "Disk", s: "`df -h` checks that no filesystem is full. `iostat -x 1` shows how busy each disk is. A disk stuck near 100% busy makes everything that touches it wait, even when CPU looks idle.", go: [["you>disk: /var at 99%"]], note: { disk: "!full" } },
      { t: "Write it down", tag: "result", s: "Write down what you saw, what you changed and what fixed it. The next time it happens, those notes become a checklist anyone on the team can follow.", k: "Measure first. Most slowdowns are one of CPU, memory, disk or network." },
    ],
  },
};
