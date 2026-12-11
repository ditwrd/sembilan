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
    <article className="mx-auto flex w-full max-w-[720px] flex-col px-5 sm:px-10">
      <header>
        <p className="type-label text-muted-foreground">
          Tool {String(tool.number).padStart(2, "0")}
        </p>
        <h1 className="type-display mt-3 text-foreground">{tool.title}</h1>
        <p className="type-subtitle mt-4 max-w-[60ch] text-muted-foreground">{tool.purpose}</p>
      </header>

      <div className="mt-8 border-t border-line" />

      <div className="mt-8">
        <ToolView slug={tool.slug} />
      </div>

      <Disclaimer />
    </article>
  );
}
