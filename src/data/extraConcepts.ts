import type { Concept } from "../types";
import { extraConceptsMore } from "./extraConceptsMore";

function cx(p: {
  id: string;
  title: string;
  simple: string;
  technical: string;
  analogy: string;
  command: string;
  output: string;
  explanation: string;
  mistakes: string[];
  practices: string[];
  prompt: string;
  solution: string;
  q: string;
  a: string;
  related: string[];
  takeaway: string;
  whereUsed?: string[];
}): Concept {
  return {
    id: p.id,
    title: p.title,
    simple: p.simple,
    technical: p.technical,
    analogy: p.analogy,
    example: { command: p.command, output: p.output, explanation: p.explanation },
    mistakes: p.mistakes,
    practices: p.practices,
    exercise: { prompt: p.prompt, solution: p.solution },
    interview: { question: p.q, answer: p.a },
    related: p.related,
    takeaway: p.takeaway,
    whereUsed: p.whereUsed,
  };
}

/** Extra lessons merged into every module: plain-language + interview-grade. */
export const extraConcepts: Record<string, Concept[]> = {
  ...extraConceptsMore,
  "what-is-linux": [
    cx({
      id: "kernel-vs-userspace-plain",
      title: "How a keystroke becomes work",
      simple:
        "Follow what happens when you type a command. The shell is an ordinary program with no special powers; it cannot start another program by itself, read a file, or touch the disk. What it can do is ask. It makes a request to the kernel, which checks whether you are allowed, then does the work and returns the result. Every single thing that touches hardware goes through that one gate. This is why a buggy program cannot corrupt another one's memory, why permissions cannot be bypassed by clever code, and why 'Permission denied' comes from the kernel rather than from the command you ran.",
      technical: "To run a command, the shell calls fork and execve. Those are system calls: a controlled door into the kernel. The device drivers and the scheduler live on the other side of that door. Android, Ubuntu and a Raspberry Pi image all share this same split.",
      analogy: "Think of the kernel as air traffic control and apps as planes. A plane files a flight plan (a system call). It does not drive across the runway whenever it likes.",
      command: "strace -e trace=process ls >/dev/null",
      output: "execve(\"/usr/bin/ls\", [\"ls\"], ...) = 0",
      explanation: "strace shows the system calls a program makes. You do not need to memorise them yet. Just know that every useful action ends up as one.",
      mistakes: ["Thinking the desktop (GNOME, KDE) is Linux.", "Thinking Bash is the operating system."],
      practices: ["Say kernel, shell, and distro as three different words.", "When something fails, ask: is it the program, the shell, or the kernel saying no?"],
      prompt: "In one sentence, who starts the ls binary when you type ls?",
      solution: "The shell asks the kernel (through fork and exec) to load /usr/bin/ls as a new process.",
      q: "What happens when a user program needs to read a file?",
      a: "It calls a library function such as read(), which makes the read system call. The kernel checks permissions, asks the filesystem for the data, copies the bytes into the process and returns.",
      related: ["architecture", "bash-basics"],
      takeaway: "The Linux kernel is the referee. Everything you type is a user program asking the referee for help.",
    }),
    cx({
      id: "why-servers-love-linux",
      title: "Why servers, phones and clouds run Linux",
      simple:
        "Several practical reasons compound. It costs nothing to install on a thousand machines, which matters enormously at scale. It runs on hardware ranging from a credit-card-sized board to a supercomputer, with the same commands and the same skills on both. It can run for years without rebooting, so maintenance is planned rather than forced. The source is available, so a problem can be investigated rather than reported and waited on. And because so much runs on it, almost any software you need already has a well-tested Linux version. Each reason alone would be a point in its favour; together they made it the default.",
      technical: "The kernel is licensed under GPLv2. Hardware makers ship their drivers as modules. A cloud image is just a kernel, an init system and a set of packages. Containers all share one kernel, which is why nearly every container platform runs on Linux.",
      analogy: "Think of a shared road code. Many car brands (distributions) drive on it, the rules (system calls) are the same, and you can lay the road on a dirt lot or in a city.",
      command: "cat /proc/version",
      output: "Linux version 6.8.0 ... (gcc ...) #1 SMP ...",
      explanation: "/proc/version is the kernel introducing itself. The distribution's name is in a separate file, /etc/os-release.",
      mistakes: ["Assuming 'Linux' means Ubuntu.", "Assuming a GUI is required for a 'real' Linux."],
      practices: ["Read /etc/os-release on every new host.", "Treat cloud VMs as Linux first, vendor console second."],
      prompt: "Name two places Linux runs that are not a laptop desktop.",
      solution: "Android phones, AWS, GCP and Azure VMs, routers, Kubernetes nodes, supercomputers, TVs and cars.",
      q: "Why do containers usually require a Linux kernel (or a Linux VM)?",
      a: "Containers keep processes apart using Linux namespaces and cgroups. They are not a second kernel. On macOS or Windows, Docker runs a Linux VM to get those features.",
      related: ["namespaces-cgroups", "distributions"],
      takeaway: "Learn Linux well and you can work on phones, clouds and clusters, not just desktops.",
      whereUsed: ["Public cloud, Android, networking gear, HPC, cars, TVs."],
    }),
  ],
  "linux-vs-unix": [
    cx({
      id: "posix-in-plain-words",
      title: "POSIX in plain words",
      simple:
        "POSIX is a document that writes down what a Unix-like system must provide, so that a program written for one will work on another. It specifies which commands exist and what their essential options do, how the shell language behaves, and which functions are available to C programs. It is not software. There is nothing to install and nothing to run. Its practical value is that it defines the portable subset: stay inside it and your script runs on Linux, macOS and BSD alike. Step outside and you have written something that works on the system you tested and possibly nowhere else.",
      technical: "POSIX.1 covers the shell language, the standard commands (ls, cp, sh) and the system calls. GNU coreutils add extras on top of POSIX (like ls --color), and BSD tools add different ones. Portable scripts stick to POSIX sh and POSIX options.",
      analogy: "POSIX is a recipe that says 'use salt'. GNU says 'use toasted Himalayan pink salt'. Both dishes work, but only one recipe works in every kitchen.",
      command: "man 1p printf 2>/dev/null | head -n 4 || echo 'Install manpages-posix to see POSIX pages'",
      output: "PRINTF(1P)  POSIX Programmer's Manual",
      explanation: "Section 1p is the POSIX version of the command, without the GNU extras. On Debian or Ubuntu, install it with apt install manpages-posix.",
      mistakes: ["Copying a Stack Overflow GNU one-liner onto macOS and calling it 'Unix'.", "Writing #!/bin/bash for a script labeled portable."],
      practices: ["If it must run on Alpine, macOS, and Ubuntu, test with dash or busybox sh.", "Document GNU-only flags in comments."],
      prompt: "Is ls --color POSIX?",
      solution: "No. Colour is an extra added by GNU (and some BSDs). POSIX ls has no --color option.",
      q: "What is the Single UNIX Specification?",
      a: "The Open Group's standard that certified UNIX systems must meet. Linux is Unix-like and follows most of POSIX, but the usual distributions are not certified to use the UNIX trademark.",
      related: ["unix-posix", "quoting-expansion"],
      takeaway: "Unix is a family. POSIX is the language the family shares. Linux speaks it with a GNU accent.",
    }),
    cx({
      id: "bsd-sysv-linux-map",
      title: "BSD, System V and Linux: the family tree",
      simple:
        "Early Unix split into two camps that did many things differently, and the split is still visible. Berkeley's version gave the world network sockets, the way almost all network programming is still done, and a family of command-line conventions that macOS inherited. AT&T's System V went its own way on process listing and on how services start at boot. Linux arrived later and borrowed from both, which is why some commands accept flags from either tradition and some documentation explains two ways of doing the same thing. It then added things neither had, systemd being the most consequential.",
      technical: "ps aux is BSD style, and ps -ef is System V style. Linux ps accepts both. macOS uses BSD commands on top of its XNU kernel. Solaris came from System V. Linux startup used to look like System V (runlevels) and now uses targets.",
      analogy: "Picture two school districts with different report cards. Linux accepts both kinds of report card, and then added its own system as well (systemd).",
      command: "ps -ef | head -n 2; ps aux | head -n 2",
      output: "UID PID PPID ...\nUSER PID %CPU ...",
      explanation: "The same idea in two flag styles. On Linux both work. On some other Unix systems only one does.",
      mistakes: ["Memorizing only ps aux and freezing on AIX/Solaris.", "Assuming systemd exists on BSD or macOS."],
      practices: ["Learn both ps spellings.", "Ask which init is PID 1 before writing service files."],
      prompt: "Which ps form is BSD-style?",
      solution: "ps aux (no dash) is BSD style. ps -ef is UNIX or System V style.",
      q: "Does macOS use systemd?",
      a: "No. macOS uses launchd, so systemd service files and journalctl do not apply. Its commands are often the BSD versions, not GNU.",
      related: ["boot-and-init", "systemd"],
      takeaway: "When a command 'does not work', first ask yourself whether you are on GNU, BSD or plain POSIX.",
    }),
  ],
  distributions: [
    cx({
      id: "how-to-pick-a-distro",
      title: "How to pick a distribution without taking sides",
      simple:
        "People argue about distributions the way they argue about football teams, and almost none of it should affect your choice. If you are learning, use whatever you can install in ten minutes: Ubuntu or Fedora on a spare machine, or any cloud image. The skills transfer almost completely. If you are choosing for work, the question is not which is best but which your team can operate: who knows how to patch it, how long it receives security updates, and whether your vendors support it. A distribution nobody on the team can troubleshoot at 3am is a worse choice than a boring one everybody knows.",
      technical: "Long-term and enterprise: Ubuntu LTS, RHEL, SLES and Debian stable. Fast-moving: Fedora and Arch. Minimal: Alpine (which uses musl and apk). Read-only base systems: Fedora CoreOS and Ubuntu Core. Amazon Linux is a Fedora and RHEL relative tuned for AWS.",
      analogy: "Do not buy a truck because a forum likes trucks. Buy the one your workshop already has spare parts for.",
      command: "grep -E '^(NAME|VERSION|ID)=' /etc/os-release",
      output: "NAME=\"Ubuntu\"\nVERSION=\"24.04.1 LTS\"\nID=ubuntu",
      explanation: "Scripts should read ID and VERSION_ID from this file instead of parsing lsb_release output.",
      mistakes: ["Rebuilding production on Arch because it is 'more Linux'.", "Mixing Debian and RPM packages on one rootfs."],
      practices: ["Match prod in staging.", "Learn one Debian-family and one RPM-family well."],
      prompt: "A bank wants 10 years of security updates. Name a reasonable choice.",
      solution: "RHEL (or Rocky or Alma with a support plan), Ubuntu LTS with extended security updates, or SLES. Not a desktop distribution that updates constantly.",
      q: "What is a rolling release?",
      a: "Packages are updated all the time, with no big version jumps (Arch, and openSUSE Tumbleweed). Great for having the latest software, but harder when production needs to stay fixed.",
      related: ["package-managers", "production-linux"],
      takeaway: "Choosing a distribution is about support and packaging, not about personality.",
    }),
    cx({
      id: "same-kernel-different-tools",
      title: "Same kernel, different tools",
      simple:
        "Two machines can run exactly the same kernel version and still feel like different operating systems. One installs software with apt and manages services with systemd; another uses apk and OpenRC; a third replaces most of its commands with a single small program called BusyBox, so its ls is not really the same ls at all. Android goes furthest, running the Linux kernel with none of the usual tools and no ordinary shell. This is why experience does not always transfer cleanly between systems, and why a program compiled on one can refuse to start on another despite both being Linux.",
      technical: "The userland can be swapped out on its own: glibc or musl, GNU coreutils or BusyBox, systemd or OpenRC or runit. Android uses the Linux kernel with its own Bionic C library and none of the GNU tools.",
      analogy: "Same engine, different dashboard. The speedometer (system calls) looks much the same, but the buttons (apt versus dnf) do not.",
      command: "ldd --version 2>&1 | head -n 1; ls /bin/ls; readlink -f /bin/sh",
      output: "ldd (Ubuntu GLIBC) ...\n/bin/ls\n/usr/bin/dash",
      explanation: "This machine uses glibc, GNU ls, and dash as /bin/sh. Alpine would show musl and BusyBox instead.",
      mistakes: ["Assuming /bin/sh is Bash.", "Assuming useradd flags match on every distro."],
      practices: ["Check readlink /bin/sh in CI.", "Use posix sh in container entrypoints when you can."],
      prompt: "Why might apk add fail on Ubuntu?",
      solution: "apk is Alpine's package manager, and Ubuntu uses apt. Knowing the kernel is Linux is not enough.",
      q: "Is Android a Linux distribution?",
      a: "It uses the Linux kernel with a different userland: Bionic instead of glibc, toybox instead of GNU tools, and no systemd. People still say Android runs on the Linux kernel.",
      related: ["kernel-and-gnu"],
      takeaway: "Never assume the next Linux machine has the same package manager or the same /bin/sh.",
    }),
  ],
  "kernel-and-gnu": [
    cx({
      id: "licenses-you-will-be-asked",
      title: "Licences you will actually get asked about",
      simple:
        "The kernel is licensed under version 2 of the GPL, and most of the commands around it are GPL or a more permissive variant. What that means in practice has two parts, and people usually only know the first. You may run Linux anywhere, for anything, commercially, without paying anyone: that part is simple. The second part applies only when you distribute software to others: if you ship a product containing a modified kernel, you must make those modifications available. Running a modified kernel on your own servers triggers nothing at all, because you have not distributed it.",
      technical: "The kernel, including many drivers, uses the GPLv2 copyleft licence. In userland you will also see CDDL, MIT and Apache. Closed-source kernel modules cause both legal and technical trouble, and they mark the kernel as 'tainted'.",
      analogy: "If you serve the dish, the kitchen recipe (the kernel) must stay open. The name of your restaurant (your app) can still be your own.",
      command: "uname -r; cat /proc/sys/kernel/tainted",
      output: "6.8.0-40-generic\n0",
      explanation: "A non-zero tainted value usually means closed-source modules are loaded or there was an earlier kernel error. Support teams ask for this number.",
      mistakes: ["Pasting a proprietary .ko from a random site.", "Confusing 'open source' with 'public domain'."],
      practices: ["Prefer in-tree or distro-signed modules.", "Record licenses when you vendor binaries."],
      prompt: "Can you sell a product that runs Linux?",
      solution: "Yes, and many appliances do. If you distribute a modified kernel, you must still meet the GPL's terms for that kernel.",
      q: "What does a 'tainted' kernel mean?",
      a: "The kernel has loaded something from outside the main kernel tree (often a closed-source module) or has hit an earlier error. It is a hint for support teams, not a sign of a virus.",
      related: ["architecture"],
      takeaway: "The kernel source is free in the sense of freedom. Still, read the licences before you ship a device.",
    }),
    cx({
      id: "gnu-coreutils-vs-busybox",
      title: "GNU coreutils versus BusyBox",
      simple:
        "The everyday commands are not part of the system; they are programs, and more than one group has written versions of them. On a mainstream distribution they are the GNU versions, which are full-featured and accept long descriptive options. On Alpine, on routers, and inside small container images they are usually BusyBox: a single program that pretends to be about four hundred commands, each a trimmed-down version with the common options and not much else. It exists because it fits in a few hundred kilobytes rather than tens of megabytes, and that trade-off is why scripts can fail there.",
      technical: "BusyBox commands are built to be tiny, so some flags are missing (there is no ls --group-directories-first, for example). Buildroot and embedded Linux use BusyBox by default. 'Distroless' images may have almost no shell at all.",
      analogy: "A Swiss Army knife compared with a full toolbox. Both can cut, but the toolbox has more attachments.",
      command: "ls --version 2>&1 | head -n 1",
      output: "ls (GNU coreutils) 9.4",
      explanation: "If this gives an error, you may be on BusyBox or BSD ls. Adjust your scripts to match.",
      mistakes: ["Using GNU-only find -printf in an Alpine CI image.", "Assuming wget exists; some images have only curl, or neither."],
      practices: ["Pin the base image.", "Use POSIX flags in shared scripts."],
      prompt: "You wrote ls --color=always in a backup script. Name one environment where it breaks.",
      solution: "Probably BusyBox ls, or BSD ls on macOS. They may not accept the long option.",
      q: "Why do container images stay small?",
      a: "They leave out the GNU tools, documentation and language files, and often use musl plus BusyBox or just one self-contained program. The kernel is still the host's Linux kernel.",
      related: ["distributions", "production-linux"],
      takeaway: "Always know whether the box is GNU, BusyBox, or BSD before you paste a command.",
    }),
  ],
};
