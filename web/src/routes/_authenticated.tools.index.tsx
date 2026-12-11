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
        <h1 className="type-display text-foreground">Tools</h1>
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
                  className="group flex min-w-0 flex-col gap-1 border-t border-line py-4"
                >
                  <span className="type-title block text-xl text-foreground decoration-1 underline-offset-4 group-hover:underline group-focus-visible:underline">
                    {tool.title}
                  </span>
                  <span className="type-small block text-muted-foreground">{tool.purpose}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </article>
  );
}
