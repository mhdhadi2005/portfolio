import { useEffect, useState } from "react";
import { achievements, education, experience, profile, projects, type Project } from "../data";
import { useMode } from "../modes";
import { ModeSwitch } from "./ModeSwitch";
import Blueprint from "./Blueprint";
import HelmetReveal from "./HelmetReveal";
import HeroCar from "./HeroCar";
import MediaFigure, { useDissolve } from "./Media";
import { Finish } from "./Race";
import StartLights from "./StartLights";
import Terminal from "./Terminal";
import { Bullet, Reveal, Section, SectionHeader, Tag } from "./ui";

/* ---------------------------------------------------------------- Hero */

/** The hero's main visual: framed portrait that dissolves in; a liquid trail under the cursor puts the helmet on. */
function Portrait() {
  const dissolve = useDissolve("portrait");
  return (
    <div className="pixel-box relative aspect-square w-full overflow-hidden p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      <img
        src="/media/hadi.webp"
        alt="Mohammed Hadi"
        width={960}
        height={960}
        fetchPriority="high"
        decoding="async"
        className="pixel-notch size-full object-cover"
      />
      <HelmetReveal src="/media/hadi-helmet.webp" />
      <canvas ref={dissolve} aria-hidden="true" className="pixelated pointer-events-none absolute inset-1.5 size-[calc(100%-0.75rem)]" />
      {/* Driver plate, like the on-screen graphics */}
      <div className="pointer-events-none absolute bottom-4 left-4 flex items-stretch font-display text-sm leading-none sm:text-base">
        <span className="bg-coral px-2 py-1.5 font-semibold text-ink">44</span>
        <span className="bg-ink/90 px-2.5 py-1.5 tracking-wide text-fg">HADI</span>
      </div>
    </div>
  );
}

