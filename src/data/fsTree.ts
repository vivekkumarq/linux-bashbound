/**
 * The filesystem hierarchy, as documented by the FHS and `man 7 hier`.
 * Used by the interactive tree so the explanation of each directory lives in
 * data rather than in markup.
 */

export interface FsEntry {
  path: string;
  purpose: string;
  detail: string;
  /** Files worth knowing inside this directory. */
  notable?: { name: string; what: string }[];
  /** Why an engineer ends up here in practice. */
  realWorld?: string;
  /** True for kernel-backed virtual filesystems with no on-disk storage. */
  virtual?: boolean;
}

export const fsTree: FsEntry[] = [
  {
    path: "/",
    purpose: "The top of the one single folder tree.",
    detail:
      "Linux has no drive letters. Every disk, network share and virtual filesystem is attached somewhere in one tree, at a mount point, so a path never tells you which device it is on. `findmnt` or `df /path` tells you that.",
    realWorld: "Once you understand this, `df` output and /etc/fstab make sense.",
  },
  {
    path: "/bin, /sbin, /lib",
    purpose: "Essential binaries and libraries.",
    detail:
      "On every current mainstream distribution these are symlinks into /usr (the “/usr merge”). /bin held commands for all users and /sbin held admin commands. The split is older than initramfs, which now solves the early-boot problem it was created for.",
    notable: [
      { name: "/bin/sh", what: "The POSIX shell. On Debian and Ubuntu this is dash, not bash. This is the usual reason a script works when typed by hand but fails with #!/bin/sh." },
      { name: "/sbin/init", what: "PID 1. A symlink to systemd on most distributions." },
    ],
    realWorld: "When a container image is missing a command, this is where it is missing from.",
  },
  {
    path: "/etc",
    purpose: "System-wide configuration, as editable text.",
    detail:
      "Configuration for this machine only. Never programs, and never data that changes by itself. Because it is all text files, Linux configuration is easy to compare, review and keep in version control.",
    notable: [
      { name: "/etc/passwd", what: "User accounts. Everyone can read it, and despite the name it holds no passwords. The x means the hash is stored in shadow." },
      { name: "/etc/shadow", what: "Password hashes. Mode 640, owned by root, and readable only by the shadow group." },
      { name: "/etc/fstab", what: "The filesystems to mount at boot. A wrong entry here can stop the machine from booting." },
      { name: "/etc/ssh/sshd_config", what: "The SSH server's settings. Check them with `sshd -t` before restarting." },
      { name: "/etc/os-release", what: "Machine-readable distribution identity." },
    ],
    realWorld: "The first folder to back up, and the first to check when a configuration change goes wrong.",
  },
  {
    path: "/home",
    purpose: "Per-user files and per-user configuration.",
    detail:
      "Each user gets a folder they own. Their own settings live in dotfiles and in ~/.config, which is why a setting can differ between two accounts on one machine. It is often a separate filesystem, so one user cannot fill the root disk.",
    notable: [
      { name: "~/.ssh", what: "SSH keys and known_hosts. It must not be writable by the group or others, or SSH quietly refuses key logins." },
      { name: "~/.bashrc", what: "Runs for interactive shells that are not login shells. The usual place for aliases." },
    ],
  },
  {
    path: "/var",
    purpose: "Data that changes while the system runs.",
    detail:
      "Logs, queues, caches, databases and mail. It grows, which is exactly why it is the folder that fills a disk. On a server it is often its own filesystem, so runaway logs cannot fill up the root filesystem too.",
    notable: [
      { name: "/var/log", what: "Text logs. With systemd, the journal is stored in a binary format in /var/log/journal." },
      { name: "/var/lib", what: "State owned by packages: databases, container images and the package manager's own data." },
      { name: "/var/tmp", what: "Temporary files that must survive a reboot, unlike those in /tmp." },
    ],
    realWorld: "The first place to look when df reports a full disk.",
  },
  {
    path: "/tmp",
    purpose: "Scratch space for anything, cleaned out regularly.",
    detail:
      "Anyone can write here, and the sticky bit is set (drwxrwxrwt), so any user may create files but only the owner can delete them. On many systems it is a tmpfs, which means it lives in RAM, disappears at reboot and uses up memory.",
    realWorld: "A process writing big temporary files to a tmpfs /tmp is a hidden cause of running low on memory.",
  },
  {
    path: "/usr",
    purpose: "The large, read-only part of the installed system.",
    detail:
      "Programs, libraries, headers and documentation installed by the package manager. It could in principle be shared and mounted read-only. /usr/local is the matching tree for software you install yourself, which package updates never touch.",
    notable: [
      { name: "/usr/bin", what: "Nearly every command on the system." },
      { name: "/usr/local/bin", what: "Software you installed yourself. Usually comes before /usr/bin in PATH." },
      { name: "/usr/share/doc", what: "Package documentation, including changelogs." },
    ],
  },
  {
    path: "/proc",
    purpose: "The kernel and its processes, shown as files.",
    virtual: true,
    detail:
      "A virtual filesystem that is generated when you read it. Nothing is stored on disk, which is why the files usually show a size of 0. Each running process has a numbered folder here, and tools like ps, top, free and uptime mostly just read and format what is in it.",
    notable: [
      { name: "/proc/meminfo", what: "What `free` reads." },
      { name: "/proc/cmdline", what: "The kernel options used for this boot." },
      { name: "/proc/<pid>/fd", what: "Every file a process has open. This is how you find a deleted file that is still using disk space." },
      { name: "/proc/self", what: "A symlink to the folder of whichever process is reading it." },
    ],
    realWorld: "It answers questions no installed tool can, even in a stripped-down container with no commands.",
  },
  {
    path: "/sys",
    purpose: "The kernel device model.",
    virtual: true,
    detail:
      "Also virtual. It shows buses, devices, drivers and their settings as a structured tree. /proc grew over time and mixes many things together, while sysfs was designed to hold one value per file.",
    notable: [
      { name: "/sys/class/net", what: "Every network interface the kernel knows about." },
      { name: "/sys/block", what: "Block devices and their queue settings, including the I/O scheduler." },
    ],
  },
  {
    path: "/dev",
    purpose: "Device nodes.",
    virtual: true,
    detail:
      "Managed at runtime by udev. Devices appear here as files, so ordinary reads and writes reach the hardware. The clearest example of “everything is a file”.",
    notable: [
      { name: "/dev/null", what: "Discards everything written to it." },
      { name: "/dev/urandom", what: "Cryptographically suitable random bytes." },
      { name: "/dev/sda, /dev/nvme0n1", what: "Whole disks. Writing straight to one wipes its partition table." },
    ],
  },
  {
    path: "/boot",
    purpose: "What the system needs to start the kernel.",
    detail:
      "The kernel, the initramfs and the bootloader's settings. Often a small separate partition, which is why it fills up after several kernel updates and then breaks the next update.",
    notable: [{ name: "/boot/efi", what: "On UEFI systems, the EFI System Partition. It is formatted as FAT." }],
  },
  {
    path: "/run",
    purpose: "Runtime state since boot.",
    virtual: true,
    detail:
      "A tmpfs holding PID files, sockets and lock files for running software. It is emptied at every boot by design, which replaced the old, unreliable habit of clearing /var/run with a script.",
  },
  {
    path: "/opt, /srv, /mnt, /media",
    purpose: "Add-on software, data this machine serves, and mount points.",
    detail:
      "/opt is for self-contained software from other vendors. /srv is for data this machine serves. /mnt is for temporary mounts you make by hand, and /media is where removable drives are mounted automatically.",
  },
];
