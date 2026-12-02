import type { Lab } from "../types";

export const labs: Lab[] = [
  {
    id: "disk-full",
    title: "Disk usage 98%",
    alert: "SERVER ALERT: the root filesystem / is 98% full on api-01",
    symptom: "Deploys fail with 'No space left on device', but SSH still works.",
    goal: "Find which mount is full, which folder is using the space, and a safe next step.",
    start: "choose-first",
    resolution:
      "You confirmed the full mount with df, stayed on that one filesystem with du -x, checked inodes, and then looked for deleted files still held open where the numbers did not match. That is the professional order: measure, narrow it down, and only then delete or empty something on purpose.",
    steps: {
      "choose-first": {
        id: "choose-first",
        prompt: "What do you run first?",
        options: [
          { id: "df", label: "df -hT && df -i", next: "after-df", note: "Correct. Find the full mount and check inode use before deleting anything." },
          { id: "rm", label: "sudo rm -rf /var/log/*", next: "bad-rm", note: "Dangerous and too early. You do not even know which filesystem is full yet." },
          { id: "reboot", label: "sudo reboot", next: "bad-reboot", note: "A reboot may free deleted files that were held open, but you lose the evidence and the service goes down." },
        ],
      },
      "after-df": {
        id: "after-df",
        prompt: "/ is 98% on ext4; inodes are 12% used. Next?",
        options: [
          { id: "du", label: "sudo du -xhd1 / | sort -h", next: "after-du", note: "Stay on one filesystem (-x) and find the biggest top-level folder." },
          { id: "find-root", label: "sudo find / -size +1G", next: "after-du", note: "That works, but it is slow and crosses into other mounts. Use du -x first." },
        ],
      },
      "after-du": {
        id: "after-du",
        prompt: "/var is 40G. You drill to /var/log. df still high after deleting rotated logs. Next?",
        options: [
          { id: "lsof", label: "sudo lsof +L1 | grep /var/log", next: "resolved", note: "A service is still holding a deleted log open. Once you have confirmed it, empty the file through its handle or restart the service." },
          { id: "chmod", label: "chmod -R 777 /var", next: "bad-rm", note: "Changing permissions will not free any space, and it will create a security incident." },
        ],
      },
      "bad-rm": {
        id: "bad-rm",
        prompt: "That action is unsafe. Recover the investigation.",
        options: [{ id: "back", label: "Go back to df -hT && df -i", next: "after-df", note: "Measure first." }],
      },
      "bad-reboot": {
        id: "bad-reboot",
        prompt: "The host is down for a few minutes. The disk is still full after boot. Try a better first command.",
        options: [{ id: "back", label: "Run df -hT && df -i", next: "after-df", note: "Reboot was not the diagnosis." }],
      },
      resolved: {
        id: "resolved",
        prompt: "Incident contained. Review the resolution, then try another lab.",
        options: [],
      },
    },
  },
  {
    id: "high-cpu",
    title: "High CPU",
    alert: "ALERT, CPU 95% on worker-07",
    symptom: "Responses are slow. The load average is 18 on a machine with 4 vCPUs.",
    goal: "Work out whether the CPU is busy or waiting on I/O, and find the PID responsible.",
    start: "first",
    resolution: "A load of 18 on 4 CPUs means the machine is overloaded. vmstat splits the time into user, system and iowait, and top names the PID. Only after that should you change niceness, add cgroup limits or restart something.",
    steps: {
      first: {
        id: "first",
        prompt: "First look?",
        options: [
          { id: "vm", label: "uptime; vmstat 1 5", next: "vm", note: "Shows the load and the queue of waiting tasks, compared with iowait." },
          { id: "kill", label: "kill -9 -1", next: "bad", note: "That can kill your own session and unrelated processes. Never do it." },
        ],
      },
      vm: {
        id: "vm",
        prompt: "r is 20, wa is 1%, us is 90%. Next?",
        options: [
          { id: "top", label: "ps -eo pid,pcpu,comm --sort=-pcpu | head", next: "done", note: "The CPU is the bottleneck. Find the process, then take thread dumps or use perf if it is your app." },
          { id: "iostat", label: "iostat -xz 1 3", next: "done", note: "Not wrong, but wa is already low. The CPU is the bottleneck here." },
        ],
      },
      bad: {
        id: "bad",
        prompt: "Do not broadcast SIGKILL.",
        options: [{ id: "u", label: "uptime; vmstat 1 5", next: "vm", note: "Measure." }],
      },
      done: {
        id: "done",
        prompt: "You have a PID and a bottleneck class. Mitigation is restart/scale/fix code, not random sysctl.",
        options: [],
      },
    },
  },
  {
    id: "oom",
    title: "Out of memory",
    alert: "Kernel OOM killer invoked",
    symptom: "A Java process disappeared, and dmesg mentions 'Killed process'.",
    goal: "Confirm it was the OOM killer, then decide whether it needs more memory, has a leak, or hit a limit.",
    start: "s",
    resolution: "Read the OOM message, compare the cgroup's memory.max with the process's memory use, and then add limits, fix the leak or give the machine more memory. Do not just turn off overcommit without thinking.",
    steps: {
      s: {
        id: "s",
        prompt: "Where do you look?",
        options: [
          { id: "dmesg", label: "sudo dmesg -T | grep -i 'killed process'", next: "m", note: "Kernel truth." },
          { id: "rm", label: "rm -rf /tmp", next: "m", note: "Unrelated, unless /tmp was a tmpfs filling up memory. Look at dmesg first anyway." },
        ],
      },
      m: {
        id: "m",
        prompt: "OOM killed java. Next evidence?",
        options: [
          { id: "free", label: "free -h; cat /sys/fs/cgroup/memory.max 2>/dev/null", next: "end", note: "Host vs container limit." },
          { id: "chmod", label: "chmod 777 /opt/app", next: "end", note: "Permissions did not cause OOM." },
        ],
      },
      end: {
        id: "end",
        prompt: "You can now talk about RSS, heap, and cgroup limits with evidence.",
        options: [],
      },
    },
  },
  {
    id: "service-down",
    title: "Service unavailable",
    alert: "nginx.service failed",
    symptom: "The load balancer returns HTTP 502, but the host is up.",
    goal: "Use systemd and check what is listening before you start editing configs.",
    start: "a",
    resolution: "Check status, the journal, the config test and ss. Fix the error the unit printed, then restart once.",
    steps: {
      a: {
        id: "a",
        prompt: "First command?",
        options: [
          { id: "st", label: "systemctl status nginx --no-pager", next: "b", note: "Shows the recent log lines and the main PID." },
          { id: "re", label: "systemctl restart nginx in a loop", next: "b", note: "Restarting over and over just hammers a service that keeps crashing. Read the logs first." },
        ],
      },
      b: {
        id: "b",
        prompt: "status shows failed. Next?",
        options: [
          { id: "j", label: "journalctl -u nginx -b --no-pager | tail -n 50", next: "c", note: "The 'address in use' error or the bad config path is usually shown here." },
          { id: "77", label: "chmod -R 777 /etc/nginx", next: "c", note: "That opens a security hole and rarely fixes a port binding error." },
        ],
      },
      c: {
        id: "c",
        prompt: "Journal: bind() to 0.0.0.0:80 failed. Next?",
        options: [
          { id: "ss", label: "ss -tlnp | grep ':80'", next: "z", note: "Another process already owns port 80, or you are not root so you cannot use it." },
          { id: "ipt", label: "iptables -F", next: "z", note: "Clearing firewall rules does not free a port that another process is using." },
        ],
      },
      z: {
        id: "z",
        prompt: "Port owner identified. Stop the conflict or change the listen port with a tested config (nginx -t).",
        options: [],
      },
    },
  },
  {
    id: "port-closed",
    title: "Port not reachable",
    alert: "Cannot connect to 10.0.2.15:5432",
    symptom: "Developers' laptops get timeouts connecting to the database, but the DB VM answers ping.",
    goal: "Tell apart the address it listens on, the local firewall and the cloud security group.",
    start: "p",
    resolution: "Ping working does not mean TCP works. ss shows the listening address, and a timeout versus a 'refused' tells you whether a filter or a closed port is the cause.",
    steps: {
      p: {
        id: "p",
        prompt: "On the DB host, first?",
        options: [
          { id: "ss", label: "ss -tlnp | grep 5432", next: "q", note: "Is it listening, and on which address?" },
          { id: "ping", label: "ping the developer laptop", next: "q", note: "That tests the other direction and not the path the app uses. Still check ss." },
        ],
      },
      q: {
        id: "q",
        prompt: "Listen is 127.0.0.1:5432. What is the issue?",
        options: [
          { id: "bind", label: "The database is bound to loopback only", next: "r", note: "Remote clients cannot connect until listen_addresses and the firewall are fixed, carefully." },
          { id: "dns", label: "It must be DNS", next: "r", note: "You already have an IP address. The listening address is the real clue." },
        ],
      },
      r: {
        id: "r",
        prompt: "After binding to the private interface, still timeout from outside. Next layer?",
        options: [
          { id: "fw", label: "nft/iptables/security group for 5432", next: "e", note: "A timeout once it is listening on the right address usually means a firewall is dropping it." },
          { id: "chmod", label: "chmod 777 the data dir", next: "e", note: "Unrelated to TCP reachability." },
        ],
      },
      e: {
        id: "e",
        prompt: "You now have a layered network diagnosis.",
        options: [],
      },
    },
  },
  {
    id: "dns-fail",
    title: "DNS failure",
    alert: "curl: Could not resolve host",
    symptom: "ping 8.8.8.8 works, but curl https://example.com fails.",
    goal: "Separate ICMP, NSS, and DNS.",
    start: "d",
    resolution: "IP addresses work but names do not, so the resolver is the problem. Compare getent with dig @server.",
    steps: {
      d: {
        id: "d",
        prompt: "Best pair of checks?",
        options: [
          { id: "g", label: "getent hosts example.com; dig example.com +short", next: "e", note: "NSS vs direct DNS." },
          { id: "r", label: "reboot networking blindly", next: "e", note: "You skip evidence." },
        ],
      },
      e: {
        id: "e",
        prompt: "dig @1.1.1.1 works, getent fails. Next file?",
        options: [
          { id: "n", label: "nsswitch.conf, resolv.conf, resolvectl status", next: "f", note: "A problem with the local resolver or the search domain." },
          { id: "hosts", label: "Adding example.com only to /etc/hosts in production", next: "f", note: "That is a hack, not a fix for the resolver." },
        ],
      },
      f: {
        id: "f",
        prompt: "Fix the stub or resolv.conf using the distro's supported tool (resolvectl, nmcli), not a fight with a rewritten file.",
        options: [],
      },
    },
  },
  {
    id: "eacces",
    title: "Permission denied",
    alert: "deploy.sh: Permission denied",
    symptom: "The deploy user owns the file, its mode is 644, and the filesystem is ext4.",
    goal: "Work out whether it is the execute bit, a noexec mount or the interpreter.",
    start: "x",
    resolution: "./script needs the execute bit, or you can run it with bash script instead. Also check for noexec on the mount and Windows line endings in the shebang.",
    steps: {
      x: {
        id: "x",
        prompt: "First stat?",
        options: [
          { id: "ls", label: "ls -l deploy.sh && findmnt -T deploy.sh", next: "y", note: "Mode and mount options." },
          { id: "777", label: "chmod 777 deploy.sh", next: "y", note: "It might make it run, but it teaches a bad habit. Use u+x instead." },
        ],
      },
      y: {
        id: "y",
        prompt: "Mode 644, mount has noexec. Next?",
        options: [
          { id: "bash", label: "bash deploy.sh (or remount without noexec if policy allows)", next: "z", note: "noexec stops the script being run directly, but not bash reading it." },
          { id: "root", label: "sudo -i and hope", next: "z", note: "Even root cannot run programs from a noexec mount." },
        ],
      },
      z: {
        id: "z",
        prompt: "You distinguished DAC mode from mount flags.",
        options: [],
      },
    },
  },
  {
    id: "ssh-fail",
    title: "SSH failure",
    alert: "Permission denied (publickey)",
    symptom: "The same key works on staging, but production refuses it.",
    goal: "sshd strict modes and authorized_keys.",
    start: "h",
    resolution: "Run the client with -vvv and read the server's login logs. Check ~/.ssh is 700, the key file is 600, and authorized_keys has the right content and owner.",
    steps: {
      h: {
        id: "h",
        prompt: "Client next step?",
        options: [
          { id: "vvv", label: "ssh -vvv -i key user@prod", next: "i", note: "See which key is offered." },
          { id: "off", label: "StrictHostKeyChecking=no IdentitiesOnly=no spray all keys", next: "i", note: "Noisy and unsafe." },
        ],
      },
      i: {
        id: "i",
        prompt: "Server log: Authentication refused: bad ownership. Fix?",
        options: [
          { id: "perm", label: "chown user:user ~ ~/.ssh; chmod 700 ~/.ssh; chmod 600 ~/.ssh/authorized_keys", next: "j", note: "sshd StrictModes." },
          { id: "777", label: "chmod -R 777 ~", next: "j", note: "That makes sshd even more likely to refuse the key." },
        ],
      },
      j: {
        id: "j",
        prompt: "Permissions corrected; still denied. Compare authorized_keys to the public half of the client key.",
        options: [],
      },
    },
  },
  {
    id: "zombies",
    title: "Zombie processes",
    alert: "Hundreds of Z state tasks",
    symptom: "The CPU is idle, and pstree shows defunct child processes under the app.",
    goal: "Get the zombies collected. Do not try SIGKILL on them.",
    start: "k",
    resolution: "Zombies are already dead. Restart or fix the parent so it calls wait(). If the parent dies, PID 1 collects them.",
    steps: {
      k: {
        id: "k",
        prompt: "First accurate statement?",
        options: [
          { id: "dead", label: "They have already exited, so kill -9 on the zombie PID does nothing", next: "l", note: "Correct." },
          { id: "killz", label: "kill -9 every Z PID", next: "l", note: "No effect. Look at PPID." },
        ],
      },
      l: {
        id: "l",
        prompt: "How to clear them?",
        options: [
          { id: "parent", label: "Fix or restart the parent (PPID) so it collects them, or stop it and let init collect them", next: "m", note: "The only real fix." },
          { id: "sysctl", label: "sysctl vm.swappiness=0", next: "m", note: "Unrelated." },
        ],
      },
      m: {
        id: "m",
        prompt: "If this is a container, PID 1 may be the app. It must reap or use a tiny init.",
        options: [],
      },
    },
  },
];
