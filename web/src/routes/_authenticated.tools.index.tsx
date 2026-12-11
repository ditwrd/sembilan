import { createFileRoute, Link } from "@tanstack/react-router";

import { toolGroups } from "@/lib/tool-catalog";

export const Route = createFileRoute("/_authenticated/tools/")({
  component: ToolsIndexPage,
});

function ToolsIndexPage() {
  const groups = toolGroups();

  return (
    <article className="flex flex-col gap-10">
      <header>
        <p className="text-xs tracking-[0.16em] text-muted uppercase">Twelve tools</p>
        <h1 className="mt-1 font-serif text-4xl text-ink">Tools</h1>
        <p className="mt-3 max-w-prose text-muted">
          Twelve calculators for dating, growth, and health. Each one is a form and a result sheet,
          with the rule written above the numbers.
        </p>
      </header>

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`tool-group-${group.id}`}>
          <h2
            id={`tool-group-${group.id}`}
            className="border-b border-line pb-1 text-xs tracking-[0.16em] text-muted uppercase"
          >
            {group.title}
          </h2>
          <ol className="divide-y divide-line/70">
            {group.tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  to="/tools/$slug"
                  params={{ slug: tool.slug }}
                  className="flex min-h-11 items-baseline gap-4 py-4 hover:bg-surface/60"
                >
                  <span className="w-8 shrink-0 text-xs text-muted tabular-nums">
                    {String(tool.number).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif text-lg text-ink">{tool.title}</span>
                    <span className="mt-0.5 block text-sm text-muted">{tool.purpose}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </article>
  );
}
