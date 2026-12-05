import { useEffect, useState } from "react";
import { Star } from "lucide-react";

/** GitHub's own mark (Octicons mark-github), used only to label the link to the repository. */
export function GitHubMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={className} fill="currentColor">
      <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
    </svg>
  );
}

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/** Live star count from the public GitHub API; null while loading, on error, or while the repo URL is still a placeholder. */
function useStars(repoUrl: string) {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => {
    const m = repoUrl.match(/github\.com\/([^/]+)\/([^/#?]+)/);
    if (!m || m[1] === "YOUR_GITHUB_ORG") return;
    const ctrl = new AbortController();
    fetch(`https://api.github.com/repos/${m[1]}/${m[2]}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => typeof j?.stargazers_count === "number" && setStars(j.stargazers_count))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [repoUrl]);
  return stars;
}

export function GitHubStar({ href }: { href: string }) {
  const stars = useStars(href);
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Star AtlasLogo on GitHub${stars === null ? "" : `, ${stars} stars`}`}
      className="group inline-flex min-h-9 items-stretch border border-line-strong text-sm transition-colors hover:border-ink"
    >
      <span className="flex items-center gap-2 px-3">
        <GitHubMark className="h-4 w-4" />
        <span className="hidden font-bold lg:inline">Star on GitHub</span>
        <span className="font-bold lg:hidden">Star</span>
      </span>
      {/* count segment only once there is a count, so it never reads as a second, empty button */}
      {stars !== null && (
        <span className="flex items-center gap-1.5 border-l border-line-strong px-3 font-mono text-xs tabular-nums transition-colors group-hover:border-ink">
          <Star className="h-3.5 w-3.5 transition-[color,fill,transform] duration-300 group-hover:rotate-[72deg] group-hover:scale-125 group-hover:fill-accent group-hover:text-accent" />
          {compact.format(stars)}
        </span>
      )}
    </a>
  );
}
