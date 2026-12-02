/**
 * Step-by-step flows rendered by <FlowDiagram>.
 *
 * Content lives here rather than inside the component so a new "under the
 * hood" explainer is a data entry, not a new React file.
 */

export interface FlowStep {
  id: string;
  label: string;
  /** One line shown under the label in the rail. */
  caption: string;
  /** The full explanation, revealed when the step is selected. */
  detail: string;
  /** Optional command or code that belongs to this step. */
  code?: string;
}

export interface Flow {
  id: string;
  title: string;
  intro: string;
  steps: FlowStep[];
  /** Shown under the diagram: the point the flow is making. */
  takeaway: string;
}

export const flows: Record<string, Flow> = {
  "ls-execution": {
    id: "ls-execution",
    title: "What happens when you type ls",
    intro:
      "Six layers sit between your key press and the list of file names. Any one of them can be the reason a command fails.",
    takeaway:
      "Nothing in this chain is magic, and each layer fails in its own way: “command not found” comes from the shell, “permission denied” comes from the kernel, and an empty listing is the filesystem telling the truth.",
    steps: [
      {
        id: "you",
        label: "You",
        caption: "press Enter",
        detail:
          "The terminal app receives your key presses and hands the finished line to the shell through a pseudo-terminal. The terminal only draws characters. It does not understand commands.",
      },
      {
        id: "shell",
        label: "Bash",
        caption: "parse, expand, resolve",
        detail:
          "The shell splits the line into words and expands wildcards, variables and quotes. Then it looks for the program: built-in commands and aliases first, then each folder in PATH in turn. A failure here is “command not found”, and the kernel was never involved.",
        code: "type -a ls",
      },
      {
        id: "fork",
        label: "fork + execve",
        caption: "become the program",
        detail:
          "Bash copies itself with fork(), and the copy calls execve() to swap its memory for /usr/bin/ls. The parent shell waits. This is why a command cannot change your shell's working folder: it is a different process.",
        code: "strace -f -e trace=execve ls",
      },
      {
        id: "syscall",
        label: "System calls",
        caption: "openat, getdents64",
        detail:
          "ls asks the kernel to open the folder and read its entries with getdents64(), then calls stat() on each one to get the details that -l prints. Every call crosses from user mode into kernel mode and back.",
        code: "strace -e trace=openat,getdents64 ls",
      },
      {
        id: "vfs",
        label: "Kernel VFS",
        caption: "permission check, dispatch",
        detail:
          "The kernel's virtual filesystem layer checks who you are against the folder's permission bits (this is where “Permission denied” is decided), then hands the request to the right filesystem driver (ext4, XFS, Btrfs, overlayfs).",
      },
      {
        id: "storage",
        label: "Filesystem",
        caption: "directory entries",
        detail:
          "The driver reads the folder entries, usually from the page cache instead of the disk. Each entry is just a name and an inode number. The details ls prints are stored in the inode, not with the name.",
        code: "ls -li",
      },
      {
        id: "out",
        label: "Your terminal",
        caption: "bytes on fd 1",
        detail:
          "ls writes to file descriptor 1. If that is a terminal, it lays names out in columns and may add colour. If it is a pipe, it writes one name per line instead. That is why `ls | cat` looks different from `ls`.",
        code: "ls | cat",
      },
    ],
  },

  "dns-request": {
    id: "dns-request",
    title: "What happens when you open a URL",
    intro:
      "One request goes through name lookup, routing, a TCP handshake and a TLS handshake before any HTTP happens. Knowing the order tells you which tool to use.",
    takeaway:
      "Check the layers in order. ping proves routing, dig proves name lookup, `openssl s_client` proves TLS and curl proves HTTP. Each one rules out a layer, so the next failure is clear.",
    steps: [
      {
        id: "resolve",
        label: "Name resolution",
        caption: "nsswitch, /etc/hosts, DNS",
        detail:
          "glibc reads /etc/nsswitch.conf, which usually checks /etc/hosts before DNS. On systemd machines the query often goes to systemd-resolved on 127.0.0.53 instead of straight to the server in /etc/resolv.conf. dig skips nsswitch completely, which is why dig can work while the application still fails.",
        code: "resolvectl query example.com",
      },
      {
        id: "route",
        label: "Routing decision",
        caption: "which interface, which gateway",
        detail:
          "The kernel picks the most specific matching route, then the source address and the metric. `ip route get` shows the choice it would make for one destination, so you do not have to read the whole table.",
        code: "ip route get 93.184.216.34",
      },
      {
        id: "tcp",
        label: "TCP handshake",
        caption: "SYN, SYN-ACK, ACK",
        detail:
          "Three packets set up the connection. A hang here means a firewall is silently dropping traffic. An instant “connection refused” means the host replied with RST: it can be reached, but nothing is listening on that port.",
        code: "ss -tan state syn-sent",
      },
      {
        id: "tls",
        label: "TLS handshake",
        caption: "certificate, cipher, SNI",
        detail:
          "The client sends the hostname (SNI), the server shows its certificate chain, and both agree on encryption. Certificate errors, a wrong clock and a missing intermediate certificate all fail here, after TCP worked. That is why curl can report a TLS error on a port that is clearly open.",
        code: "openssl s_client -connect example.com:443 -servername example.com",
      },
      {
        id: "http",
        label: "HTTP request",
        caption: "method, headers, body",
        detail:
          "Only now is the HTTP request sent. A 502 or 504 here is a problem with the server's own backend, not the network. The connection clearly worked, or you would not get a status code at all.",
        code: "curl -sS -o /dev/null -w '%{http_code} %{time_total}s\\n' https://example.com",
      },
    ],
  },

  "process-lifecycle": {
    id: "process-lifecycle",
    title: "The life of a process",
    intro:
      "Every process on the machine except PID 1 was created this way, and every one of them ends when its parent collects it.",
    takeaway:
      "A zombie is not a running process. It is an exit status nobody has collected. The fix is always the parent, never a stronger signal.",
    steps: [
      {
        id: "fork",
        label: "fork()",
        caption: "one process becomes two",
        detail:
          "The kernel copies the calling process. Both carry on from the same line. fork() returns 0 in the child and the child's PID in the parent. Memory is shared until one side writes to it, so the copy is cheap.",
        code: "ps -ef --forest | head",
      },
      {
        id: "exec",
        label: "execve()",
        caption: "replace the program",
        detail:
          "The child swaps its memory for a new program but keeps its PID and its open file descriptors. Keeping those descriptors is exactly how the shell sets up redirection and pipes before the program even starts.",
      },
      {
        id: "run",
        label: "Running",
        caption: "R, S, D, T",
        detail:
          "R is running or ready to run. S is sleeping and can be woken (most idle processes). D is waiting and cannot be interrupted, usually on storage, which is why such a process can ignore even SIGKILL. T is stopped.",
        code: "ps -eo pid,stat,comm | awk '$2 ~ /^D/'",
      },
      {
        id: "signal",
        label: "Signals",
        caption: "TERM, INT, KILL",
        detail:
          "SIGTERM asks a process to shut down and can be handled, which is how services save their state. The kernel enforces SIGKILL and SIGSTOP itself and never delivers them to the process, so no cleanup code runs.",
        code: "kill -TERM 4821",
      },
      {
        id: "exit",
        label: "exit()",
        caption: "becomes a zombie",
        detail:
          "The process gives back its memory and open files, but its entry stays in the process table holding the exit status. ps shows this as state Z. It uses up a PID and nothing else.",
      },
      {
        id: "wait",
        label: "wait()",
        caption: "parent reaps it",
        detail:
          "The parent collects the status and the entry disappears. If the parent exited first, the child was handed to PID 1 (or the nearest subreaper), which collects it automatically. That is why orphans are harmless and zombies are a bug in the parent.",
        code: "ps -eo pid,ppid,stat,comm | awk '$3 ~ /Z/'",
      },
    ],
  },

  "pipe-flow": {
    id: "pipe-flow",
    title: "How a pipeline is wired",
    intro:
      "A pipe is a kernel buffer with two ends. The shell sets up all the connections before any of the programs start.",
    takeaway:
      "Every stage starts at the same time and they run side by side. A pipeline is not a list of steps that finish one after another, which is why `head` can stop a long-running command early.",
    steps: [
      {
        id: "pipe",
        label: "pipe()",
        caption: "kernel buffer, two fds",
        detail:
          "The shell asks the kernel for a pipe and gets a read end and a write end. The buffer is usually 64 KB. When it is full, the writer waits until the reader empties some of it. That waiting is the entire flow control.",
      },
      {
        id: "wire",
        label: "dup2()",
        caption: "rewire stdout and stdin",
        detail:
          "In each new child, the shell points the left command's fd 1 at the write end and the right command's fd 0 at the read end, then closes the originals. The programs know nothing about pipes. They just read stdin and write stdout.",
      },
      {
        id: "run",
        label: "Both run at once",
        caption: "concurrently, not in turn",
        detail:
          "All the stages start together, so `grep` starts matching while `cat` is still reading. This is why `yes | head -1` stops instead of running forever.",
        code: "ps -f | cat",
      },
      {
        id: "stderr",
        label: "stderr bypasses it",
        caption: "fd 2 is untouched",
        detail:
          "A pipe only carries fd 1. Errors still go straight to the terminal, which is why `make | grep error` can show nothing while errors scroll past. Merge them with 2>&1, placed after the redirection you want it to copy.",
        code: "make 2>&1 | grep -i error",
      },
      {
        id: "status",
        label: "Exit status",
        caption: "the last one wins",
        detail:
          "A pipeline only reports the last command's status, so `false | true` succeeds. `set -o pipefail` makes it report the first failure instead, and in bash ${PIPESTATUS[@]} holds the status of every stage.",
        code: "set -o pipefail",
      },
    ],
  },
};

export const flowIds = Object.keys(flows);
