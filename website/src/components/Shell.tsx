"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Command } from "cmdk";
import { BrainCircuit, ChevronRight, Moon, PanelLeft, Search, Sun, X } from "lucide-react";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export type NavDoc = { slug: string; title: string; group?: string };
export type NavCategory = { title: string; slug: string; docs: NavDoc[] };

const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;
const noop = () => () => {};
const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function Shell({
  siteName,
  nav,
  children,
}: {
  siteName: string;
  nav: NavCategory[];
  children: React.ReactNode;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const modKey = useSyncExternalStore(
    noop,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );

  const toggleSidebar = useCallback(() => {
    if (isDesktop()) setDesktopOpen((o) => !o);
    else setMobileOpen((o) => !o);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.code === "KeyK") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (mod && e.code === "KeyB") {
        e.preventDefault();
        toggleSidebar();
      } else if (!mod && !e.altKey && e.code === "Slash" && !isTyping(e.target)) {
        e.preventDefault();
        if (e.shiftKey) toggleSidebar();
        else setSearchOpen(true);
      } else if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar: width animates, the inner wrapper keeps its width so content doesn't reflow */}
      <aside
        aria-label="Topics"
        className={`sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-neutral-200 bg-neutral-50 transition-[width,visibility] duration-300 ease-in-out lg:block dark:border-neutral-800 dark:bg-neutral-900/60 ${
          desktopOpen ? "w-64" : "invisible w-0 border-r-0"
        }`}
        inert={!desktopOpen}
      >
        <div className="flex h-full w-64 flex-col">
          <Brand siteName={siteName} />
          <Sidebar nav={nav} />
        </div>
      </aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 transition-opacity duration-300 lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={closeMobile}
        aria-hidden
      />
      <aside
        aria-label="Topics"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-neutral-200 bg-white transition-transform duration-300 ease-in-out lg:hidden dark:border-neutral-800 dark:bg-neutral-900 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        inert={!mobileOpen}
      >
        <div className="flex items-center justify-between pr-2">
          <Brand siteName={siteName} onNavigate={closeMobile} />
          <button
            type="button"
            onClick={closeMobile}
            className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label="Close menu"
          >
            <X className="size-5" />
          </button>
        </div>
        <Sidebar nav={nav} onNavigate={closeMobile} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/80 px-3 backdrop-blur sm:px-5 dark:border-neutral-800 dark:bg-neutral-950/80">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            aria-label="Toggle sidebar"
            title={`Toggle sidebar (${modKey} B)`}
          >
            <PanelLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-500 hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
          >
            <Search className="size-4 shrink-0" />
            <span className="truncate">Search topics…</span>
            <kbd className="ml-auto hidden shrink-0 rounded border border-neutral-200 px-1.5 font-mono text-xs sm:inline dark:border-neutral-700">
              {modKey} K
            </kbd>
          </button>
          <ThemeToggle />
        </header>
        <main className="flex-1">{children}</main>
      </div>

      <SearchDialog nav={nav} open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  );
}

function Brand({ siteName, onNavigate }: { siteName: string; onNavigate?: () => void }) {
  return (
    <Link href="/" onClick={onNavigate} className="flex h-14 shrink-0 items-center gap-2 px-4 font-semibold">
      <BrainCircuit className="size-5 text-[var(--accent)]" />
      <span className="truncate">{siteName}</span>
    </Link>
  );
}

function Sidebar({ nav, onNavigate }: { nav: NavCategory[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  // undefined = follow the current page; true/false = the reader toggled it
  const [toggled, setToggled] = useState<Record<string, boolean | undefined>>({});

  return (
    <nav className="flex-1 overflow-y-auto pb-6">
      {nav.map((cat) => {
        const isActive = cat.docs.some((d) => pathname === `/${d.slug}`);
        const open = toggled[cat.slug] ?? isActive;
        return (
          <div key={cat.slug} className="border-b border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setToggled((t) => ({ ...t, [cat.slug]: !open }))}
              aria-expanded={open}
              className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-800/60"
            >
              {cat.title}
              <ChevronRight
                className={`size-4 text-neutral-500 transition-transform duration-300 ${open ? "rotate-90" : ""}`}
              />
            </button>
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
              inert={!open}
            >
              <ul className="min-h-0 overflow-hidden">
                {cat.docs.map((d, i) => {
                  const active = pathname === `/${d.slug}`;
                  const showGroup = d.group && d.group !== cat.docs[i - 1]?.group;
                  return (
                    <li key={d.slug}>
                      {showGroup && (
                        <p className="px-6 pt-3 pb-1 text-[0.7rem] font-semibold tracking-wider text-neutral-500 uppercase">
                          {d.group}
                        </p>
                      )}
                      <Link
                        href={`/${d.slug}`}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={`mx-2 my-0.5 block rounded-md py-1.5 pr-3 pl-6 text-sm ${
                          active
                            ? "bg-neutral-200/70 font-medium text-neutral-900 dark:bg-neutral-800 dark:text-white"
                            : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800/60 dark:hover:text-neutral-100"
                        }`}
                      >
                        {d.title}
                      </Link>
                    </li>
                  );
                })}
                <li className="h-2" aria-hidden />
              </ul>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("theme", dark ? "dark" : "light");
    } catch {}
  };
  return (
    <button
      type="button"
      onClick={toggle}
      className="ml-auto rounded-md p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
      aria-label="Toggle theme"
    >
      <Sun className="hidden size-5 dark:block" />
      <Moon className="size-5 dark:hidden" />
    </button>
  );
}

// Every typed word must appear in the title or group (cmdk's default fuzzy match is too loose).
const filter = (_value: string, search: string, keywords?: string[]) => {
  const hay = (keywords ?? []).join(" ").toLowerCase();
  return search
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
    ? 1
    : 0;
};

function SearchDialog({
  nav,
  open,
  onOpenChange,
}: {
  nav: NavCategory[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} label="Search topics" filter={filter}>
      <Command.Input placeholder="Search topics…" />
      <Command.List>
        <Command.Empty>No topics found.</Command.Empty>
        {nav.map((cat) => (
          <Command.Group key={cat.slug} heading={cat.title}>
            {cat.docs.map((d) => (
              <Command.Item
                key={d.slug}
                value={d.slug}
                keywords={[d.title, d.group ?? ""]}
                onSelect={() => {
                  onOpenChange(false);
                  router.push(`/${d.slug}`);
                }}
              >
                <span>{d.title}</span>
                {d.group && <span className="text-xs text-neutral-500">{d.group}</span>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}
