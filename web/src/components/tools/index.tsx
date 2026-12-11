import type { ToolSlug } from "@/lib/tool-catalog";

import { ConceptionTool, OvulationTool } from "./conceive";
import { CrlTool, DueDateTool, IvfTool } from "./dating";
import { BmiTool, WeightGainTool } from "./health";
import {
  BabySizeTool,
  DateLookupTool,
  MilestonesTool,
  WeekTool,
  WeeksToMonthsTool,
} from "./weekly";

export function ToolView({ slug }: { slug: ToolSlug }) {
  if (slug === "ovulation-calculator") return <OvulationTool />;

  if (slug === "conception-calculator") return <ConceptionTool />;

  if (slug === "pregnancy-due-date-calculator") return <DueDateTool />;

  if (slug === "ivf-due-date-calculator") return <IvfTool />;

  if (slug === "crl-calculator") return <CrlTool />;

  if (slug === "pregnancy-week-calculator") return <WeekTool />;

  if (slug === "pregnancy-date-lookup") return <DateLookupTool />;

  if (slug === "pregnancy-weeks-to-months") return <WeeksToMonthsTool />;

  if (slug === "baby-size-by-week") return <BabySizeTool />;

  if (slug === "pregnancy-milestone-timeline") return <MilestonesTool />;

  if (slug === "pregnancy-bmi-calculator") return <BmiTool />;

  return <WeightGainTool />;
}