export function Hero() {
  const { mode, cfg } = useMode();
  return (
    <section id="top" className="relative pt-14 pb-[235px] sm:pb-[245px]">
      <div className="relative mx-auto grid w-full max-w-[1180px] grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-10 lg:px-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)]">
        <div className="mx-auto w-full max-w-[26rem] lg:order-2 lg:max-w-none">
          <Portrait />
        </div>
        <div className="pixel-box p-5 sm:p-8 lg:order-1">
          <ModeSwitch />
          <h1 className="mt-6 font-display text-[clamp(2.6rem,6vw,4.4rem)] leading-[0.92] font-semibold">
            Mohammed Hadi<span className="text-mint">.</span>
          </h1>
          <p key={`tag-${mode}`} className="mode-in mt-6 flex items-center gap-2 font-display text-sm text-mint">
            <span className="size-2 shrink-0 bg-mint" aria-hidden="true" />
            Open to internships
          </p>
          <p key={`one-${mode}`} className="mode-in mt-2 max-w-[30ch] font-display text-xl leading-snug text-fg sm:text-2xl">
            {cfg.oneLiner}
          </p>
          <p key={`role-${mode}`} className="mode-in mt-2 text-[15px] leading-snug text-fg-dim sm:text-base">
            {cfg.role}
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <a href={profile.github} target="_blank" rel="noreferrer" className="pixel-button">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className="pixel-button">
              LinkedIn
            </a>
            <a href={`mailto:${profile.email}`} className="pixel-button">
              Email
            </a>
            <a href={profile.resume} target="_blank" rel="noreferrer" className="pixel-button text-amber">
              Résumé
            </a>
          </div>
        </div>
      </div>
      <HeroCar />
      {/* The start gantry hangs over the grid slot, just above the track */}
      <div className="absolute inset-x-0 bottom-[62px] sm:bottom-[104px]">
        <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 lg:px-8">
          <StartLights />
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- About */

export function About() {
  const { mode, cfg } = useMode();
  return (
    <Section id="about" tone="bg-bg/90">
      <SectionHeader title="About" />
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <Reveal>
          <p key={`sum-${mode}`} className="mode-in text-xl leading-relaxed sm:text-[1.4rem] sm:leading-relaxed">
            {cfg.summary}
          </p>
          <p className="mt-6 inline-flex items-center gap-2.5 font-display text-mint">
            <span className="size-2 bg-mint" aria-hidden="true" />
            Now: {profile.status}
          </p>
          <div className="pixel-box mt-8 p-5 sm:p-6">
            <p className="font-display text-sm text-fg-faint">Education</p>
            <h3 className="mt-2 font-display text-xl leading-snug font-semibold">{education.degree}</h3>
            <p className="mt-1 font-display text-amber">{education.school}</p>
            <p className="mt-2 font-mono text-sm text-fg-dim">
              {education.period}, {education.place}
            </p>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <Terminal />
        </Reveal>
      </div>
    </Section>
  );
}

/* ---------------------------------------------------------------- Experience */

export function Experience() {
  const { mode, cfg } = useMode();
  const ordered = [...experience].sort((a, b) => cfg.experience.indexOf(a.org) - cfg.experience.indexOf(b.org));
  return (
    <Section id="experience" tone="bg-ink/90">
      <SectionHeader title="Experience" />
      <ol className="space-y-5">
        {ordered.map((x, i) => {
          const spotlight = mode !== "eng" && i === 0;
          return (
          <Reveal
            as="li"
            key={`${mode}-${x.org}`}
            delay={i * 60}
            className={`pixel-box grid gap-x-8 gap-y-3 p-5 sm:p-7 md:grid-cols-[13rem_1fr] ${spotlight ? "!shadow-[inset_0_0_0_2px_var(--color-mint)]" : ""}`}
          >
            <div className="font-mono text-sm text-fg-dim">
              <p className="tabular-nums">{x.period}</p>
              <p>{x.place}</p>
              {spotlight && (
                <p className="mt-2 font-display text-sm text-mint">Most relevant here</p>
              )}
              {x.current && (
                <p className="mt-2 inline-flex items-center gap-2 font-display text-sm text-mint">
                  <span className="size-1.5 bg-mint" aria-hidden="true" />
                  Current
                </p>
              )}
            </div>
            <div>
              <h3 className="font-display text-2xl leading-tight font-semibold">{x.role}</h3>
              <p className="mt-1 font-display text-lg text-amber">{x.org}</p>
              <ul className="mt-4 space-y-2 leading-relaxed text-fg-dim">
                {x.points.map((p) => (
                  <Bullet key={p}>{p}</Bullet>
                ))}
              </ul>
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
                {x.tags.map((t) => (
                  <Tag key={t} tone="dim">
                    {t}
                  </Tag>
                ))}
              </p>
            </div>
          </Reveal>
          );
        })}
      </ol>
    </Section>
  );
}

/* ---------------------------------------------------------------- Projects */

type RepoMeta = { language: string | null; stars: number; pushed: string };

function useRepos() {
  const [repos, setRepos] = useState<Record<string, RepoMeta>>({});
  useEffect(() => {
    const key = "gh-repos-v1";
    try {
      const cached = sessionStorage.getItem(key);
      if (cached) {
        setRepos(JSON.parse(cached));
        return;
      }
    } catch {
      /* storage unavailable */
    }
    fetch(`https://api.github.com/users/${profile.githubUser}/repos?per_page=100`)
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { name: string; language: string | null; stargazers_count: number; pushed_at: string }[]) => {
        if (!Array.isArray(list)) return;
        const map: Record<string, RepoMeta> = {};
        for (const r of list) map[r.name.toLowerCase()] = { language: r.language, stars: r.stargazers_count, pushed: r.pushed_at };
        setRepos(map);
        try {
          sessionStorage.setItem(key, JSON.stringify(map));
        } catch {
          /* storage unavailable */
        }
      })
      .catch(() => {});
  }, []);
  return repos;
}

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
function ago(iso: string) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
  ];
  for (const [u, s] of units) if (Math.abs(diff) >= s) return rtf.format(Math.round(diff / s), u);
  return "today";
}

const statusTone: Record<Project["status"], string> = {
  Deployed: "text-mint",
  Shipped: "text-peri",
  "In progress": "text-amber",
};

function ProjectCard({ p, meta, angle }: { p: Project; meta?: RepoMeta; angle?: string }) {
  return (
    <article id={p.id} className="pixel-box grid scroll-mt-28 overflow-hidden md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <MediaFigure items={p.media} label={p.name} />
      <div className="flex flex-col gap-4 p-5 sm:p-7">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3 className="font-display text-3xl leading-none font-semibold">{p.name}</h3>
          <span className={`inline-flex items-center gap-2 font-display ${statusTone[p.status]}`}>
            <span className="size-2 bg-current" aria-hidden="true" />
            {p.status}
          </span>
        </header>
        <p className="-mt-1 font-display text-lg text-amber">{p.subtitle}</p>
        {angle && (
          <p className="mode-in -mt-1 flex items-start gap-2 font-mono text-[13px] text-mint">
            <span aria-hidden="true">▸</span>
            {angle}
          </p>
        )}
        <p className="leading-relaxed">{p.summary}</p>
        <ul className="space-y-2 leading-relaxed text-fg-dim">
          {p.points.map((pt) => (
            <Bullet key={pt}>{pt}</Bullet>
          ))}
        </ul>
        {meta && (
          <p className="font-mono text-xs text-fg-faint">
            {meta.stars > 0 && <>{meta.stars} stars, </>}
            {meta.language ?? "—"}, last commit {ago(meta.pushed)}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-1">
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {p.stack.map((s) => (
              <Tag key={s}>{s}</Tag>
            ))}
          </p>
          <p className="flex flex-wrap gap-2">
            {p.demo && (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("term:run", { detail: p.demo!.command }))}
                className="pixel-button cursor-pointer text-mint"
              >
                ▶ {p.demo.label}
              </button>
            )}
            {p.repo && (
              <a href={`${profile.github}/${p.repo}`} target="_blank" rel="noreferrer" className="pixel-button" aria-label={`${p.name} on GitHub`}>
                Repo
              </a>
            )}
          </p>
        </div>
      </div>
    </article>
  );
}

