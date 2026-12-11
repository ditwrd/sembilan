import { createFileRoute, notFound } from "@tanstack/react-router";

import { ToolView } from "@/components/tools";
import { Disclaimer } from "@/components/tools/tool-ui";
import { toolBySlug } from "@/lib/tool-catalog";

export const Route = createFileRoute("/_authenticated/tools/$slug")({
  loader: ({ params }) => {
    const tool = toolBySlug(params.slug);

    if (tool === undefined) {
      throw notFound();
    }

    return tool;
  },
  component: ToolPage,
});

function ToolPage() {
  const tool = Route.useLoaderData();

  return (
    <article className="flex flex-col gap-8">
      <header>
        <p className="text-xs tracking-[0.16em] text-muted uppercase">
          Tool {String(tool.number).padStart(2, "0")}
        </p>
        <h1 className="mt-1 font-serif text-4xl text-ink">{tool.title}</h1>
        <p className="mt-3 max-w-prose text-muted">{tool.purpose}</p>
      </header>

      <ToolView slug={tool.slug} />

      <Disclaimer />
    </article>
  );
}
