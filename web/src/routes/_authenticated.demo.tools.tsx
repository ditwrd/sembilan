import { createFileRoute } from "@tanstack/react-router";

import { ToolsIndexContent } from "./_authenticated.tools.index";

export const Route = createFileRoute("/_authenticated/demo/tools")({
  component: DemoToolsPage,
});

function DemoToolsPage() {
  return <ToolsIndexContent />;
}
