import { createFileRoute } from "@tanstack/react-router";

import { TimelineContent } from "./_authenticated.timeline";

export const Route = createFileRoute("/_authenticated/demo/timeline")({
  component: DemoTimelinePage,
});

function DemoTimelinePage() {
  return <TimelineContent demo />;
}
