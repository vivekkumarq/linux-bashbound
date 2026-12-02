import type { Concept, Topic } from "../types";
import { extraConcepts } from "./extraConcepts";

function concept(c: Concept): Concept {
  return c;
}

function topic(t: Topic): Topic {
  return t;
}

const manRef = { label: "Linux man-pages project", href: "https://www.kernel.org/doc/man-pages/" };
const posixRef = { label: "POSIX.1-2017 (Open Group)", href: "https://pubs.opengroup.org/onlinepubs/9699919799/" };
const systemdRef = { label: "systemd documentation", href: "https://www.freedesktop.org/software/systemd/man/" };
const kernelRef = { label: "Linux kernel documentation", href: "https://docs.kernel.org/" };

const baseTopics: Topic[] = [
  topic({
    slug: "what-is-linux",
    title: "What is Linux?",
    level: 0,
    difficulty: "Beginner",
    minutes: 18,
    summary:
      "Strictly speaking, Linux is only the kernel, the part that talks to the hardware. A system you can actually use is that kernel plus everything around it (the shell, the commands, the libraries), packed together as a distribution.",
    why: "Every later topic expects you to know what the kernel does and what a distribution adds around it.",
    prerequisites: [],
    references: [kernelRef, { label: "GNU Operating System", href: "https://www.gnu.org/" }],
    concepts: [
      concept({
        id: "os",
        title: "What is an operating system?",
        simple:
          "An operating system sits between the programs you run and the machine itself. Without one, every program would have to drive the hardware on its own, know the exact model of your disk, and somehow agree with every other program about who gets the processor. The operating system handles all of that in one place. It decides which program runs next, hands out memory and takes it back, makes every storage device look the same to programs, and stops programs from reading each other's memory. Programs no longer talk to hardware. They ask the operating system instead.",
        technical: "A general-purpose OS gives you process isolation, virtual memory, a filesystem interface, device drivers and system calls. User programs are not supposed to program the hardware directly.",
        analogy: "Think of the OS as the building manager and applications as tenants. Tenants ask for electricity and water. They do not rewire the mains themselves.",
        example: {
          command: "uname -s",
          output: "Linux",
          explanation: "uname asks the kernel for its name. On Linux it prints Linux, and on macOS it prints Darwin. This is the kernel's name, not the name of the desktop you see.",
        },
        mistakes: ["Calling Ubuntu 'an OS' and Linux 'an app'. Ubuntu is a distribution built on top of the Linux kernel.", "Thinking you need a graphical desktop. Most servers do not have one at all."],
        practices: ["Keep kernel, userland and distribution as three separate words in your head.", "Use uname and /etc/os-release to find out what a machine is running."],
        exercise: { prompt: "On any Unix-like system, run uname -s and cat /etc/os-release if it exists. Write one sentence naming the kernel and the distribution.", solution: "For example: the kernel is Linux, and the distribution is Ubuntu 24.04, shown as PRETTY_NAME in os-release." },
        interview: { question: "Is Linux an operating system or a kernel?", answer: "Strictly, Linux is a kernel. A complete system is Linux plus userland (often the GNU tools), packed together as a distribution. In everyday speech people say 'Linux' for the whole thing." },
        related: ["linux-vs-unix", "kernel-and-gnu"],
        whereUsed: ["Every server, Android phone, container host and supercomputer that runs a Linux kernel."],
      }),
      concept({
        id: "kernel-vs-userland",
        title: "Kernel, userland, distribution",
        takeaway: "The kernel talks to the hardware. Userland is everything else you can run. A distribution is one team's chosen mix of the two.",
        simple:
          "People use these three words all the time and rarely explain them, so here they are in plain terms. The kernel is the one program allowed to drive the hardware. It shares the processor between your programs, hands out memory, and controls the disks and the network card. Userland is everything else: the shell you type into, commands like ls and cp, the libraries programs depend on, the login screen. A distribution is one particular kernel plus one particular userland, chosen and packaged by someone so the whole thing installs and boots. Ubuntu is a distribution. Linux is the kernel inside it.",
        technical:
          "These words exist because the two halves really are separate, and the same kernel shows up under very different userlands. Ubuntu pairs it with the GNU tools and glibc. Alpine pairs it with BusyBox and musl, which is why a program built on Ubuntu often will not start on Alpine. Android uses neither and has no normal shell by default. All three run the Linux kernel. So when someone says a program runs on Linux, that is only half the story until you know which userland. The kernel's interface stays stable, but the userland does not.",
        analogy:
          "The kernel is the engine and gearbox. You need it, but you never touch it directly. Userland is the dashboard, pedals, radio and seats, the parts you actually use. A distribution is the finished car a maker decided to sell, with its own choice of each part.",
        example: {
          command: "ls /boot/vmlinuz-* && which ls",
          output: "/boot/vmlinuz-6.8.0-40-generic\n/usr/bin/ls",
          explanation:
            "The first path is the kernel itself, a single compressed file that the bootloader loads. The second is an ordinary program in an ordinary folder, and you could delete it. That is the whole difference in two lines: one file runs the machine, and everything else is software you can replace.",
        },
        mistakes: [
          "Using the word Linux for all three meanings in one sentence, which confuses everyone, including you.",
          "Expecting a program built on one distribution to run on any Linux. It depends on the userland, especially the C library.",
        ],
        practices: [
          "When you report a problem, name the distribution and its version, not just 'Linux'. The kernel is rarely the part that differs.",
          "Keep the three words apart when you talk. It is the quickest way to sound like someone who has actually run a system, not just read about one.",
        ],
        exercise: {
          prompt: "Run uname -r for the kernel and cat /etc/os-release for the distribution. Then run which bash to find a userland program on disk.",
          solution:
            "uname -r shows a kernel release such as 6.8.0-40-generic. os-release names the distribution, for example Ubuntu 24.04. And bash turns out to be /usr/bin/bash, an ordinary file. Kernel, distribution, userland: one command for each.",
        },
        interview: {
          question: "What is the difference between the kernel and userland?",
          answer:
            "The kernel runs in privileged mode and controls the hardware: scheduling, memory, drivers and filesystems. Userland is every program outside it. Those programs run without special privileges and can only reach the hardware by making system calls. The two can be swapped independently, which is why Ubuntu, Alpine and Android can all run the Linux kernel with completely different userlands.",
        },
        related: ["architecture", "kernel-and-gnu"],
        whereUsed: ["Explaining to a teammate why their Ubuntu-built program exits straight away inside an Alpine container."],
      }),
      concept({
        id: "linux-kernel",
        title: "The Linux kernel",
        simple:
          "The kernel is the one program with real power over the machine. It loads at boot and keeps running until shutdown, and only it may give orders to the hardware. Everything else (your shell, your browser, the login screen) runs with limited rights and has to ask the kernel for anything real. The kernel does the jobs no program can be trusted to do for itself: choosing which process gets the processor next, handing out and taking back memory, reading and writing disks, and moving network packets. Linux is one such kernel, and the name refers to exactly this program.",
        technical: "Linux is a monolithic kernel that can load extra modules while running. It handles process scheduling, virtual memory, filesystems, networking and drivers. Its licence is GPLv2 only.",
        analogy: "If user programs are cars, the kernel is the road network and the traffic rules. You get around by going through well-known junctions, which are the system calls.",
        example: {
          command: "uname -r",
          output: "6.8.0-40-generic",
          explanation: "The release string identifies which kernel build is running. Drivers and the files in /lib/modules must match this release.",
        },
        mistakes: ["Trying to edit the kernel for everyday tasks. As a beginner you configure it, and you almost never rebuild it.", "Mixing up the kernel version with the Ubuntu version."],
        practices: ["Write down the output of uname -r in incident tickets.", "Never load random modules from outside the kernel tree on production machines without a review."],
        exercise: { prompt: "Run uname -a and identify kernel name, hostname, release, and architecture fields.", solution: "uname -a prints the system name, host name, kernel release, kernel version and machine type. The order of these fields is documented in uname(1)." },
        interview: { question: "What privilege level does kernel code run at, compared with a program like cat?", answer: "Kernel code runs in the CPU's privileged mode, called kernel space. cat runs in user space and has to use system calls for any input or output." },
        related: ["architecture", "kernel-and-gnu"],
      }),
      concept({
        id: "distro",
        title: "Distributions make a usable system",
        simple:
          "A kernel on its own is not something you can use. A distribution does the work of building everything else into a system that installs and boots. It decides which shell you get, which commands are there, how software is installed and updated, what starts at boot, and how long you get security fixes. Those choices are why Ubuntu feels different from Fedora even though both run Linux. The support policy is the part people most often overlook. It decides whether a machine you set up today still gets patches in three years, and that matters more than any technical difference.",
        technical: "Debian, Fedora, RHEL, Arch, SUSE and others differ in how often they release, how they package software (deb, rpm, pkg), which init system they use (on servers almost all use systemd), and whether you can buy support. The kernel can be much the same while the userland choices differ.",
        analogy: "The kernel is the engine. A distribution is the whole car: gearbox, dashboard and dealer warranty included.",
        example: {
          command: "cat /etc/os-release",
          output: "NAME=\"Ubuntu\"\nID=ubuntu\n...",
          explanation: "os-release is the portable way for a script to find out which distribution it is on. It is more reliable than parsing the output of lsb_release.",
        },
        mistakes: ["Assuming a command exists on every distribution, for example apt, dnf or pacman.", "Assuming /bin/sh is Bash."],
        practices: ["In production scripts, stick to POSIX features and packages your distribution documents.", "Read os-release in automation."],
        exercise: { prompt: "Name three distributions and their package managers.", solution: "Debian and Ubuntu use apt and dpkg. Fedora and RHEL use dnf and rpm. Arch uses pacman." },
        interview: { question: "Why do production teams stick to one chosen distribution?", answer: "For a stable binary interface and long support, a clear security update policy, certified hardware and cloud images, and a known set of packages." },
        related: ["distributions", "package-managers"],
        whereUsed: ["Cloud images, IoT devices, Android (a Linux kernel with a different userland) and supercomputers."],
      }),
    ],
  }),
  topic({
    slug: "linux-vs-unix",
    title: "Linux vs Unix",
    level: 0,
    difficulty: "Beginner",
    minutes: 16,
    summary:
      "Unix is the system built at Bell Labs in 1969, and the family of systems that grew from it. Linux is a kernel written from scratch about twenty years later. It copied the design but none of the code.",
    why: "Manuals, interviewers and error messages mix up the words Unix, POSIX, BSD and Linux as if you already know which is which. They mean four different things.",
    prerequisites: ["what-is-linux"],
    references: [posixRef, { label: "The Unix Heritage Society", href: "https://www.tuhs.org/" }],
    concepts: [
      concept({
        id: "unix-family",
        title: "Where Unix came from",
        takeaway: "Unix is a real system from 1969 and the family that came from it. Linux copied its design, not its code.",
        simple:
          "In 1969 two engineers at Bell Labs built a small operating system called Unix. It was unusually good, and because its source code was shared with universities, people studied it, changed it and built their own versions. Those versions became a family. BSD came out of the University of California, Berkeley. AT&T sold its own line called System V. Companies shipped their own branded versions, such as Sun's Solaris and IBM's AIX. In 1991 a student named Linus Torvalds wrote a new kernel that behaved like Unix but shared none of its code. That kernel is Linux.",
        technical:
          "The split matters for legal reasons, not just history. AT&T's Unix came as licensed source code, and systems built from it inherited those licence terms. That is what the lawsuits of the early 1990s were about. Linux was written separately and released under the GPL, so AT&T had no claim on it. Today The Open Group owns the UNIX trademark. A system may only be called UNIX if it passes certification against the Single UNIX Specification, which costs money. macOS is certified. Linux distributions almost never are, so the correct word for Linux is Unix-like.",
        analogy:
          "Think of Unix as a family of languages. The old systems are languages that came from a shared parent and inherited the same words. Linux is a language someone built on purpose so its speakers could understand the rest of the family: same grammar, same words, but no shared ancestor.",
        example: {
          command: "uname -s",
          output: "Linux",
          explanation:
            "uname reports the kernel's name. Here it prints Linux, on a Mac it prints Darwin, and on FreeBSD it prints FreeBSD. All three are Unix-like and run most of the same commands, which is the whole point of the family likeness.",
        },
        mistakes: [
          "Saying Linux is Unix in the trademark sense. It behaves like Unix but has never been certified as UNIX, and an interviewer may be checking that you know the difference.",
          "Thinking macOS is built on Linux. It is not. It comes from BSD, a separate branch of the same family.",
        ],
        practices: [
          "Say Unix-like when you mean how a system behaves, and UNIX only when you mean the official certification.",
          "When documentation calls a feature a GNU extension, read it as: this will not be there on a Mac or a BSD server.",
        ],
        exercise: {
          prompt: "Run uname -s on every machine you have access to, including a Mac if you have one. Note what each prints.",
          solution:
            "Linux on any Linux distribution, Darwin on macOS, and FreeBSD or OpenBSD on those systems. The kernels differ, the family is the same, and the same shell commands mostly work on all of them.",
        },
        interview: {
          question: "Is Linux a Unix?",
          answer:
            "Linux is Unix-like. It provides the same interfaces and follows the same design, but it contains no code from the original Bell Labs Unix. Normal Linux distributions are also not certified against the Single UNIX Specification, so they cannot be called UNIX in the trademark sense. In everyday talk people say Unix loosely and mean the whole family.",
        },
        related: ["unix-posix", "kernel-and-gnu"],
        whereUsed: ["Any time a manual, a job advert or a Stack Overflow answer says Unix and you need to work out whether that includes Linux. It usually does."],
      }),
      concept({
        id: "posix-standard",
        title: "POSIX: the agreement that keeps them compatible",
        takeaway: "POSIX is a document, not software. It lists what a Unix-like system must provide, so programs can move from one system to another.",
        simple:
          "Once there were many versions of Unix, the same program would not build on all of them, because each one had drifted. So the IEEE wrote a specification saying what any Unix-like system must provide: these commands must exist, the shell must behave this way, and these functions must be available to C programs. That document is POSIX. You cannot install it. It is a written agreement that system builders follow, and when they do, code written for one system compiles and runs on the next.",
        technical:
          "POSIX stands for Portable Operating System Interface, and the current version is POSIX.1-2017. It describes the C API, the shell language, and a set of required commands with the options they must support. Linux follows it very closely but has never been certified, so the right phrase is POSIX-compatible, not POSIX-certified. You will see the effect in manuals. When a page marks an option as a GNU extension, or says some behaviour is not specified by POSIX, it is telling you that option may not exist anywhere else.",
        analogy:
          "POSIX is the rule book, not a team. It says what a legal serve looks like, so a player trained in one country can walk onto a court in another and still play. It never plays a match itself.",
        example: {
          command: "man 1p printf",
          output: "PRINTF(1P)   POSIX Programmer's Manual   PRINTF(1P)",
          explanation:
            "Sections ending in p are the POSIX pages. They show what the standard promises. Compare it with man 1 printf, the GNU version on your machine, which has extra options. Anything in the second page that is not in the first may be missing on other systems.",
        },
        mistakes: [
          "Treating POSIX as a program or a package. There is nothing to install. It is a written specification.",
          "Assuming a flag is portable because it works on your machine. Your machine is almost certainly running the GNU versions, which accept the most options.",
        ],
        practices: [
          "If a script must run anywhere, start it with #!/bin/sh and test it with dash or busybox sh. They reject most non-standard syntax.",
          "Check man 1p before you rely on an option in a script that will run on machines you do not know.",
        ],
        exercise: {
          prompt: "Compare man 1 printf with man 1p printf if the POSIX pages are installed. List one option present in the GNU page and absent from the POSIX one.",
          solution:
            "GNU printf has --help and --version, which POSIX does not require. If the 1p pages are missing on your system, install the manpages-posix package or read the specification online.",
        },
        interview: {
          question: "What is POSIX and why would you care?",
          answer:
            "It is a standard that lists what a Unix-like system must provide: the C API, the shell language and the required commands. It matters because it defines the portable part. A script that only uses POSIX features will run on Linux, macOS and BSD alike. Once it uses GNU extensions, it only works on GNU systems.",
        },
        related: ["unix-posix", "bash-scripting"],
        whereUsed: ["Writing install scripts that must run on a machine you do not know, and any CI pipeline that builds on both Linux and macOS."],
      }),
      concept({
        id: "gnu-vs-bsd-tools",
        title: "Why the same command behaves differently",
        takeaway: "Most Linux commands are the GNU versions, and macOS ships the BSD ones. The names are the same, but the options differ.",
        simple:
          "The commands you type are not part of the kernel. They are ordinary programs, and more than one group has written them. Linux systems almost always ship the GNU versions. Macs and BSD systems ship the BSD versions. Both have the same names and do the same jobs, but they accept different options. That is why a command copied from a tutorial works on your laptop and fails on a teammate's Mac. The error makes it look as if the command is missing, when really it is just a different version of it.",
        technical:
          "These commands break most often. sed -i needs a suffix argument on BSD, but the suffix is optional on GNU. date uses -d on GNU and -v on BSD, with completely different syntax. readlink -f is missing on older macOS. Long options starting with a double dash are widely supported by GNU and mostly not by BSD. If you install GNU coreutils on a Mac with Homebrew, you get both sets. The GNU ones start with g (gsed, gdate) unless you add the gnubin folder to your PATH.",
        analogy:
          "Two companies both make a tool called a drill. Both drill holes. But the bits do not fit each other's drills, and one manual will not help you use the other.",
        example: {
          command: "sed --version | head -1",
          output: "sed (GNU sed) 4.9",
          explanation:
            "On Linux this prints a GNU version line. On macOS the same command fails, because BSD sed does not know --version and calls it an illegal option. That failure is the fastest way to tell which version you have.",
        },
        mistakes: [
          "Spending an hour debugging a script on a Mac before realising the tool is a different version, not a broken install.",
          "Using sed -i in a script that is meant to be portable. It is the most common thing that breaks between Linux and macOS.",
        ],
        practices: [
          "Before you blame your syntax on an unfamiliar machine, run the command with --version to see which version you are dealing with.",
          "In portable scripts, use sed -i.bak and delete the backup file afterwards. That works on both.",
        ],
        exercise: {
          prompt: "Run ls --version. Then look up what the equivalent would print on a BSD system.",
          solution:
            "GNU ls prints a version banner. BSD ls treats --version as an unknown option, prints a usage error and exits with a non-zero code. It has no version flag at all.",
        },
        interview: {
          question: "A script works on your Linux box and fails on a Mac. Where do you look first?",
          answer:
            "Which version of the tools is being used. Linux ships GNU coreutils and macOS ships the BSD ones, and their options differ. sed -i and date are the usual problems. I would check with --version, then either rewrite the script to use only the portable options or install the GNU tools on the Mac.",
        },
        related: ["kernel-and-gnu", "bash-scripting"],
        whereUsed: ["Any build script, Makefile or CI job that has to run on both Linux and macOS runners."],
      }),
    ],
  }),
  topic({
    slug: "distributions",
    title: "Linux distributions",
    level: 0,
    difficulty: "Beginner",
    minutes: 14,
    summary: "When you pick a distribution family, you also pick a package format, a release style and a default way of running the system.",
    why: "The commands for installing software, and some file paths, change from one family to another.",
    prerequisites: ["what-is-linux"],
    references: [{ label: "Debian Policy", href: "https://www.debian.org/doc/debian-policy/" }],
    concepts: [
      concept({
        id: "families",
        title: "Major families",
        simple:
          "There are hundreds of distributions but only a few families, and everything inside a family works in much the same way. The Debian family (Ubuntu, Mint, Raspberry Pi OS) installs software from .deb packages using apt. The Red Hat family (Fedora, RHEL, Rocky, Alma) uses .rpm packages and dnf. Arch uses pacman and ships changes all the time instead of in numbered releases. SUSE uses rpm packages like Red Hat but manages them with zypper. Once you learn one member of a family, you know most of the others. That is why the family matters much more than the name.",
        technical: "Enterprise distributions (RHEL, Ubuntu LTS, SLES) promise long support. Fedora and Debian Testing move faster. Immutable systems built on ostree change how you think about packages altogether.",
        analogy: "The same engine (Linux), but different dealers and different service manuals.",
        example: {
          command: "command -v apt || command -v dnf || command -v pacman",
          output: "/usr/bin/apt",
          explanation: "Check which package manager is present instead of hard-coding a distribution name.",
        },
        mistakes: ["Mixing RPM and DEB packages on the same root filesystem.", "Partial upgrades on Arch."],
        practices: ["Use official images in production.", "Keep a staging machine on the same minor release as production."],
        exercise: { prompt: "Write a two-line note: how you would install 'tmux' on Ubuntu vs Fedora.", solution: "On Ubuntu: sudo apt update && sudo apt install tmux. On Fedora: sudo dnf install tmux." },
        interview: { question: "What is an LTS release?", answer: "A long-term support release that gets security updates for years. It is used for servers that need to stay stable." },
        related: ["package-managers"],
        whereUsed: ["Cloud marketplaces offer Ubuntu, RHEL, Amazon Linux and Debian images."],
      }),
    ],
  }),
  topic({
    slug: "kernel-and-gnu",
    title: "Kernel, GNU, and open source",
    level: 0,
    difficulty: "Beginner",
    minutes: 15,
    summary:
      "The programs you type are not part of the kernel. Most of them came from a project called GNU, and their licence is the reason you are allowed to read, change and share the whole system.",
    why: "It explains why manuals keep mentioning GNU, why command options differ between systems, and why anyone is allowed to give all of this away for free.",
    prerequisites: ["what-is-linux"],
    references: [{ label: "GNU/Linux FAQ (FSF)", href: "https://www.gnu.org/gnu/gnu-linux-faq.html" }],
    concepts: [
      concept({
        id: "gnu",
        title: "What GNU is, and why people write GNU/Linux",
        takeaway: "GNU built the programs and Linux is the kernel. Neither was usable without the other.",
        simple:
          "In 1983 Richard Stallman announced a project to build a complete Unix-like system that anyone could use, read, change and share for free. He called it GNU. Over the next years the project produced a huge amount of software: the bash shell, the C compiler, and the text tools you use all the time, such as ls, cp, grep and cat. What it never finished was the kernel. Meanwhile, Linus Torvalds had written a working kernel but had nothing to run on it. The two halves fitted together, and that combination is what everyone now calls Linux. Because most of the programs came from GNU, some people say the honest name is GNU/Linux.",
        technical:
          "The naming argument is a real disagreement, not nitpicking, and it is worth one sentence in an interview. The Free Software Foundation, which runs GNU, argues that the userland is the bigger part of the work and deserves to be named. Most of the industry just says Linux for the whole system. The useful part for you is the technical point behind it: userland and kernel really can be separated. Alpine Linux swaps GNU coreutils for BusyBox and glibc for musl. Android replaces almost all of it. All three use the Linux kernel with very different userlands, and a program built for one may not run on another.",
        analogy:
          "One company built the engine and another built the rest of the car: the seats, the steering wheel, every control you touch. Arguing about whose name goes on the badge is fair. Driving it needs both.",
        example: {
          command: "ls --version | head -n 1",
          output: "ls (GNU coreutils) 9.4",
          explanation:
            "The program tells you which family it belongs to. On Alpine the same command prints a BusyBox banner, and on a Mac it fails completely because BSD ls has no --version flag. Three systems, three versions of the same command.",
        },
        mistakes: [
          "Assuming every Linux system has GNU long options such as --help. Small container images often do not.",
          "Assuming glibc is the only C library. Alpine uses musl, and that is usually why a program that runs on Ubuntu exits straight away in an Alpine container.",
        ],
        practices: [
          "When you choose a container base image, find out whether it uses glibc or musl before you compile anything for it.",
          "If a command behaves strangely on an unfamiliar machine, check which version it is before you assume you typed it wrong.",
        ],
        exercise: {
          prompt: "Run ls --version and bash --version. Then run the same thing inside an Alpine container if you have Docker available.",
          solution:
            "On a mainstream distribution both report GNU. Alpine reports BusyBox for ls and may not have bash at all, only the smaller ash shell. That is why scripts that start with #!/bin/bash fail there.",
        },
        interview: {
          question: "What does GNU/Linux refer to?",
          answer:
            "A system made of the GNU userland (the shell, the compiler and the core tools) running on the Linux kernel. The name exists because the two came from separate projects and were put together. The difference is real, because systems like Android and Alpine use the Linux kernel with a userland that is not GNU.",
        },
        related: ["linux-vs-unix", "what-is-linux"],
        whereUsed: ["Choosing a Docker base image, and working out why a program built on one distribution will not start on another."],
      }),
      concept({
        id: "free-software",
        title: "What open source actually gives you",
        takeaway: "Free here means free to use, read, change and share. It is not about price, and most of this software is also sold commercially.",
        simple:
          "Free software does not mean software that costs nothing. It means you are allowed to do four things with it: run it for any purpose, read how it works, change it, and give copies to others. Price is a separate question. Red Hat sells Linux for a lot of money, and that is completely legal. The confusion comes from English, where free means both 'no cost' and 'no restrictions'. Some people say open source instead, partly to avoid that confusion.",
        technical:
          "Open source and free software cover almost the same licences, with a different focus. The Free Software Foundation sees it as a question of users' rights. The Open Source Initiative sees it as a way of building better software. In practice the licence lists overlap almost completely, and people often say FOSS to cover both. What matters day to day is that you can get the source for everything on a standard Linux system. When a tool misbehaves you can read its code instead of guessing, and you can patch and rebuild it without asking anyone.",
        analogy:
          "Think of a restaurant that publishes its recipes. You can still pay for the meal, and often you will. The point is that nothing stops you from cooking it yourself or changing the seasoning.",
        example: {
          command: "apt-get source coreutils",
          output: "Reading package lists... Done\nNeed to get 5,796 kB of source archives.",
          explanation:
            "On Debian and Ubuntu this downloads the real source code of the commands you use every day. There is no sign-up and no licence key. That is what free means here in practice.",
        },
        mistakes: [
          "Reading free as 'costs nothing' and deciding that paid Linux support makes no sense.",
          "Assuming open source means you can do anything you like. Every licence has conditions, and ignoring them in a product you ship is a real legal problem.",
        ],
        practices: [
          "Read the LICENSE file before you bundle someone else's program or library into something you distribute.",
          "When a tool does something the manual does not explain, remember that the source code is available. Reading it is often faster than guessing.",
        ],
        exercise: {
          prompt: "Find the licence of a package installed on your system, for example with dpkg -s bash or rpm -qi bash.",
          solution:
            "bash is GPLv3. The package details name the licence, and the full text is usually in /usr/share/doc/<package>/copyright or /usr/share/licenses.",
        },
        interview: {
          question: "Does open source mean the software is free of charge?",
          answer:
            "No. It means you can run, read, change and share it. Price is a separate matter: commercial distributions charge for support and certification. The word free is about freedom, which is why many people say open source instead, or 'free as in speech, not free as in beer'.",
        },
        related: ["package-managers"],
        whereUsed: ["Any time your employer asks whether a library can be used in a product you ship."],
      }),
      concept({
        id: "gpl-vs-permissive",
        title: "GPL and BSD: the clause that split the industry",
        takeaway: "The GPL requires you to pass the same freedoms on. BSD-style licences do not. That one difference decided who built what.",
        simple:
          "There are two broad kinds of open source licence. The GPL, which the Linux kernel uses, says: do what you like, but if you share a modified version, you must release your changes under the same terms. The BSD and MIT licences say: do what you like, just give us credit. You can put the code into a closed, paid product and never share anything back. Both are truly open source. They just disagree about whether the freedom must be passed on to the next person.",
        technical:
          "This one clause explains a lot of computing history. Apple built macOS on code from BSD because that licence allowed a closed product. It could not have done the same with the Linux kernel without publishing its changes. Router and phone makers that ship Linux must publish their kernel changes, which is why you can often find the source code for your home router. This rule is called copyleft, a play on the word copyright. Note where it stops: the GPL applies when you distribute the software, not when you use it. Running a modified kernel on your own servers does not oblige you to publish anything.",
        analogy:
          "Two people lend you a recipe. One only asks you to say where you got it. The other says you can change it freely, but if you give your version to anyone, they must be just as free to change it as you were.",
        example: {
          command: "head -n 4 /usr/share/doc/linux-base/copyright",
          output: "This package was debianized by...\nLicense: GPL-2",
          explanation:
            "The kernel is licensed under GPL version 2 only, not later versions. That detail matters when people argue about which licences can be combined, which is why the documentation names the version instead of just saying GPL.",
        },
        mistakes: [
          "Believing the GPL makes you publish code you only run inside your company. It only applies when you give the software to someone else.",
          "Treating all open source licences as the same when choosing a dependency for a paid product. They are not, and the difference is the whole point.",
        ],
        practices: [
          "Check a dependency's licence before you build it into something you ship, not afterwards.",
          "If you change the kernel or a GPL tool and ship a device that contains it, plan to publish those changes. It is a condition of the licence, not a favour.",
        ],
        exercise: {
          prompt: "Look up the licence of the Linux kernel and of FreeBSD. Write one sentence on what a company shipping a closed product could do with each.",
          solution:
            "Linux is GPLv2, so a company shipping a modified kernel must publish its changes. FreeBSD uses a permissive licence, so a company can put the code into a closed product and publish nothing. That is roughly what Apple and Sony did.",
        },
        interview: {
          question: "What is the practical difference between the GPL and the BSD licence?",
          answer:
            "The GPL is copyleft: if you share a modified version, your changes must use the same licence. BSD and MIT are permissive and let the code go into closed products. That is why Apple could base macOS on BSD code, and why device makers that ship Linux must publish their kernel patches.",
        },
        related: ["linux-security"],
        whereUsed: ["Licence review before shipping any product that contains Linux, which includes most consumer hardware."],
      }),
    ],
  }),
  topic({
    slug: "architecture",
    title: "Linux architecture",
    level: 0,
    difficulty: "Beginner",
    minutes: 20,
    summary: "Applications talk to the kernel through system calls, and the kernel talks to the hardware. The shell is just another user program.",
    why: "This picture is what makes permissions, processes and containers make sense.",
    prerequisites: ["what-is-linux"],
    references: [kernelRef],
    concepts: [
      concept({
        id: "spaces",
        title: "User space and kernel space",
        simple:
          "The processor can run code in two modes, and the hardware enforces the difference. Your programs run in the restricted mode, called user space. They can do arithmetic and use their own memory, but they cannot read a disk, send a network packet or look inside another program's memory. The kernel runs in the privileged mode, where all of that is allowed. This is the most important fact about how the system is built. It is why one crashing program does not bring down the whole machine, why clever code cannot get around permissions, and why everything real a program does is a request, not an order.",
        technical: "A system call switches into the kernel using a special syscall instruction. Returning to user space drops the extra privileges again. Shared libraries such as glibc wrap system calls in normal C functions.",
        analogy: "User space is the bank lobby and kernel space is the vault. You hand over a request form (a system call). You never walk into the vault yourself.",
        example: {
          command: "man 2 read",
          output: "READ(2)  Linux Programmer's Manual",
          explanation: "Section 2 of the manual covers system calls and section 3 covers library functions. read(2) is the kernel interface, while fread(3) belongs to the C library.",
        },
        mistakes: ["Thinking the shell is the same thing as the kernel.", "Thinking sudo runs your program in kernel space. It still runs in user space, just as uid 0."],
        practices: ["When something fails with EPERM, ask which system call failed and which user it ran as.", "Use strace to see the system calls a program makes when you are debugging a strange failure."],
        exercise: { prompt: "Open man 2 intro if available, or man syscalls. List three syscalls used when running cat file.", solution: "You will usually see openat or open, read, write and close, plus execve to start cat." },
        interview: { question: "Does root run in kernel space?", answer: "No. Root is uid 0 in user space, with permission to make privileged system calls. Kernel space is a CPU privilege level, not a user id." },
        related: ["boot-and-init"],
        whereUsed: ["Security models, containers (which are still ordinary user processes inside namespaces), and eBPF (small programs that run inside the kernel after a safety check)."],
      }),
    ],
  }),
  topic({
    slug: "boot-and-init",
    title: "Boot process and init",
    level: 0,
    difficulty: "Intermediate",
    minutes: 22,
    summary: "The firmware loads a bootloader, the bootloader loads the kernel, and the kernel starts PID 1, which is usually systemd.",
    why: "You cannot fix a machine that will not boot unless you know this sequence.",
    prerequisites: ["architecture"],
    references: [systemdRef, kernelRef],
    concepts: [
      concept({
        id: "boot",
        title: "From firmware to PID 1",
        simple:
          "Starting a Linux machine is a chain of handovers. Each stage loads the next one and then steps aside. When you press the power button, firmware built into the motherboard runs and looks for something it can boot. It finds a bootloader, whose only job is to load the kernel into memory and start it. The kernel sets up the hardware but still cannot reach the real disk, so it uses a small temporary filesystem in memory to find it and unlock it. Once the real root filesystem is mounted, the kernel starts the first proper program. That program gets process number 1 and starts everything else.",
        technical: "UEFI loads an EFI program. GRUB loads the kernel (vmlinuz) and the initrd. The kernel unpacks the initramfs and runs /init from it to find the root disk. It then switches to the real root with switch_root and runs /sbin/init. On most distributions that is systemd.",
        analogy: "Think of opening a shop. You unlock the building (firmware), turn on the lights (bootloader), and the manager arrives (kernel). The manager then puts a floor supervisor in charge (PID 1).",
        example: {
          command: "ls /boot | head",
          output: "vmlinuz-6.8.0-40-generic\ninitrd.img-6.8.0-40-generic",
          explanation: "On traditional layouts the kernel image and initramfs live in /boot. Some UEFI systems use a separate EFI system partition instead, or as well.",
        },
        mistakes: ["Editing GRUB without keeping at least one entry that still boots.", "Mixing up initramfs problems with root password problems."],
        practices: ["Keep one known-good kernel.", "Use journalctl -b -1 to read the logs from the previous boot."],
        exercise: { prompt: "Run systemd-analyze blame if systemd is PID 1. What unit took the longest?", solution: "systemd-analyze blame lists services by how long they took to start. Network or disk setup is often the slowest." },
        interview: { question: "What is special about PID 1?", answer: "It is the first user-space process and the ancestor of all the others. It adopts processes whose parent has died. If PID 1 exits, the kernel panics. On Linux it also cleans up the zombies of those adopted processes." },
        related: ["systemd"],
        whereUsed: ["Cloud-init, kernel upgrades, encrypted root disks, and machines that boot their root filesystem over NFS."],
      }),
    ],
  }),
  topic({
    slug: "directory-map",
    title: "Directory structure (FHS)",
    level: 0,
    difficulty: "Beginner",
    minutes: 20,
    summary: "Linux paths follow an agreement: /etc holds settings, /var holds changing data, /usr holds installed software, and /home holds people's files.",
    why: "You stop getting lost, and you stop putting logs in /usr.",
    prerequisites: ["what-is-linux"],
    references: [{ label: "Filesystem Hierarchy Standard", href: "https://refspecs.linuxfoundation.org/FHS_3.0/fhs/index.html" }],
    concepts: [
      concept({
        id: "fhs",
        title: "The tree",
        simple:
          "Everything on a Linux system hangs off one tree that starts at /. There are no drive letters. A second disk, a USB stick or a network share does not get its own name. It is attached at some folder inside the existing tree, and its contents show up there. That is why a path means the same thing no matter which physical device holds it, and why moving data to a bigger disk can go unnoticed by every program using it. The layout under / follows a published convention, which is what lets you find your way around a machine you have never logged into before.",
        technical: "The Filesystem Hierarchy Standard (FHS) defines /bin, /sbin, /usr, /etc, /var, /tmp, /home, /opt, /boot, /dev, /proc, /sys and /run. On systems with a merged /usr, /bin is just a link to /usr/bin.",
        analogy: "Think of a city map. /etc is the town hall records, /var the warehouses, /home the houses, /tmp the leftover flyers, and /proc a live dashboard that is not stored on disk at all.",
        example: {
          command: "ls -ld /etc /var /usr /home /tmp /proc /sys /dev /run /boot",
          output: "drwxr-xr-x ... /etc\n...",
          explanation: "You should be able to say what each of these folders is for before you move on.",
        },
        mistakes: ["Treating files in /proc as normal disk files and trying to back them up.", "Filling / with logs because the app writes to /opt and /var was never given its own partition."],
        practices: ["Keep app data that must survive restarts in /var or on a dedicated mount.", "Use /run for temporary files that only matter while the system is running."],
        exercise: { prompt: "Where should a web app put: its binary, its config, its logs, its PID file?", solution: "Put the program in /usr/bin, /usr/local/bin or /opt/app. Put its settings in /etc/app, its logs in /var/log/app, and its PID file in /run/app.pid." },
        interview: { question: "What is stored in /proc?", answer: "A virtual filesystem that shows the state of the kernel and of each process: PIDs, mounts, and kernel settings under /proc/sys. It is not a disk filesystem for storing documents." },
        related: ["fhs-deep-dive"],
      }),
    ],
  }),
  topic({
    slug: "help-systems",
    title: "man, info, and --help",
    level: 0,
    difficulty: "Beginner",
    minutes: 12,
    summary: "Your system comes with its own documentation. Learn how its sections work and you can answer most questions yourself.",
    why: "This is how experienced people answer 'what does this flag do' without searching the web.",
    prerequisites: ["what-is-linux"],
    references: [manRef],
    concepts: [
      concept({
        id: "mansec",
        title: "Manual sections",
        simple:
          "The manual is split into numbered sections, because the same name can mean different things. Section 1 holds commands you type. Section 2 holds the kernel's system calls. Section 5 describes file formats. Section 8 holds admin tools. So there is one page for the passwd command and another for the passwd file, and both are rightly called passwd. Opening the wrong one is a common source of confusion. Giving the section number picks the one you want. The number in brackets after a name, as in printf(3), is how documentation tells you which one it means.",
        technical: "1 is user commands, 2 system calls, 3 library functions, 4 devices, 5 file formats, 6 games, 7 overviews and other topics, 8 admin commands.",
        analogy: "Think of a library with numbered wings. The same title can sit in different wings.",
        example: {
          command: "man man",
          output: "MAN(1) ...",
          explanation: "Learn to move around: type /word to search, n for the next match, q to quit. On many systems the page viewer is less.",
        },
        mistakes: ["Only ever using --help and missing the fuller explanation in the man page.", "Ignoring SEE ALSO."],
        practices: ["man 7 man-pages if installed.", "Use apropos with a keyword when you have forgotten a command's name."],
        exercise: { prompt: "Open man 5 passwd and man 1 passwd (if present). What is the difference?", solution: "passwd(5) describes the fields in /etc/passwd. passwd(1) is the command that changes passwords." },
        interview: { question: "How do you find a man page when you have forgotten the command name?", answer: "Run apropos or man -k with a keyword, then open the page with the matching name." },
        related: ["bash-basics"],
      }),
    ],
  }),
  topic({
    slug: "terminal-shell",
    title: "Terminal, console, and shell",
    level: 1,
    difficulty: "Beginner",
    minutes: 16,
    summary: "The terminal shows text on screen. The shell understands what you type. They are two different programs.",
    why: "Clears up confusion about prompts, SSH and 'the command line'.",
    prerequisites: ["what-is-linux"],
    references: [posixRef],
    concepts: [
      concept({
        id: "tty",
        title: "Terminal vs shell",
        simple:
          "Two separate programs are involved when you type a command, and keeping them apart clears up a lot of confusion. The terminal is the window. It draws text, picks up your keystrokes and knows nothing about Linux commands. The shell is a program running inside it. It reads what you typed, works out which command you meant, runs it and prints the result. The two talk through a channel the kernel provides. Because they are separate, you can swap either one (a different terminal app or a different shell) without the other noticing, and an SSH session behaves just like a local window.",
        technical: "Linux shows terminals as tty or pts devices. SSH creates a pseudoterminal (pty), and the shell reads its input from it. Programs like vim take over the terminal to read every key press directly.",
        analogy: "The terminal is the telephone. The shell is the person on the other end. The programs you start are specialists that person calls in.",
        example: {
          command: "ps -o pid,tty,cmd",
          output: "PID  TT       CMD\n1234 pts/0    bash",
          explanation: "pts/0 is your pseudoterminal. Background services often show '?' because they have no terminal attached.",
        },
        mistakes: ["Calling Bash 'the terminal'.", "Assuming you need a graphical desktop to get a shell. SSH is enough."],
        practices: ["Later on, learn one terminal multiplexer such as tmux for working on remote machines.", "Know the difference between Ctrl-C (stop, SIGINT), Ctrl-Z (pause, SIGTSTP) and Ctrl-D (end of input)."],
        exercise: { prompt: "Run tty and echo $SHELL. What do they tell you?", solution: "tty prints the terminal device. SHELL holds the path of your login shell, which may not be the shell you are running right now." },
        interview: { question: "What is a pty?", answer: "A pair of pseudoterminal devices used by terminal apps and SSH, so programs think they are talking to a real hardware terminal." },
        related: ["bash-basics"],
      }),
    ],
  }),
  topic({
    slug: "bash-basics",
    title: "Bash commands, arguments, and the prompt",
    level: 1,
    difficulty: "Beginner",
    minutes: 18,
    summary: "A command line is a program name followed by arguments. The prompt is only a hint and is not part of the command.",
    why: "Reading a command correctly is the skill everything else is built on.",
    prerequisites: ["terminal-shell"],
    references: [{ label: "Bash reference manual", href: "https://www.gnu.org/software/bash/manual/" }],
    concepts: [
      concept({
        id: "argv",
        title: "Commands, options, arguments",
        simple:
          "Everything you type on a command line is split into words and passed to the program as a list. The first word names the program, and the rest are its arguments. By convention, words that start with a dash are options that change how the program behaves. The other words are what the command should work on, usually files. The program gets them as plain text and decides what they mean. That has one important result: by then the shell has already done its work. Any wildcard or variable you typed was expanded before the program saw anything, so the program never knows you typed a wildcard.",
        technical: "The kernel passes the program an array of words called argv. GNU tools accept short options like -a and long ones like --all. POSIX usually only defines short options. You can mark the end of the options with --.",
        analogy: "Like ordering food: the dish is the command, the changes you ask for are the options, and the table number is the argument.",
        example: {
          command: "printf '%s\\n' ls -l /tmp",
          output: "ls\n-l\n/tmp",
          explanation: "After the shell splits the line, each word is a separate argument, unless quotes keep words together.",
        },
        mistakes: ["Typing the $ from the prompt as part of the command.", "Using a filename that contains a space without putting it in quotes."],
        practices: ["Use -- when a file name might start with a dash.", "Quote variables: \"$file\"."],
        exercise: { prompt: "Run `ls -- -weird` after creating a file named -weird. Why -- ?", solution: "Without --, ls would read -weird as a set of options. -- tells it the options have ended." },
        interview: { question: "What does `--` mean in a command?", answer: "It marks the end of the options. Every word after it is treated as a file name or value, even if it starts with a dash." },
        related: ["quoting-expansion"],
      }),
    ],
  }),
  topic({
    slug: "env-and-path",
    title: "Environment variables and PATH",
    level: 1,
    difficulty: "Beginner",
    minutes: 16,
    summary: "Programs you start inherit your environment variables. PATH is the list of folders the shell searches for commands.",
    why: "Half of all 'command not found' and 'works in my shell' bugs come down to PATH and the environment.",
    prerequisites: ["bash-basics"],
    references: [posixRef],
    concepts: [
      concept({
        id: "path",
        title: "PATH lookup",
        simple:
          "When you type a command name, the shell has to find a program with that name somewhere on disk. It checks the folders listed in PATH, in order, and runs the first match. This explains several everyday puzzles. A program can be installed and still give 'command not found', because its folder is not on the list. Two versions of a tool can both be installed, and which one runs depends only on the order. And a name that contains a slash skips the search entirely, which is why you need ./ in front of a program in the current folder.",
        technical: "PATH entries are separated by colons. On some systems an empty entry means the current folder, which is dangerous. Bash remembers where it found commands, and that memory can go stale after you install something. Run hash -r to clear it.",
        analogy: "PATH is a list of workshops. The shell goes down the list until it finds a tool with the right name.",
        example: {
          command: "echo \"$PATH\"",
          output: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
          explanation: "Order matters, because the first match wins. That is why your own folders are usually added to the front.",
        },
        mistakes: ["Running export PATH=newdir and losing all the system folders.", "Putting . on PATH."],
        practices: ["Run command -v name to see exactly what will run.", "Use full paths in cron jobs, because cron's PATH is very short."],
        exercise: { prompt: "Compare `type python3` and `command -v python3`.", solution: "type may show aliases. command -v is the portable way to ask what would actually run." },
        interview: { question: "Why might a program work when you run it by hand but fail in cron?", answer: "cron runs with a very small environment: usually a short PATH, no terminal and a different working folder. Your interactive aliases are not there either." },
        related: ["quoting-expansion"],
      }),
    ],
  }),
  topic({
    slug: "quoting-expansion",
    title: "Quoting, escaping, and expansion",
    level: 1,
    difficulty: "Beginner",
    minutes: 20,
    summary: "The shell rewrites your line before the program sees it. It expands wildcards, variables and command substitutions, and splits the result into words.",
    why: "This causes more Bash bugs than anything else, and more accidental rm disasters too.",
    prerequisites: ["env-and-path"],
    references: [{ label: "Bash manual: quoting", href: "https://www.gnu.org/software/bash/manual/html_node/Quoting.html" }],
    concepts: [
      concept({
        id: "quotes",
        title: "Single vs double quotes",
        simple:
          "The shell rewrites your command before running it. It fills in variables, swaps patterns for matching file names and splits text into words. Quotes are how you control how much of that happens. Single quotes stop all of it, so the text inside is passed on exactly as typed. Double quotes stop the pattern matching and word splitting but still fill in variables and command output, which is nearly always what you want. A backslash protects just the next character. Getting this wrong is the most common cause of shell bugs, because unquoted text works fine right up until a value contains a space or a special character.",
        technical: "Word splitting and wildcard matching happen after expansion, unless the result is in quotes. set -f turns wildcard matching off. The IFS variable controls where words are split.",
        analogy: "Quotes are packaging. An unquoted $files is an open box whose contents spill all over the floor (they get split and matched against file names).",
        example: {
          command: "name='a b'; printf '%s\\n' $name; printf '%s\\n' \"$name\"",
          output: "a\nb\na b",
          explanation: "An unquoted $name gets split at spaces. A quoted \"$name\" stays as one argument.",
        },
        mistakes: ["Running rm -rf $DIR when DIR is empty. It turns into plain rm -rf, sometimes followed by leftover wildcards.", "Using echo to build file names that contain spaces."],
        practices: ["Quote expansions.", "In Bash, use arrays to hold lists of things.", "shellcheck your scripts."],
        exercise: { prompt: "Predict `echo *` vs `echo '*'` in a directory with several files.", solution: "An unquoted * is replaced by file names. A quoted * prints an actual asterisk." },
        interview: { question: "Why is `[ $x = 1 ]` unsafe?", answer: "If x is empty or contains spaces, the test command gets the wrong number of arguments. Write `[ \"$x\" = 1 ]` instead, or use `[[` in Bash." },
        related: ["bash-scripting"],
      }),
    ],
  }),
  topic({
    slug: "inodes-and-links",
    title: "Inodes, hard links, and symbolic links",
    level: 2,
    difficulty: "Intermediate",
    minutes: 20,
    summary: "A file name is an entry in a folder that points to an inode. Hard links are extra names for the same inode. Symlinks just store a path as text.",
    why: "Explains where disk space goes after rm, how backups behave, and how deploys swap symlinks.",
    prerequisites: ["directory-map"],
    references: [posixRef],
    concepts: [
      concept({
        id: "inode",
        title: "The inode",
        simple:
          "A file is really two separate things, and seeing that explains a lot of odd behaviour. The inode is the record that holds everything about the file except its name: size, owner, permissions, timestamps and where its data sits on disk. The name lives in a folder and simply points to an inode. Because name and file are separate, one file can have several names, renaming is instant no matter how big the file is, and deleting a name does not always delete anything. The data stays until its last name is gone and the last program using it has closed it.",
        technical: "stat shows the inode number, link count, permissions, owner, size and timestamps. When the link count reaches 0 and no process has the file open, its data can be freed. Folders are files too.",
        analogy: "The inode is a library book and the folder is the card catalogue. Two cards can point to the same book, and those are hard links.",
        example: {
          command: "stat -c '%n inode=%i links=%h' /etc/hostname",
          output: "/etc/hostname inode=12345 links=1",
          explanation: "This is GNU stat's format. If two names show the same inode number, they are hard links to one file.",
        },
        mistakes: ["Trying to hard link folders. Normal users are not allowed to, because it could create loops.", "Expecting hard links to work across different filesystems."],
        practices: ["Use ln -s when you need to point at something on another filesystem.", "In deploys, write the new folder first, then swap the symlink in one step with mv -T."],
        exercise: { prompt: "Create a file, hard-link it, change one name with echo >>, stat both.", solution: "Both names show the new size and the same inode, because they share the same data." },
        interview: { question: "You delete a log with rm, but df still shows the disk as full. Why?", answer: "A process still has the file open, so the inode stays until it closes the file. On Linux, lsof | grep deleted finds it. Restart the process, or empty the file through /proc/PID/fd/N." },
        related: ["fhs-deep-dive"],
      }),
    ],
  }),
  topic({
    slug: "mounts",
    title: "Mounts and mount points",
    level: 2,
    difficulty: "Intermediate",
    minutes: 16,
    summary: "You can only use a filesystem after it has been mounted on a folder.",
    why: "Disks, NFS, containers and 'where did my files go' all depend on this.",
    prerequisites: ["inodes-and-links"],
    references: [{ label: "mount(8)", href: "https://man7.org/linux/man-pages/man8/mount.8.html" }],
    concepts: [
      concept({
        id: "mount",
        title: "Attaching a filesystem",
        simple:
          "Mounting attaches a filesystem to a folder, so its contents show up at that point in the tree. Before mounting, the folder is just an ordinary empty folder. Afterwards, looking inside it shows what is on the device. One detail surprises people. Anything that was already in that folder is not deleted. It just becomes hidden under the mounted filesystem until you unmount it. This sometimes explains a disk that is full for no clear reason: files were written into a folder while nothing was mounted there, and are now hidden under the filesystem mounted later.",
        technical: "The kernel's virtual filesystem layer (VFS) lets many filesystems work side by side. A bind mount shows an existing folder tree in a second place. findmnt shows what is mounted where, and /etc/fstab lists the mounts that come back after a reboot.",
        analogy: "Like attaching a new room to a doorway. The doorway keeps the same name in the hallway.",
        example: {
          command: "findmnt -n /",
          output: "/ /dev/nvme0n1p2 ext4 rw,relatime",
          explanation: "The root folder is just another mount. Cloud VMs often use ext4 or xfs on a virtual disk.",
        },
        mistakes: ["Mounting onto a folder that holds important files, which hides them.", "Using device names in fstab instead of UUIDs."],
        practices: ["findmnt before umount.", "In fstab, use UUID= to name disks and nofail for disks that might be missing."],
        exercise: { prompt: "Run findmnt --real and identify which mount is the biggest concern if it fills.", solution: "Usually / or /var. A full tmpfs /tmp is a different kind of problem." },
        interview: { question: "What happens to processes working inside a mount when you unmount it?", answer: "umount fails with EBUSY unless you ask for a lazy unmount. The processes keep using the filesystem. A lazy unmount removes the name straight away but waits until nothing is using it any more." },
        related: ["lvm-and-fstab"],
      }),
    ],
  }),
  topic({
    slug: "fhs-deep-dive",
    title: "Important directories in depth",
    level: 2,
    difficulty: "Beginner",
    minutes: 18,
    summary: "/etc holds settings, /var holds changing data, /usr holds installed software, /proc and /sys show the kernel's state, /dev holds devices, and /run holds runtime files.",
    why: "You will work in these folders every day.",
    prerequisites: ["directory-map"],
    references: [{ label: "proc(5)", href: "https://man7.org/linux/man-pages/man5/proc.5.html" }],
    concepts: [
      concept({
        id: "specialfs",
        title: "/proc, /sys, /dev, /run",
        simple:
          "Several folders look like normal folders but are not stored on any disk. /dev holds entries for hardware, so talking to a device is just reading and writing a file. /proc is created by the kernel on the fly and shows what every running process is doing. /sys describes the hardware the kernel knows about and how it is set up. /run holds information about the running system and lives only in memory, so it starts empty at every boot. Tools like ps and lsof work by reading these folders, and writing to some of them changes the machine straight away.",
        technical: "procfs and sysfs are pseudo filesystems. Writing to some of their files is how you change settings, for example kernel settings under /proc/sys. Device files are either character or block devices, identified by major and minor numbers.",
        analogy: "/proc is a live spreadsheet of the system. /dev is a row of labelled doors to the hardware. /run is sticky notes that vanish when you reboot.",
        example: {
          command: "ls /proc/self/fd",
          output: "0  1  2  3",
          explanation: "These are the open files of the ls process: 0 is standard input, 1 is standard output and 2 is standard error.",
        },
        mistakes: ["Running chmod on files in /proc and expecting the change to last.", "Deleting random /dev nodes."],
        practices: ["As a learner, read /proc/cpuinfo and /proc/meminfo.", "Use udevadm info when you have questions about a device."],
        exercise: { prompt: "cat /proc/sys/kernel/hostname and compare to hostname.", solution: "They should both match the hostname the kernel reports." },
        interview: { question: "Is /proc stored on disk?", answer: "No. The kernel creates it on the fly, so backing it up as files is usually pointless." },
        related: ["architecture"],
      }),
    ],
  }),
  topic({
    slug: "users-groups",
    title: "Users, groups, root, and sudo",
    level: 3,
    difficulty: "Beginner",
    minutes: 18,
    summary: "Your identity is a user id (UID) plus group ids (GIDs). Root is UID 0. sudo lets you hand out admin rights in a controlled way.",
    why: "Permissions make no sense until you know who you are to the system.",
    prerequisites: ["directory-map"],
    references: [{ label: "sudoers(5)", href: "https://www.sudo.ws/docs/man/sudoers.man/" }],
    concepts: [
      concept({
        id: "uid",
        title: "UID, GID, passwd, shadow",
        simple:
          "The system identifies users by number, not by name. Names are there for you, and are looked up when needed. Account details live in /etc/passwd, which everyone can read because many programs need to turn a number back into a name. Passwords are not stored there. That file was readable by everyone for too long and the password hashes were being cracked, so they moved to /etc/shadow, which only root can read. Groups work the same way and let one permission rule cover many people. On a machine joined to a company directory, most real accounts are in neither file.",
        technical: "The fields in passwd are: name, x, UID, GID, a comment, home folder and shell. The system can also fetch users from LDAP or SSSD through NSS. Root is UID 0, whatever the account is called.",
        analogy: "Your employee badge number (UID) matters more than the name printed on it. Two names with the same UID are the same user.",
        example: {
          command: "getent passwd \"$USER\"",
          output: "student:x:1000:1000:Student:/home/student:/bin/bash",
          explanation: "getent uses NSS, so it works for local users and network users alike.",
        },
        mistakes: ["Editing passwd/shadow without vipw.", "Assuming the username has to be 'root'. What matters is UID 0."],
        practices: ["In scripts, use getent instead of grepping /etc/passwd.", "visudo for sudoers."],
        exercise: { prompt: "Run id. Identify uid, gid, and groups.", solution: "id prints uid=number(name), gid=number(name) and groups=..." },
        interview: { question: "Why is /etc/shadow not world-readable?", answer: "It holds password hashes. Even slow hashes should not be public, because anyone with a copy could try to crack them offline." },
        related: ["mode-bits"],
        whereUsed: ["SSH logins, file ownership, and containers that map user ids."],
      }),
    ],
  }),
  topic({
    slug: "mode-bits",
    title: "Permission bits, chmod, chown, umask",
    level: 3,
    difficulty: "Beginner",
    minutes: 22,
    summary: "Every file has an owner, a group and a mode: read, write and execute permissions for the owner, the group and everyone else.",
    why: "You will be debugging 'Permission denied' for the rest of your career.",
    prerequisites: ["users-groups"],
    references: [{ label: "chmod(1)", href: "https://man7.org/linux/man-pages/man1/chmod.1.html" }],
    concepts: [
      concept({
        id: "rwx",
        title: "Reading a mode string",
        simple:
          "The permission string at the start of a long listing has four parts, read from left to right. The first character says what kind of thing it is: a dash for a normal file, d for a folder, l for a symbolic link. The other nine are three groups of three: what the owner can do, what members of the file's group can do, and what everyone else can do. Each group always uses the same order, read, write and execute, with a dash where a permission is missing. So rwxr-xr-- means the owner can read, write and run the file, the group can read and run it, and others can only read it.",
        technical: "On a folder, x means you may enter it and look names up inside it. Without x on a folder you cannot reach anything inside, even if you have r. The number 755 is 111 101 101 in binary.",
        analogy: "Three locks on a door: the owner's key, the team's key and the public key. Execute on a folder means you are allowed to walk through it.",
        example: {
          command: "ls -l /usr/bin/id",
          output: "-rwxr-xr-x 1 root root ... /usr/bin/id",
          explanation: "Anyone can run id, but only root can change the program file.",
        },
        mistakes: ["Running chmod 777 just to 'make it work'.", "Forgetting directory +x.", "World-readable SSH keys."],
        practices: ["Normal files 644 or 640, scripts 755, secrets 600, and SSH private keys 600.", "Change one permission at a time with symbolic chmod, such as u+x."],
        exercise: { prompt: "Convert 640 to a symbolic description.", solution: "rw-r----- means the owner can read and write, the group can read, and others get nothing." },
        interview: { question: "Why can a user not run ls on a folder with mode 400, even though they own it?", answer: "ls needs execute (search) permission to look inside a folder. 400 gives read only, with no x, so looking up the names inside fails." },
        related: ["special-bits-acl"],
      }),
    ],
  }),
  topic({
    slug: "special-bits-acl",
    title: "setuid, setgid, sticky bit, and ACLs",
    level: 3,
    difficulty: "Intermediate",
    minutes: 18,
    summary: "Special permission bits change who a program runs as, or who may delete files. ACLs let you name extra users beyond owner, group and others.",
    why: "passwd is setuid, /tmp is sticky, and shared folders often need setgid.",
    prerequisites: ["mode-bits"],
    references: [{ label: "acl(5)", href: "https://man7.org/linux/man-pages/man5/acl.5.html" }],
    concepts: [
      concept({
        id: "special",
        title: "Special bits",
        simple:
          "Three permission bits sit outside the normal read, write and execute scheme, and each solves one specific problem. Setuid on a program makes it run as the file's owner instead of as you. That is how changing your own password can write to a file only root may touch. Setgid on a folder makes new files inside it take that folder's group, which is what makes shared project folders work. The sticky bit on a folder means you can only delete your own files there, however open the folder is. It is why /tmp can be writable by everyone without users deleting each other's files.",
        technical: "In number form, 4xxx is setuid, 2xxx is setgid and 1xxx is sticky. Linux ignores setuid on scripts for safety reasons. Capabilities can replace some setuid programs.",
        analogy: "setuid is a company stamp: the program can sign as its owner. The sticky /tmp is a shared fridge where you may only throw out your own lunch.",
        example: {
          command: "ls -ld /tmp /usr/bin/passwd",
          output: "drwxrwxrwt ... /tmp\n-rwsr-xr-x ... /usr/bin/passwd",
          explanation: "t means the sticky bit is set. An s where the owner's x would be means setuid.",
        },
        mistakes: ["Copying setuid binaries.", "Losing the special bits by accident when you run chmod."],
        practices: ["Use capabilities or sudo instead of writing your own setuid programs.", "setgid directories for collaborative trees."],
        exercise: { prompt: "Explain ls -l showing rws vs rwS.", solution: "Lowercase s means setuid or setgid is on and execute is on too. Uppercase S means the special bit is on without execute, which is unusual and often a mistake." },
        interview: { question: "What does the t bit on /tmp do?", answer: "The sticky bit on a folder stops users from deleting or renaming files they do not own, even when everyone can write to the folder." },
        related: ["linux-security"],
      }),
    ],
  }),
  topic({
    slug: "process-model",
    title: "What is a process?",
    level: 4,
    difficulty: "Beginner",
    minutes: 20,
    summary: "A process is a running program. It has a PID, its own memory, open files and a user identity.",
    why: "Services, crashes, CPU spikes and shells are all really about processes.",
    prerequisites: ["bash-basics"],
    references: [{ label: "fork(2)", href: "https://man7.org/linux/man-pages/man2/fork.2.html" }],
    concepts: [
      concept({
        id: "pcb",
        title: "PID, PPID, fork, exec",
        simple:
          "Running a command takes two steps, not one. First the shell makes a copy of itself: a new process, identical to its parent, with the same open files and the same environment. That copy then swaps its contents for the program you asked for, keeping the same process number. The parent waits for it to finish before showing you a new prompt. This two-step design is why a program inherits the environment of the shell that started it. It is also why nothing a program does to its own folder or variables can reach back and change the shell you are typing in.",
        technical: "fork copies the process, sharing memory until one side writes to it (copy-on-write). execve replaces the memory with a new program. The kernel hands out the PID. The PPID is the parent's PID. PID 1 is init, usually systemd.",
        analogy: "A restaurant photocopies a waiter (fork). The copy then puts on a chef's hat (exec) and starts a new job.",
        example: {
          command: "ps -o pid,ppid,cmd",
          output: "PID  PPID CMD\n2211 1    bash",
          explanation: "Your shell's parent is often PID 1 or a terminal multiplexer such as tmux.",
        },
        mistakes: ["Thinking a PID identifies a process forever. PIDs get reused once the numbers wrap around.", "Mixing up threads and processes. In Linux both are 'tasks', and they are closely related."],
        practices: ["Use pgrep to find processes by name, and systemctl to manage services.", "Do not parse the output of ps in production scripts."],
        exercise: { prompt: "Run sleep 30 & then ps -o pid,ppid,cmd. Who is the parent of sleep?", solution: "The shell that started it, unless job control moved things around. Usually that is your bash process." },
        interview: { question: "What does exec not change?", answer: "The PID, most open files (unless marked close-on-exec) and many other process settings stay the same. The memory and the program itself are replaced." },
        related: ["jobs-signals"],
        whereUsed: ["Every command you run, container entry points, and service managers."],
      }),
    ],
  }),
  topic({
    slug: "jobs-signals",
    title: "Jobs, foreground, background, signals",
    level: 4,
    difficulty: "Intermediate",
    minutes: 18,
    summary: "Job control is something the shell does. Signals are short messages the kernel sends to processes.",
    why: "Ctrl-C, background services, clean shutdowns and zombies all involve signals.",
    prerequisites: ["process-model"],
    references: [{ label: "signal(7)", href: "https://man7.org/linux/man-pages/man7/signal.7.html" }],
    concepts: [
      concept({
        id: "sig",
        title: "Signals you must know",
        simple:
          "Signals are short messages the kernel delivers to a running process, and the differences between them matter. The interrupt signal from Ctrl-C asks the program to stop. A well-written program may tidy up first, or even refuse. The terminate signal is the polite request used by shutdown and service managers. It gives the program a chance to finish writing and close its files. The kill signal cannot be caught or ignored at all. The kernel just removes the process, and nothing is saved or tidied. The hangup signal comes from the days when terminals were physically disconnected, and it still fires when an SSH session drops.",
        technical: "A process can leave a signal's default action in place, ignore the signal, or handle it itself. SIGKILL and SIGSTOP cannot be caught. kill -l lists the signal names. Process groups and sessions matter for job control.",
        analogy: "TERM is a polite email asking you to leave. KILL is the building being knocked down with you still inside. There is no clean-up.",
        example: {
          command: "kill -l",
          output: "1) SIGHUP 2) SIGINT 3) SIGQUIT ... 9) SIGKILL 15) SIGTERM",
          explanation: "Signal numbers barely change between systems, but names are clearer in scripts: kill -TERM \"$pid\".",
        },
        mistakes: ["kill -9 as first resort.", "Sending SIGTERM and assuming the process is gone without waiting to check."],
        practices: ["TERM, wait, then KILL.", "In systemd, the KillMode and TimeoutStopSec settings control this."],
        exercise: { prompt: "Start ping, press Ctrl-Z, run jobs, then bg and fg. Describe states.", solution: "Ctrl-Z pauses the job (state T). bg lets it carry on in the background, and fg brings it back to the terminal." },
        interview: { question: "Can a process ignore SIGKILL?", answer: "No. The kernel removes it. The only delay is when it is stuck in uninterruptible sleep (D state) inside a system call. Then even SIGKILL waits until that call finishes." },
        related: ["process-control"],
      }),
    ],
  }),
  topic({
    slug: "process-control",
    title: "Monitoring and controlling processes",
    level: 4,
    difficulty: "Intermediate",
    minutes: 16,
    summary: "ps, top, nice, and how zombie and orphan processes behave.",
    why: "Every incident starts with the question 'what is running?'.",
    prerequisites: ["jobs-signals"],
    references: [{ label: "ps(1)", href: "https://man7.org/linux/man-pages/man1/ps.1.html" }],
    concepts: [
      concept({
        id: "zomb",
        title: "Zombies and orphans",
        simple:
          "Two process states sound alarming but mean different things. A zombie is a process that has already finished. It holds nothing but its exit code while it waits for its parent to collect it, and uses no memory or processor time. It only hangs around because the parent has not yet asked how it ended. An orphan is the opposite. It is still running, but its parent has exited, so process 1 adopts it and will collect it properly when it finishes. Neither is a problem on its own. A growing pile of zombies points to one parent that never collects its children, and that parent is what needs fixing.",
        technical: "After a process exits, it stays in state Z until its parent calls waitpid. Zombies piling up means a parent is not collecting them. systemd, running as PID 1, collects orphans.",
        analogy: "A zombie is a closed ticket still sitting on the parent's desk. An orphan is a living worker who has been handed over to the site manager.",
        example: {
          command: "ps aux | awk '$8 ~ /Z/ {print}'",
          output: "(often empty)",
          explanation: "Processes with Z in the STAT column are zombies. A few short-lived ones are normal. A pile of them means there is a bug.",
        },
        mistakes: ["Trying to remove a zombie with SIGKILL. It is already dead. Fix the parent, or stop it.", "Nice affecting disk I/O."],
        practices: ["pgrep -a name before pkill.", "Open top, then sort by CPU or memory depending on what you are looking for."],
        exercise: { prompt: "Run ps -eo pid,stat,cmd --sort=pid | head. Identify STAT codes R, S, D.", solution: "R is running, S is sleeping and can be woken, and D is waiting and cannot be interrupted (often on disk)." },
        interview: { question: "How do you get rid of zombie processes?", answer: "Get the parent to call wait(), or stop the parent so init adopts and collects them. Another process cannot call wait() on someone else's children." },
        related: ["performance-basics"],
      }),
    ],
  }),
  topic({
    slug: "net-fundamentals",
    title: "IP, TCP, UDP, and ports",
    level: 5,
    difficulty: "Beginner",
    minutes: 22,
    summary: "Machines have addresses and programs listen on ports. TCP is a connection, and UDP sends separate packets.",
    why: "You cannot debug SSH or HTTP without understanding this.",
    prerequisites: ["process-model"],
    references: [{ label: "ip(8)", href: "https://man7.org/linux/man-pages/man8/ip.8.html" }],
    concepts: [
      concept({
        id: "stack",
        title: "Addresses and ports",
        simple:
          "Reaching a program over a network takes two pieces of information, and keeping them apart makes most networking clear. The address identifies a machine, or more exactly one of its network interfaces. It gets your traffic to the right computer. The port says which program on that machine should get it, because one machine runs many services at once. Some port numbers are conventions, not rules: web traffic uses 443 and SSH uses 22. Nothing enforces this, and a service can listen on any port. That is why using a non-standard port is normal, and why scanning for open ports shows what a machine is running.",
        technical: "IPv4 addresses are 32 bits and IPv6 addresses are 128 bits. A TCP connection is identified by the protocol, local address, local port, remote address and remote port. A listening socket has no remote side yet. localhost is 127.0.0.1 (or ::1) on the loopback interface.",
        analogy: "The IP address is the street address and the port is the flat number. TCP is a phone call, and UDP is a postcard.",
        example: {
          command: "ss -tuln | head",
          output: "State  Recv-Q Send-Q Local Address:Port",
          explanation: "This shows what is listening. :22 means every interface on some setups, while 127.0.0.1:631 is probably the printer service, reachable only from this machine.",
        },
        mistakes: ["Assuming that if ping works, the app's port must be open.", "Listening on 0.0.0.0 by mistake and exposing a debug server to everyone."],
        practices: ["Use ss -tulpn as your first check of which ports are open.", "Prefer firewall allowlists."],
        exercise: { prompt: "Explain 127.0.0.1 vs 0.0.0.0 as listen addresses.", solution: "127.0.0.1 accepts only clients on the same machine. 0.0.0.0 accepts them on every IPv4 interface." },
        interview: { question: "TCP vs UDP?", answer: "TCP sets up a connection with a handshake, delivers data reliably and in order, and slows down when the network is busy. UDP sends separate packets with no ordering and no built-in delivery guarantee. It is used for DNS, for media, and for HTTP/3 over QUIC, which adds its own reliability on top." },
        related: ["name-resolution", "tcp-and-sockets"],
      }),
    ],
  }),
  topic({
    slug: "name-resolution",
    title: "DNS, DHCP, and routing basics",
    level: 5,
    difficulty: "Intermediate",
    minutes: 18,
    summary: "DHCP gives a machine its address. DNS turns names into addresses. Routing decides where each packet goes next.",
    why: "Most 'the network is down' tickets turn out to be DNS or routing problems, not cables.",
    prerequisites: ["net-fundamentals"],
    references: [{ label: "resolv.conf(5)", href: "https://man7.org/linux/man-pages/man5/resolv.conf.5.html" }],
    concepts: [
      concept({
        id: "dns",
        title: "Name resolution on Linux",
        simple:
          "Turning a name into an address is not one single lookup. A program asks the system, and the system works through a list of sources in order. It normally checks the local hosts file first, so an entry there beats everything else and no query ever leaves the machine. Only then does it ask a DNS server. That server may itself be a local service that remembers answers before passing questions on. Every step can cache answers. That is why a changed record can work on one machine and not another, and why tools that query DNS directly can disagree with what your apps actually see.",
        technical: "getent hosts name goes through NSS, like most programs. dig @server skips NSS and asks a name server directly. That is useful, but it is not what every app does.",
        analogy: "The hosts file is your personal address book. DNS is the public phone directory. nsswitch decides which one to check first.",
        example: {
          command: "getent ahosts example.com | head",
          output: "93.184.216.34 STREAM example.com",
          explanation: "This is closer than dig to what most programs actually do.",
        },
        mistakes: ["Trying to fix DNS with dig while /etc/nsswitch.conf is the thing that is broken.", "Editing resolv.conf on a machine that uses systemd-resolved, without understanding its local stub resolver."],
        practices: ["Check the hosts file first, then resolvectl status, then dig.", "ip route for default via."],
        exercise: { prompt: "Compare `ping -c1 example.com` failure modes vs `ping -c1 1.1.1.1`.", solution: "If the IP address works but the name does not, the problem is name lookup (DNS). If both fail, look at routing, the firewall or blocked ping (ICMP)." },
        interview: { question: "Why might dig succeed when curl fails to look up the same name?", answer: "dig asks a DNS server directly. curl goes through NSS, which might use a broken local resolver, mDNS, or different search domains." },
        related: ["remote-access"],
      }),
    ],
  }),
  topic({
    slug: "remote-access",
    title: "SSH and copying files",
    level: 5,
    difficulty: "Beginner",
    minutes: 16,
    summary: "SSH is the standard encrypted way to manage machines remotely. Keys are much better than passwords.",
    why: "This is how you get into almost every Linux server.",
    prerequisites: ["net-fundamentals"],
    references: [{ label: "OpenSSH manual", href: "https://man.openbsd.org/ssh.1" }],
    concepts: [
      concept({
        id: "ssh",
        title: "SSH essentials",
        simple:
          "SSH gives you an encrypted connection to a shell on another machine. Two of its security features are worth understanding instead of clicking past. First, you should log in with a key pair: a private key that never leaves your machine and a public key copied to each server. No secret is ever sent, and there is nothing to guess. Second is the host key. The first time you connect, the server's identity is saved. A warning on a later connection means the server is not the one you talked to before. That warning is your only protection against someone pretending to be the server, so never get into the habit of skipping it.",
        technical: "sshd_config controls whether passwords or keys are allowed, whether root may log in (PermitRootLogin), and which users may connect (AllowUsers). ssh-copy-id adds your public key to the server's authorized_keys. The -L, -R and -D options set up tunnels.",
        analogy: "SSH is a locked corridor between two buildings. The host key is the building's fingerprint, and your user key is your badge.",
        example: {
          command: "man ssh | col -b | sed -n '1,5p'",
          output: "SSH(1) ...",
          explanation: "For flags, trust man ssh and man sshd_config over random blog posts.",
        },
        mistakes: ["chmod 777 ~/.ssh.", "Sharing one root key across every server, without hardware keys or a certificate system."],
        practices: ["ed25519 keys.", "Turn off password login once key login works.", "jump hosts via ProxyJump."],
        exercise: { prompt: "What mode should ~/.ssh and authorized_keys have?", solution: "~/.ssh must be 700, the private key 600 and authorized_keys 600. sshd refuses to work if these are too open." },
        interview: { question: "What attack does checking the host key protect you from?", answer: "A man-in-the-middle attack. If you blindly accept a new key for a server you already know, an attacker pretending to be that server could steal your login or slip in commands." },
        related: ["linux-security"],
        whereUsed: ["Git over SSH, CI runners, jump hosts (bastions) and rsync deploys."],
      }),
    ],
  }),
  topic({
    slug: "package-managers",
    title: "Package management",
    level: 6,
    difficulty: "Beginner",
    minutes: 18,
    summary: "Packages are signed bundles of software with details about what they need. They come from repositories.",
    why: "Installing random programs by hand is how servers slowly fall apart.",
    prerequisites: ["distributions"],
    references: [{ label: "Debian Administrator's Handbook, APT", href: "https://debian-handbook.info/" }],
    concepts: [
      concept({
        id: "repo",
        title: "Repositories and dependencies",
        simple:
          "A package manager works from a catalogue of what software is available and where to download it. That catalogue is a local copy of what the distribution's servers published, and it goes out of date. Installing means reading the catalogue, working out what else the package needs, downloading all of it and unpacking it in the right order. Working out the dependencies is the hard part. Asking for one package can bring in dozens, each because something else needed it. It is also why installing software by hand into the same folders causes trouble later: the package manager has no record of it.",
        technical: "A repository is a web address that serves a catalogue (Packages or repodata files). In production, pinning, holds and version locks matter. Both RPM and DEB systems split the work: a high-level tool works out what is needed, and a low-level tool unpacks it.",
        analogy: "A repository is a supermarket chain. The dependency solver turns your shopping list into every ingredient you need. dpkg or rpm is putting the items away in the cupboard.",
        example: {
          command: "man 8 apt | head -n 1 || man dnf | head -n 1",
          output: "APT(8)",
          explanation: "Read the man page of the package manager you actually have. Do not learn the other family's flags as if they worked everywhere.",
        },
        mistakes: ["Downloading a .deb from an unofficial site with wget and installing it.", "Mixing system-wide pip installs with apt's Python packages without thinking."],
        practices: ["Update indexes, then install.", "Use your distribution's packages for system libraries.", "Record versions in images."],
        exercise: { prompt: "Explain apt update vs apt upgrade vs apt full-upgrade.", solution: "update refreshes the catalogue. upgrade installs newer versions without removing anything. full-upgrade (dist-upgrade) may remove packages to satisfy new dependencies." },
        interview: { question: "dpkg vs apt?", answer: "dpkg installs a .deb file you already have and does not fetch its dependencies. apt uses the repositories, works out the dependencies, and then calls dpkg to do the install." },
        related: ["host-config"],
      }),
    ],
  }),
  topic({
    slug: "bash-scripting",
    title: "Bash scripting fundamentals",
    level: 7,
    difficulty: "Intermediate",
    minutes: 24,
    summary: "Variables, tests, loops, functions, exit codes, and set -euo pipefail along with its pitfalls.",
    why: "Automation is how your Linux knowledge keeps paying off.",
    prerequisites: ["quoting-expansion"],
    references: [{ label: "Bash manual", href: "https://www.gnu.org/software/bash/manual/" }],
    concepts: [
      concept({
        id: "script",
        title: "A safe-enough script skeleton",
        simple:
          "A shell script is a file of commands that run in order. A few habits separate a script that works from one that fails without telling you. It starts with a line naming the interpreter, so the right shell runs it. It should stop when something fails, because by default it just moves on to the next line. Otherwise a script whose first step failed will happily go on to delete or deploy things. Variables should be quoted, because unquoted values split apart at spaces. And error messages should go to the error stream, so that sending the output somewhere else does not also hide what went wrong.",
        technical: "Start with #!/usr/bin/env bash. set -euo pipefail helps, but it has pitfalls with conditions and pipelines, so check errors explicitly on critical steps. Exit code 0 means success and anything else means failure. Arrays and [[ ]] are Bash features, not POSIX.",
        analogy: "A script is a recipe card. The first line (the shebang) picks the chef. set -u refuses to cook with a missing ingredient instead of quietly cooking nothing.",
        example: {
          command: "cat <<'EOF'\n#!/usr/bin/env bash\nset -euo pipefail\nif [[ $# -lt 1 ]]; then echo \"usage: $0 DIR\" >&2; exit 2; fi\nls -ld -- \"$1\"\nEOF",
          output: "(script text)",
          explanation: "\"$1\" is in quotes, the usage message goes to stderr, and -- protects folder names that start with a dash.",
        },
        mistakes: ["Writing #!/bin/bash without env on systems where bash lives somewhere else.", "Parsing ls.", "Assuming set -e catches failures inside pipelines when pipefail is not set."],
        practices: ["shellcheck.", "Avoid Bash arrays if your script has to run under dash.", "Send log messages to stderr and data to stdout."],
        exercise: { prompt: "Write a function that returns non-zero if a directory is not writable.", solution: "writable() { [[ -d \"$1\" && -w \"$1\" ]]; }" },
        interview: { question: "What does set -euo pipefail try to do?", answer: "-e stops the script when a command fails. -u makes using an unset variable an error. -o pipefail makes a pipeline fail if any step in it fails. It still does not replace checking the important commands yourself." },
        related: ["pipes-redirection", "practical-scripts"],
      }),
    ],
  }),
  topic({
    slug: "pipes-redirection",
    title: "Pipes, redirection, and descriptors",
    level: 7,
    difficulty: "Beginner",
    minutes: 18,
    summary: "Standard input is 0, standard output is 1 and standard error is 2. A pipe connects one program's output to the next program's input.",
    why: "The Unix philosophy in practice.",
    prerequisites: ["bash-basics", "process-model"],
    references: [posixRef],
    concepts: [
      concept({
        id: "fd",
        title: "Descriptors and pipes",
        simple:
          "Every process starts with three channels already open, and they are numbered. 0 is input, where a command reads from when you do not give it a file. 1 is normal output. 2 is error output. It is kept separate on purpose, so error messages still reach you when the normal output is sent somewhere else. Redirects and pipes are both ways of connecting these numbered channels to something other than your terminal: a file, or another process. This numbering is why redirecting errors is written with a 2 in front. It is the channel number, not random syntax.",
        technical: "A pipe has a buffer inside the kernel. The writer waits when it is full, and the reader waits when it is empty. 2>&1 points stderr at wherever stdout is going. Process substitution, <(cmd), is a Bash feature, not POSIX.",
        analogy: "Pipes are plumbing. Redirects are valves that lead into tanks (files). 2>&1 sends the error pipe into the same tank as the normal output.",
        example: {
          command: "echo hello >/tmp/out.txt 2>/tmp/err.txt; cat /tmp/out.txt",
          output: "hello",
          explanation: "echo writes to stdout, so the stderr file stays empty.",
        },
        mistakes: ["Getting the order wrong: cmd >f 2>&1 is not the same as cmd 2>&1 >f.", "A grep in a pipeline hiding exit codes because pipefail is not set."],
        practices: ["Keep logs on stderr.", "tee for human+file.", "Use -- to protect operands."],
        exercise: { prompt: "Make a command save both stdout and stderr to the same file while still printing on screen.", solution: "cmd 2>&1 | tee log.txt" },
        interview: { question: "What is the difference between 2>&1 >f and >f 2>&1?", answer: "Redirects are applied from left to right. >f 2>&1 sends both streams to the file. 2>&1 >f first points stderr at the old stdout (the terminal), then points stdout at the file, so errors still go to the terminal." },
        related: ["bash-scripting"],
      }),
    ],
  }),
  topic({
    slug: "practical-scripts",
    title: "Practical Bash scripts",
    level: 7,
    difficulty: "Intermediate",
    minutes: 20,
    summary: "Scripts for backups, searching logs, checking disks, checking services and tidying files. These are patterns you can adapt.",
    why: "Theory sticks best when it turns into a script you actually use.",
    prerequisites: ["bash-scripting", "pipes-redirection"],
    references: [{ label: "ShellCheck wiki", href: "https://www.shellcheck.net/wiki/" }],
    concepts: [
      concept({
        id: "backup",
        title: "Backup with tar (safe pattern)",
        simple:
          "A backup script looks simple, but a few details decide whether it helps you on the day you need it. Store relative paths in the archive, so you can restore it somewhere other than exactly where it came from. Put the date in the file name, so you can tell versions apart and delete old ones. Write to a temporary name and only move it into place once it is complete. A move within one filesystem happens in one step, so a backup cut off halfway never looks like a finished file. Finally, the step everyone skips: restore one. A backup you have never tested is a hope, not a backup.",
        technical: "tar -C src . -czf dest.tar.gz keeps absolute paths out of the archive. Check tar's exit code. Never tar the whole of / without exclusions. For real machines, proper backup tools (restic, borg or your provider's snapshots) beat a home-made tar script.",
        analogy: "Pack the suitcase from inside the room (relative paths). Then unpacking it on someone else's machine does not accidentally recreate /home/you at the root.",
        example: {
          command: "tar -C \"$HOME\" -czf /tmp/dotfiles.tgz .bashrc .profile",
          output: "(creates archive)",
          explanation: "-C changes into the folder first, so the archive stores .bashrc and not /home/you/.bashrc.",
        },
        mistakes: ["Writing the options for tar cvf in a way that makes them parse wrongly.", "Backing up /proc."],
        practices: ["Test restore.", "Exclude caches.", "checksum the artifact."],
        exercise: { prompt: "Write a one-liner to count ERROR lines in /var/log/syslog if readable.", solution: "grep -c ERROR /var/log/syslog" },
        interview: { question: "Why relative paths in tarballs?", answer: "Archives with absolute paths can overwrite system files if you unpack them as root. Relative paths unpack into the current folder." },
        related: ["package-managers"],
      }),
    ],
  }),
  topic({
    slug: "systemd",
    title: "systemd units and services",
    level: 8,
    difficulty: "Intermediate",
    minutes: 22,
    summary: "Units describe services, sockets, mounts and timers. systemctl is the tool you use to control them.",
    why: "This is how modern Linux starts almost everything.",
    prerequisites: ["boot-and-init", "process-model"],
    references: [systemdRef],
    concepts: [
      concept({
        id: "unit",
        title: "Units",
        simple:
          "A service definition is a short text file that answers what the system needs to know to start something reliably. Which command runs it. What must already be working first, such as the network, a mounted disk or a database. What to do if it exits: leave it, or restart it, and how many times before giving up. Which user it runs as, and what limits apply. Because all of this is declared instead of scripted, the system can start services in the right order, restart the ones that fail, and tell you truthfully whether something is running.",
        technical: "Unit types include .service, .socket, .timer, .mount and .target. The [Unit] section has After, Requires and Wants. The [Service] section has Type (simple, forking or notify), ExecStart and User. To change a unit, run systemctl edit, which writes an override into /etc/systemd/system/unit.d/.",
        analogy: "A unit is a page in the staff handbook: who to hire, what they need on their desk, and what to do if they faint.",
        example: {
          command: "systemctl cat ssh || systemctl cat sshd",
          output: "# /lib/systemd/system/ssh.service\n...",
          explanation: "This shows the combined unit file, including overrides. Names differ by distribution, for example ssh or sshd.",
        },
        mistakes: ["Editing files in /lib/systemd/system and losing the changes at the next package upgrade.", "Using Type=forking for a program that does not go into the background by itself."],
        practices: ["systemctl edit.", "enable --now.", "journalctl -u."],
        exercise: { prompt: "systemctl is-enabled cron || systemctl is-enabled crond; explain output.", solution: "enabled means there is a symlink in a target's wants folder. disabled means it does not start at boot. static means the unit has no [Install] section." },
        interview: { question: "enable vs start?", answer: "start runs it for this boot only. enable creates the symlink so it starts on future boots. enable --now does both." },
        related: ["logs-and-jobs"],
        whereUsed: ["Every service on RHEL, Ubuntu Server, SLES, Fedora and Debian, by default."],
      }),
    ],
  }),
  topic({
    slug: "logs-and-jobs",
    title: "Logs, cron, and timers",
    level: 8,
    difficulty: "Intermediate",
    minutes: 16,
    summary: "journald is systemd's log. cron and systemd timers run jobs on a schedule.",
    why: "If you cannot find logs or schedule jobs, you cannot run a server.",
    prerequisites: ["systemd"],
    references: [{ label: "journalctl(1)", href: "https://www.freedesktop.org/software/systemd/man/journalctl.html" }],
    concepts: [
      concept({
        id: "journal",
        title: "journalctl and cron",
        simple:
          "Two jobs that used to need separate tools are now part of one system. Logs from every service go into one indexed store, so you can search them by service, time or severity instead of guessing which file to grep. Scheduled jobs can be written as units with a timer, so their output ends up in the same log, and a failure leaves evidence instead of disappearing. The older cron still works well and also runs on systems without systemd. But a cron job that fails silently is exactly the problem the newer approach was built to fix.",
        technical: "The journal may live only in memory under /run, or be saved in /var/log/journal. It also limits how fast a service may log. Cron jobs run with a very small environment. Timers with Persistent=true catch up on runs missed while the machine was off.",
        analogy: "journalctl is the flight recorder. cron is an old paper alarm clock. Timers are calendar invites that systemd will still honour after a reboot, if you ask it to.",
        example: {
          command: "journalctl -b -p err --no-pager | tail",
          output: "(errors this boot)",
          explanation: "-b limits it to the current boot, -p err shows only errors and worse, and --no-pager is for scripts.",
        },
        mistakes: ["crontab PATH assumptions.", "Forgetting the newline at the end of a crontab."],
        practices: ["On systemd machines, use timers for new scheduled jobs.", "Redirect cron stdout/err to logs."],
        exercise: { prompt: "Write a timer description in words: run backup.service daily at 01:30.", solution: "Put OnCalendar=*-*-* 01:30:00 in backup.timer, add WantedBy=timers.target, and turn it on with enable --now." },
        interview: { question: "Where do syslog files live, compared with the journal?", answer: "The classic files in /var/log, written by rsyslog or syslog-ng, may still exist. The journal is systemd's structured log store. Many distributions run both, and some container images keep neither after a restart." },
        related: ["host-config"],
      }),
    ],
  }),
  topic({
    slug: "host-config",
    title: "Hostname, time, locale, SSH server",
    level: 8,
    difficulty: "Beginner",
    minutes: 14,
    summary: "What makes up a machine's identity: its name, its clock, its language, and how admins log in.",
    why: "Certificates, logs and Kerberos all assume these are set correctly.",
    prerequisites: ["remote-access"],
    references: [systemdRef],
    concepts: [
      concept({
        id: "identity",
        title: "Host identity",
        simple:
          "A few settings define what a machine is and who can reach it, and each has its own tool instead of a file you edit by hand. The hostname is what the machine calls itself in logs and on the network. Time settings cover the timezone and whether the clock is kept in sync. Keeping the clock in sync matters more than it sounds. Certificates are only valid for a window of time, so a drifting clock breaks secure connections in ways that make the certificate look guilty. The SSH server's settings decide who can log in and how, and those are the ones to change most carefully.",
        technical: "The permanent hostname is stored in /etc/hostname. A wrong clock breaks TLS checks and makes logs from different machines hard to line up. The locale changes sort order and whether decimals use commas. On servers, use C.UTF-8 when you want predictable behaviour.",
        analogy: "A shop sign (hostname), a wall clock (NTP), the language on the forms (locale) and the lock on the back door (sshd).",
        example: {
          command: "timedatectl | sed -n '1,8p'",
          output: "Local time: ...\nNTP service: active",
          explanation: "If NTP is not running, fix that before chasing 'random' TLS errors.",
        },
        mistakes: ["Disabling NTP.", "Allowing root login with a password on a machine exposed to the internet."],
        practices: ["UTC on servers.", "config tests: sshd -t."],
        exercise: { prompt: "List three sshd_config keys you would set on a public VM.", solution: "Set PasswordAuthentication no and PermitRootLogin no (or prohibit-password), and use AllowUsers. Only change the Port as well as using a firewall. Keys and updates matter far more than hiding SSH on an unusual port." },
        interview: { question: "Why UTC on servers?", answer: "It avoids daylight-saving jumps in logs and the bugs they cause. Convert to local time in the user interface. Lining up logs across many machines is also simpler." },
        related: ["linux-security"],
      }),
    ],
  }),
  topic({
    slug: "disks-partitions",
    title: "Disks, partitions, and filesystem types",
    level: 9,
    difficulty: "Advanced",
    minutes: 20,
    summary: "A disk is divided into partitions using a partition table (GPT or MBR), and each partition is formatted with a filesystem.",
    why: "Pick the wrong disk and you lose data. This topic is as much about care as about syntax.",
    prerequisites: ["mounts"],
    references: [{ label: "util-linux documentation", href: "https://man7.org/linux/man-pages/man8/lsblk.8.html" }],
    concepts: [
      concept({
        id: "block",
        title: "lsblk before you touch anything",
        simple:
          "Before you do anything to a disk, you need to know exactly which device you are about to write to, and device names are less predictable than tutorials suggest. The first disk is sda on some systems, nvme0n1 on others, and vda on virtual machines. Listing the block devices shows each one's size, its filesystem, its unique id and, most importantly, whether it is mounted right now. That last column is the check that matters, because commands that partition or format do not ask for confirmation and cannot be undone. If the device you are about to format has a mount point, stop.",
        technical: "NVMe disks are named like /dev/nvme0n1p2, SCSI disks like /dev/sda2 and virtio disks like /dev/vda. GPT supports very large disks and many partitions. MBR is the old format, limited to about 2 TiB and four primary partitions. ext4 is the usual general-purpose filesystem, XFS is common for data on RHEL, and Btrfs adds snapshots.",
        analogy: "A warehouse (the disk), painted lanes (partitions) and a shelving system (the filesystem). Formatting means throwing out the old shelving.",
        example: {
          command: "lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT",
          output: "nvme0n1  40G disk\nnvme0n1p1 1G part vfat /boot/efi",
          explanation: "Never run mkfs on a device that shows a MOUNTPOINT unless you really mean to wipe it.",
        },
        mistakes: ["Running mkfs on the disk that holds /.", "Copying /dev/sda from a tutorial onto a machine with NVMe disks."],
        practices: ["Snapshots first on VMs.", "UUID in fstab.", "parted for >2TiB."],
        exercise: { prompt: "What command lists UUID and TYPE without writing?", solution: "lsblk -f or blkid, which only read and change nothing." },
        interview: { question: "GPT vs MBR?", answer: "GPT is the modern partition table. It uses 64-bit addresses, allows many partitions and keeps a backup copy of its header. MBR is the old format with 32-bit addresses and a limit of four primary partitions (or three plus an extended one)." },
        related: ["lvm-and-fstab"],
      }),
    ],
  }),
  topic({
    slug: "lvm-and-fstab",
    title: "LVM, fstab, df, and du",
    level: 9,
    difficulty: "Advanced",
    minutes: 18,
    summary: "LVM turns disks into flexible volumes. fstab mounts them at boot. df and du help you find out why a disk is full.",
    why: "Cloud disks can grow, but you have to extend LVM and the filesystem yourself.",
    prerequisites: ["disks-partitions"],
    references: [{ label: "LVM2 wiki", href: "https://sourceware.org/lvm2/" }],
    concepts: [
      concept({
        id: "lvm",
        title: "Capacity tools",
        simple:
          "Two different questions about disk space need two different commands, used in this order. The first (df) shows each mounted filesystem's size and usage, which tells you which filesystem is full. A machine has several, and usually only one is the problem. The second (du) adds up what each folder uses, which tells you where the space went. Running du first is how people spend twenty minutes measuring a filesystem that was never full. There is also a second way to run out. A filesystem can run out of file records (inodes) while still showing free space, so creating a file fails for no visible reason.",
        technical: "LVM stacks three layers: physical volumes, a volume group and logical volumes. To grow one, grow the physical volume, run lvextend, then xfs_growfs or resize2fs. The fstab fields are device, mount point, type, options, dump and pass.",
        analogy: "df is the fuel gauge. du is opening each compartment to find the bowling ball.",
        example: {
          command: "df -hT; echo '---'; df -i | head",
          output: "Filesystem Type Size Used ...",
          explanation: "If Size shows free space but inodes are at 100%, you cannot create new files.",
        },
        mistakes: ["Deleting files that are still open and wondering why df has not changed.", "Resizing a logical volume without growing the filesystem on it."],
        practices: ["df -hT then du -xhd1.", "Only use noatime once you know whether your backup or mail tools rely on access times."],
        exercise: { prompt: "A disk-full alert: write the first five commands you run.", solution: "Run df -hT, df -i, du -xhd1 /, lsblk and journalctl -p err -b, then dig into the biggest mount." },
        interview: { question: "df shows 50% used, but creating files fails. What do you check next?", answer: "Run df -i to see whether inodes have run out. Also check whether the filesystem was remounted read-only, and check quotas and permissions." },
        related: ["performance-basics"],
      }),
    ],
  }),
  topic({
    slug: "linux-security",
    title: "Linux security model",
    level: 10,
    difficulty: "Advanced",
    minutes: 22,
    summary: "Normal file permissions, sudo, SSH, mandatory access control (SELinux or AppArmor), firewalls, and giving everything only the access it needs.",
    why: "Someone who knows Linux well but skips security will eventually cause an incident.",
    prerequisites: ["special-bits-acl", "remote-access"],
    references: [{ label: "SELinux project", href: "https://github.com/SELinuxProject/selinux" }],
    concepts: [
      concept({
        id: "mac",
        title: "Defense in layers",
        simple:
          "Several separate layers decide whether an action is allowed, and a refusal from any of them looks much the same. The familiar layer is ownership and permission bits, which the file's owner can change at will. On top of that, most enterprise systems run a mandatory policy, SELinux or AppArmor. It limits what each program may do no matter who runs it, and even root cannot simply override it. Separately, the firewall decides what can reach the machine, and the SSH settings decide who may log in. Fixing an access problem means working out which layer said no.",
        technical: "SELinux works with labels on files and processes, while AppArmor uses profiles based on paths. Capabilities split root's powers into smaller pieces. seccomp filters which system calls a program may make. auditd records security events.",
        analogy: "Locks on the doors (normal permissions), building rules that even the owner must follow (mandatory access control), a fence (the firewall) and a guest list (SSH).",
        example: {
          command: "getenforce 2>/dev/null || aa-status --enabled 2>/dev/null || echo 'check distro MAC'",
          output: "Enforcing",
          explanation: "RHEL-family systems usually run SELinux in Enforcing mode, and Ubuntu usually runs AppArmor. Do not leave SELinux in Permissive mode for good just to hide problems.",
        },
        mistakes: ["setenforce 0 as a fix.", "Turning off the firewall because an app could not start listening on its port."],
        practices: ["Read the SELinux denial messages (with ausearch or in the journal) instead of turning SELinux off.", "Give each admin their own user account where you can."],
        exercise: { prompt: "Name three sshd hardenings that do not require extra products.", solution: "Turn off password login and root login, use AllowUsers or AllowGroups, require AuthenticationMethods publickey, and turn off X11 forwarding if you do not use it." },
        interview: { question: "How would you describe SELinux and AppArmor in one sentence each?", answer: "SELinux is label-based mandatory access control, closely tied to RHEL's packaged policies. AppArmor uses path-based profiles, is common on Ubuntu and SUSE, and is often easier to write for a single app." },
        related: ["production-linux"],
        whereUsed: ["Banks, government, any VM exposed to the internet, and Kubernetes nodes."],
      }),
    ],
  }),
  topic({
    slug: "performance-basics",
    title: "Performance and monitoring",
    level: 11,
    difficulty: "Advanced",
    minutes: 20,
    summary: "Measure CPU, memory, disk and network before you change anything. Load average is the length of a queue.",
    why: "Guessing causes outages. Measuring leads to fixes.",
    prerequisites: ["process-control"],
    references: [{ label: "Linux performance (Brendan Gregg)", href: "https://www.brendangregg.com/linuxperf.html" }],
    concepts: [
      concept({
        id: "load",
        title: "Load, memory, I/O",
        simple:
          "Three numbers are often misread. Load average is not a percentage. It counts tasks that are running or waiting, so it means nothing until you compare it with the number of CPUs. On Linux it also counts tasks stuck waiting for a slow disk. Memory shown as used includes the cache of file contents, which is handed back the moment anything else needs it. So a server showing almost all memory in use is usually fine. And for most apps, how long each disk operation takes matters much more than how many megabytes per second the disk can move. A fast disk with slow response times still feels slow.",
        technical: "On Linux the load comes from /proc/loadavg. The 'available' column in free is the better answer to 'can I get more memory'. In vmstat 1, watch r (tasks waiting to run), si and so (swapping) and wa (waiting on disk). In iostat, watch await and %util. The cs column in vmstat shows context switches.",
        analogy: "Think of a supermarket. Load is the number of people in the queue, plus those stuck at a broken card reader (D state). Cache is stock on the shelves, not rubbish.",
        example: {
          command: "uptime; free -h; vmstat 1 3",
          output: "load average: 0.10, 0.15, 0.20\n...",
          explanation: "The first line from vmstat is an average since boot. The lines after it are live samples.",
        },
        mistakes: ["Adding RAM because the cache looks big.", "Treating one thread's CPU percentage as the whole picture on a 64-CPU machine."],
        practices: ["Use the USE method: for each resource, check its utilisation, saturation and errors.", "One change at a time."],
        exercise: { prompt: "Interpret load 32 on a 4-vCPU VM.", solution: "The machine is heavily overloaded: many threads are ready to run or stuck in D state, so expect it to be slow. Use vmstat and iostat to see whether CPU or disk is the cause." },
        interview: { question: "Is load average a percentage?", answer: "No. It is a smoothed average of threads that are running, waiting to run, or stuck waiting on I/O. Compare it with the number of CPUs as a rough sign of overload, not as a CPU percentage." },
        related: ["memory-ipc"],
      }),
    ],
  }),
  topic({
    slug: "tcp-and-sockets",
    title: "TCP internals and Linux sockets",
    level: 12,
    difficulty: "Advanced",
    minutes: 18,
    summary: "The TCP handshake, connection states, and how Linux represents connections as sockets.",
    why: "Piles of TIME-WAIT, resets and 'connection refused' start to make sense.",
    prerequisites: ["net-fundamentals"],
    references: [{ label: "ss(8)", href: "https://man7.org/linux/man-pages/man8/ss.8.html" }],
    concepts: [
      concept({
        id: "tcp",
        title: "TCP states on Linux",
        simple:
          "A connection moves through states, and you will see three of them most often. LISTEN means a server is waiting and nothing has connected yet. ESTABLISHED is a live connection with traffic flowing. TIME-WAIT is a connection that has closed but is remembered for a couple of minutes, so a late packet from it cannot be mistaken for part of a new connection on the same ports. TIME-WAIT is correct behaviour, not a leak, and seeing thousands after a load test is normal. It only matters if there are so many that the machine runs out of local port numbers.",
        technical: "The three-way handshake is SYN, SYN-ACK, ACK. 'Connection refused' means nothing is listening, so the other side replied with a reset (RST). A timeout means a filter dropped the packets. ss -tmi shows TCP details for each connection. The supply of temporary local ports can run out.",
        analogy: "LISTEN is an open ticket window. TIME-WAIT is staying at the counter for a moment, so a late letter does not get mixed into a new conversation.",
        example: {
          command: "ss -tan | awk 'NR==1 || /LISTEN|ESTAB|TIME-WAIT/' | head",
          output: "State ...",
          explanation: "Count TIME-WAIT connections during load tests. Very large numbers can use up the temporary local ports.",
        },
        mistakes: ["Tuning TIME-WAIT away without understanding what NAT devices in the path will do.", "Assuming refused == firewall."],
        practices: ["ss -tnp for process.", "packet capture only with authorization."],
        exercise: { prompt: "Connection refused vs timed out, difference?", solution: "Refused means the machine was reached but nothing is listening, so it replied with a reset. Timed out means packets were dropped, lost in routing, or the connection request was filtered." },
        interview: { question: "What is a socket?", answer: "An endpoint for communication. On Linux a socket is a file descriptor that points to a kernel object, which can be a TCP, UDP or Unix domain endpoint." },
        related: ["namespaces-cgroups"],
      }),
    ],
  }),
  topic({
    slug: "namespaces-cgroups",
    title: "Namespaces, cgroups, and containers",
    level: 13,
    difficulty: "Advanced",
    minutes: 22,
    summary: "Containers are ordinary processes with their own isolated namespaces and limits set by cgroups. They do not run a second kernel.",
    why: "Docker/Kubernetes questions are Linux questions.",
    prerequisites: ["process-model", "tcp-and-sockets"],
    references: [{ label: "namespaces(7)", href: "https://man7.org/linux/man-pages/man7/namespaces.7.html" }],
    concepts: [
      concept({
        id: "ns",
        title: "Isolation vs virtualization",
        simple:
          "Containers are built from two separate kernel features that are easy to mix up. Namespaces control what a process can see. Give it its own process namespace and it sees only its own processes, numbered from one, while the rest of the machine is hidden. The same works for the filesystem, the network and user accounts. Control groups (cgroups) are about how much it can use, not what it can see: how much processor time, memory and disk speed this group of processes gets. Seeing less and using less are different mechanisms. Once you know which one is responsible, most container behaviour becomes easy to predict.",
        technical: "The namespace types are pid, mnt, net, uts, ipc, user, cgroup and time. User namespaces map user ids inside the container to different ones outside. cgroup v2 uses a single unified tree. Containers also drop capabilities and use seccomp to limit which system calls are allowed.",
        analogy: "Namespaces are different views of the same city from different windows. cgroups are the electricity meter. A VM is a completely different building.",
        example: {
          command: "lsns | head",
          output: "NS TYPE NPROCS PID USER COMMAND",
          explanation: "lsns lists namespaces. Inside a container you see a small PID namespace of your own.",
        },
        mistakes: ["Thinking containers are VMs.", "Running containers in privileged mode by default."],
        practices: ["Drop capabilities, use a read-only root filesystem and run as a non-root user.", "Remember that /proc/1 inside a container is usually not the host's systemd."],
        exercise: { prompt: "Why can a container have PID 1 for nginx?", solution: "Its PID namespace starts counting at 1. On the host, the same process has a different PID." },
        interview: { question: "What kernel features make containers?", answer: "Mainly namespaces and cgroups, plus overlay filesystems, capabilities, seccomp and usually pairs of virtual network cards. The kernel is shared with the host." },
        related: ["memory-ipc"],
        whereUsed: ["Docker, containerd, LXC, systemd-nspawn, Kubernetes."],
      }),
    ],
  }),
  topic({
    slug: "memory-ipc",
    title: "Virtual memory and IPC",
    level: 13,
    difficulty: "Advanced",
    minutes: 20,
    summary: "Each process gets its own virtual address space, and the kernel maps memory pages into it. Processes talk to each other through pipes, sockets, shared memory and signals.",
    why: "Out-of-memory kills, mmap and 'too many open files' all live here.",
    prerequisites: ["performance-basics"],
    references: [{ label: "mmap(2)", href: "https://man7.org/linux/man-pages/man2/mmap.2.html" }],
    concepts: [
      concept({
        id: "vm",
        title: "Pages, cache, IPC",
        simple:
          "Memory does more than hold running programs. A large part of it caches the contents of files you have read, so reading the same file again never touches the disk. That is why running a command a second time is much faster, and why a server showing most of its memory in use is usually fine. Separately, processes that need to swap data have several ways to do it without a file: pipes for a simple stream, sockets for something more structured, or mapping the same piece of memory into both so they are literally looking at the same bytes.",
        technical: "When the kernel cannot free enough memory, the OOM killer scores processes and kills one. Changed pages in the cache have to be written back to disk before they can be freed. epoll lets a program wait on many file descriptors efficiently. POSIX and System V shared memory both still exist, but Unix sockets are preferred for most local communication.",
        analogy: "Virtual memory is a huge desk drawn on top of a real one, and physical RAM is the real desk. The page cache is reference books left open. Pipes are speaking tubes.",
        example: {
          command: "free -h; ls /proc/$(pgrep -n bash | head -1)/fd | wc -l",
          output: "Mem: ...",
          explanation: "A process's fd folder lists its open descriptors. Every pipe, socket and file counts towards the limit set by ulimit -n.",
        },
        mistakes: ["Turning swap off on small VMs without understanding how the kernel frees memory.", "Raising the nproc or nofile limits when the app does not use those resources properly."],
        practices: ["Watch /proc/meminfo Cached vs Available.", "ss -xl for Unix sockets."],
        exercise: { prompt: "Name three IPC mechanisms on Linux.", solution: "Pipes and named pipes (FIFOs), Unix domain sockets, signals, POSIX or System V shared memory, message queues and memory-mapped files." },
        interview: { question: "What is the page cache?", answer: "RAM used to cache file contents and file details so the disk does not have to be read again. The kernel takes it back when memory runs short: clean pages straight away, changed pages after they are written to disk." },
        related: ["namespaces-cgroups"],
      }),
    ],
  }),
  topic({
    slug: "unix-posix",
    title: "Unix history, POSIX, BSD, and macOS",
    level: 14,
    difficulty: "Intermediate",
    minutes: 18,
    summary: "POSIX is the agreement that keeps systems compatible. BSD and System V are the two historic branches of Unix. macOS is certified as UNIX, with BSD tools on top of the Mach/XNU kernel.",
    why: "Portable scripts and interviews both expect you to know this map.",
    prerequisites: ["linux-vs-unix"],
    references: [posixRef],
    concepts: [
      concept({
        id: "posix",
        title: "POSIX and cousins",
        simple:
          "POSIX is a written standard that says what a Unix-like system must provide: the shell language, a set of commands with their required options, and the functions available to C programs. In practice it defines the portable part. A script that starts with #!/bin/sh and only uses standard features will run on Linux, macOS and BSD without changes. The catch is that the GNU tools on Linux and the BSD tools on macOS both add extras to the standard, in different directions. So a script working on the machine where you wrote it tells you nothing about whether it is portable.",
        technical: "System V and BSD differed in their ps flags, their printing systems and how they started up. Linux took a mix of both, and systemd is neither. macOS uses BSD commands, launchd and APFS. It does not use systemd, and it does not ship GNU coreutils by default.",
        analogy: "POSIX is the national constitution. Distributions and the BSDs are states with extra laws of their own. GNU flags are popular amendments that not every state has signed.",
        example: {
          command: "man 1p sh 2>/dev/null | head -n 3 || echo 'POSIX pages optional; see Open Group online'",
          output: "SH(1P)",
          explanation: "The 1p man pages, when installed, describe POSIX behaviour. They usually come in the manpages-posix package.",
        },
        mistakes: ["Putting Bash arrays in a script that claims to be portable sh.", "Teaching GNU find -printf to a team whose machines are all Macs."],
        practices: ["Check POSIX for portable scripts.", "Document GNU extensions."],
        exercise: { prompt: "Name one GNU ls flag that BSD ls may lack.", solution: "--color=auto, -v (natural sort order) and --group-directories-first are GNU extras, while -h is actually common to both." },
        interview: { question: "How is macOS related to Unix?", answer: "Darwin's user tools come mostly from BSD, and macOS has been certified as UNIX 03. It does not use the Linux kernel or systemd, and many GNU flags are missing unless you install coreutils." },
        related: ["what-is-linux"],
      }),
    ],
  }),
  topic({
    slug: "production-linux",
    title: "Production Linux and DevOps practice",
    level: 15,
    difficulty: "Advanced",
    minutes: 18,
    summary: "Production means controlled changes, good visibility, backups, least privilege and deploys you can undo.",
    why: "The goal of this roadmap is running real systems, not collecting commands.",
    prerequisites: ["systemd", "linux-security", "performance-basics"],
    references: [{ label: "The Twelve-Factor App (ops relevant bits)", href: "https://12factor.net/" }],
    concepts: [
      concept({
        id: "prod",
        title: "How production differs from a laptop",
        simple:
          "Running systems that matter changes your habits more than your knowledge. You log into machines less, because a change made by hand exists nowhere else and is lost at the next rebuild. You automate more, so the same change lands the same way everywhere and is written down automatically. You assume things will fail and ask what happens when they do, instead of hoping they will not. And you make changes you can undo. Know exactly how to roll back before you start, because the moment you need it is the moment you are least able to work it out.",
        technical: "Fixed images, configuration management, central logs, metrics and traces, health checks, rolling restarts through systemd or an orchestrator, secrets kept out of git, synced clocks, and restores you have actually tested. Linux in the cloud is still Linux: the same system calls, plus some extra metadata services.",
        analogy: "A home kitchen compared with a restaurant: the same knives, but with health rules, order tickets and a prep list.",
        example: {
          command: "systemctl is-system-running 2>/dev/null || echo 'check PID 1'",
          output: "running",
          explanation: "degraded means some units have failed. Find out why before you add more load.",
        },
        mistakes: ["Pet servers without backups.", "Debug by deleting logs.", "Hot-fixing the only production server without making a copy first."],
        practices: ["Write runbooks in the same style as the troubleshooting labs.", "Every change reversible.", "Measure SLIs."],
        exercise: { prompt: "List checks after deploying a systemd service.", solution: "systemctl status, journalctl -u with -f, ss -tlnp for the port, a curl to the health check, error-rate metrics, and the rollback command ready to run." },
        interview: { question: "What do you do first when the disk fills up on one of your fleet's API servers during a Sev1 incident?", answer: "Stop the damage first: confirm with df, stop the log flood, and free space safely (rotate or empty files that are still held open). Keep people informed. Then find the root cause (which folder, which process) and add monitoring and alerts so it cannot happen silently again." },
        related: ["linux-security"],
        whereUsed: ["SRE, platform engineering, on-call work, cloud VMs and container hosts."],
      }),
    ],
  }),
];

export const topics: Topic[] = baseTopics.map((t) => {
  const extra = extraConcepts[t.slug] ?? [];
  if (!extra.length) return t;
  return {
    ...t,
    minutes: t.minutes + extra.length * 6,
    concepts: [...t.concepts, ...extra],
  };
});

export const topicMap = new Map(topics.map((t) => [t.slug, t]));

export function getTopic(slug: string) {
  return topicMap.get(slug);
}

export const beginnerPath = [
  "what-is-linux",
  "linux-vs-unix",
  "distributions",
  "directory-map",
  "help-systems",
  "terminal-shell",
  "bash-basics",
  "env-and-path",
  "quoting-expansion",
  "inodes-and-links",
  "mode-bits",
  "process-model",
  "net-fundamentals",
  "bash-scripting",
];
