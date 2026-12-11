import { createFileRoute, Link, notFound } from "@tanstack/react-router";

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
        <Link
          to="/tools"
          className="type-small inline-flex min-h-11 items-center text-muted-foreground underline decoration-line underline-offset-4 hover:text-foreground hover:decoration-signal"
        >
          All tools
        </Link>
        <h1 className="type-display mt-1 text-foreground">{tool.title}</h1>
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
