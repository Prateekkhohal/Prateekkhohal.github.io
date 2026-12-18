"use client";

import Image from "next/image";
import clsx from "clsx";
import { ArrowUpRight, Play } from "lucide-react";
import { FaGithub } from "react-icons/fa";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Reveal } from "@/components/ui/Reveal";
import { TiltCard } from "@/components/ui/TiltCard";
import { games, type Game } from "@/data/portfolio";

function Actions({ game, large }: { game: Game; large?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={game.play}
        target="_blank"
        rel="noreferrer"
        className={clsx(
          "group inline-flex cursor-pointer items-center gap-2 rounded-full bg-white font-semibold text-black transition-colors duration-200 hover:bg-[color:var(--ember)] hover:text-black",
          large ? "min-h-[48px] px-6 text-sm" : "min-h-[44px] px-5 text-[13px]"
        )}
      >
        <Play className="h-4 w-4 fill-current" aria-hidden />
        Play {game.name}
      </a>
      <a
        href={game.code}
        target="_blank"
        rel="noreferrer"
        aria-label={`${game.name} source on GitHub`}
        className={clsx(
          "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 text-white transition-colors duration-200 hover:border-white/45 hover:bg-white/5",
          large ? "min-h-[48px] px-5 text-sm" : "h-11 w-11"
        )}
      >
        <FaGithub className="h-4 w-4" aria-hidden />
        {large && <span>Code</span>}
      </a>
    </div>
  );
}

function Poster({ game, sizes, priority }: { game: Game; sizes: string; priority?: boolean }) {
  return (
    <Image
      src={game.poster}
      alt={`${game.name} gameplay`}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover transition-transform duration-[1200ms] ease-out group-hover/card:scale-[1.045]"
    />
  );
}

function Flagship({ game }: { game: Game }) {
  return (
    <Reveal tilt distance={28}>
      <TiltCard max={3} className="rounded-3xl">
        <article className="group/card panel relative overflow-hidden rounded-3xl">
          <div className="relative aspect-[16/10] w-full sm:aspect-[21/10]">
            <Poster game={game} sizes="(max-width: 1200px) 100vw, 1150px" priority />
            {/* Grade the frame so the copy sits on darkness, the way a film title card would. */}
            <div
              aria-hidden
              className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,8,0.96)_0%,rgba(5,5,8,0.7)_32%,rgba(5,5,8,0.08)_70%),linear-gradient(to_right,rgba(5,5,8,0.75),transparent_55%)]"
            />
          </div>
          <div className="relative -mt-40 p-6 sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-10">
            <div className="mono mb-3 flex flex-wrap items-center gap-2 text-[10px]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--ember)]/50 bg-[color:var(--ember)]/10 px-2.5 py-1 text-[color:var(--ember)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--ember)]" />
                Flagship
              </span>
              <span className="text-[color:var(--muted)]">{game.genre}</span>
            </div>
            <h3 className="font-[family-name:var(--font-archivo)] text-4xl font-bold tracking-[-0.03em] sm:text-6xl">
              {game.name}
            </h3>
            <p className="measure mt-4 text-pretty text-[15px] leading-relaxed text-[color:var(--muted)] sm:text-base">
              {game.description}
            </p>
            <ul className="mt-5 flex flex-wrap gap-1.5">
              {game.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-md border border-white/12 bg-black/30 px-2 py-1 text-[11px] text-[color:var(--muted)] backdrop-blur-sm"
                >
                  {tag}
                </li>
              ))}
            </ul>
            <div className="mt-7">
              <Actions game={game} large />
            </div>
          </div>
        </article>
      </TiltCard>
    </Reveal>
  );
}

function GameCard({ game, index }: { game: Game; index: number }) {
  return (
    <Reveal delay={index * 0.06} distance={22} className="h-full">
      <TiltCard max={5} className="h-full rounded-2xl">
        <article className="group/card panel flex h-full flex-col overflow-hidden rounded-2xl">
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            <Poster game={game} sizes="(max-width: 640px) 100vw, 560px" />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,8,0.85),transparent_55%)]" />
            <span className="mono absolute left-4 top-4 rounded-full border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] text-white/85 backdrop-blur-sm">
              {game.genre}
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <h3 className="font-[family-name:var(--font-archivo)] text-2xl font-bold tracking-tight">{game.name}</h3>
            <p className="mt-2 flex-1 text-pretty text-[14px] leading-relaxed text-[color:var(--muted)]">
              {game.description}
            </p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {game.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] text-[color:var(--muted)]"
                >
                  {tag}
                </li>
              ))}
            </ul>
            <div className="mt-5">
              <Actions game={game} />
            </div>
          </div>
        </article>
      </TiltCard>
    </Reveal>
  );
}

export function GamesSection() {
  const flagship = games.find((g) => g.flagship);
  const rest = games.filter((g) => !g.flagship);
  return (
    <section id="games" className="relative scroll-mt-20 px-5 py-24 sm:px-8 sm:py-32">
      {/* Warm stage light behind the flagship. */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-40 -z-10 h-[38rem] w-[70rem] max-w-[140vw] -translate-x-1/2 rounded-full bg-[color:var(--ember)]/[0.06] blur-[140px]"
      />
      <div className="mx-auto max-w-6xl">
        <SectionHeader
          index="04"
          title="Games"
          lede="Five Unity games I built and keep up to date. Every one runs in the browser, no install. Apex Line also ships as a native macOS build."
        />
        {flagship && <Flagship game={flagship} />}
        <div className="mt-6 grid gap-6 sm:mt-8 sm:grid-cols-2">
          {rest.map((game, i) => (
            <GameCard key={game.id} game={game} index={i} />
          ))}
        </div>
        <Reveal>
          <p className="mono mt-8 flex items-center gap-2 text-[10px] text-[color:var(--dim)]">
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            Best on desktop Chrome. Phones get touch controls.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
