import { createFileRoute, Link } from "@tanstack/react-router";

import { toolGroups } from "@/lib/tool-catalog";

export const Route = createFileRoute("/_authenticated/tools/")({
  component: ToolsIndexPage,
});

function ToolsIndexPage() {
  return <ToolsIndexContent />;
}

export function ToolsIndexContent() {
  const groups = toolGroups();

  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col px-5 sm:px-10">
      <header className="border-t border-line pt-8">
        <p className="type-label text-muted-foreground">Twelve tools</p>
        <h1 className="type-display mt-3 text-foreground">Tools</h1>
        <p className="type-subtitle mt-4 max-w-[60ch] text-muted-foreground">
          Twelve calculators for dating, growth, and health. Each one is a form and a result sheet,
          with the rule written above the numbers.
        </p>
      </header>

      {groups.map((group) => (
        <section key={group.id} aria-labelledby={`tool-group-${group.id}`}>
          <h2
            id={`tool-group-${group.id}`}
            className="type-label mt-12 border-t border-line pt-8 pb-2 text-muted-foreground"
          >
            {group.title}
          </h2>
          <ol>
            {group.tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  to="/tools/$slug"
                  params={{ slug: tool.slug }}
                  className="group grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-4 border-t border-line py-4"
                >
                  <span className="type-small tabular-nums text-muted-foreground">
                    {String(tool.number).padStart(2, "0")}
                  </span>
                  <span className="min-w-0">
                    <span className="type-title block text-xl text-foreground group-hover:underline group-focus-visible:underline decoration-1 underline-offset-4">
                      {tool.title}
                    </span>
                    <span className="type-small mt-1 block text-muted-foreground">
                      {tool.purpose}
                    </span>
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground">
                    →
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