export function Projects() {
  const repos = useRepos();
  const { mode, cfg } = useMode();
  const [showAll, setShowAll] = useState(false);
  useEffect(() => setShowAll(false), [mode]);

  const featured = cfg.projects.map((id) => projects.find((p) => p.id === id)).filter(Boolean) as Project[];
  const rest = projects.filter((p) => !cfg.projects.includes(p.id));
  const list = showAll ? [...featured, ...rest] : featured;

  return (
    <Section id="projects" tone="bg-bg/90">
      <SectionHeader title="Projects">
        <span key={`pb-${mode}`} className="mode-in inline-block">
          {cfg.projectsBlurb}
        </span>
      </SectionHeader>
      <ul className="space-y-6">
        {list.map((p, i) => (
          <Reveal as="li" key={`${mode}-${p.id}`} delay={Math.min(i, 2) * 60}>
            <ProjectCard p={p} meta={p.repo ? repos[p.repo.toLowerCase()] : undefined} angle={cfg.angles[p.id]} />
          </Reveal>
        ))}
      </ul>
      {rest.length > 0 && (
        <div className="mt-8 flex justify-center">
          <button type="button" onClick={() => setShowAll((v) => !v)} className="pixel-button cursor-pointer">
            {showAll ? "Show fewer" : `Show all ${projects.length} projects`}
          </button>
        </div>
      )}
    </Section>
  );
}

/* ---------------------------------------------------------------- Stack */

export function Stack() {
  const { mode, cfg } = useMode();
  return (
    <Section id="stack" tone="bg-ink/90">
      <SectionHeader title={cfg.stackTitle}>
        <span key={`sb-${mode}`} className="mode-in inline-block">
          {cfg.stackBlurb}
        </span>
      </SectionHeader>
      <Blueprint />
    </Section>
  );
}

/* ---------------------------------------------------------------- Achievements */

export function Achievements() {
  return (
    <Section id="achievements" tone="bg-bg/90">
      <SectionHeader title="Achievements" />
      <ol className="grid gap-4 md:grid-cols-2">
        {achievements.map((a, i) => (
          <Reveal as="li" key={a.title} delay={i * 60} className={`pixel-box p-5 sm:p-6 ${a.highlight ? "pixel-box-amber" : ""}`}>
            <div>
              <p className="font-display text-sm text-fg-faint">{a.kind}</p>
              <h3 className="mt-1 font-display text-xl leading-snug font-semibold">{a.title}</h3>
              <p className="mt-1 text-fg-dim">{a.by}</p>
            </div>
          </Reveal>
        ))}
      </ol>

    </Section>
  );
}

/* ---------------------------------------------------------------- Contact */

export function Contact() {
  const { mode, cfg } = useMode();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };

  return (
    <section id="contact" className="relative bg-ink/90 pt-24 sm:pt-28">
      <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 lg:px-8">
        <SectionHeader title="Let's talk." />
        <Reveal>
          <p key={`ct-${mode}`} className="mode-in max-w-2xl text-xl leading-relaxed sm:text-2xl">
            {cfg.contact}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a href={`mailto:${profile.email}`} className="pixel-button !bg-mint text-lg !text-ink">
              {profile.email}
            </a>
            <button type="button" onClick={copy} className="pixel-button cursor-pointer text-peri">
              {copied ? "Copied ✓" : "Copy email"}
            </button>
            <a href={profile.github} target="_blank" rel="noreferrer" className="pixel-button">
              GitHub
            </a>
            <a href={profile.linkedin} target="_blank" rel="noreferrer" className="pixel-button">
              LinkedIn
            </a>
          </div>
        </Reveal>
      </div>
      <Finish />
      <footer className="border-t-2 border-line">
        <div className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-2 px-4 py-6 font-mono text-xs text-fg-faint sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {profile.name}, Manipal
          </p>
          <p>
            Built from scratch.{" "}
            <a href={`${profile.github}/portfolio`} target="_blank" rel="noreferrer" className="text-peri hover:underline">
              Source on GitHub
            </a>
          </p>
        </div>
      </footer>
    </section>
  );
}
