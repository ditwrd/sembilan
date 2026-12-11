export const TOOL_SLUGS = [
  "ovulation-calculator",
  "conception-calculator",
  "pregnancy-due-date-calculator",
  "ivf-due-date-calculator",
  "crl-calculator",
  "pregnancy-week-calculator",
  "pregnancy-date-lookup",
  "pregnancy-weeks-to-months",
  "baby-size-by-week",
  "pregnancy-milestone-timeline",
  "pregnancy-bmi-calculator",
  "pregnancy-weight-gain-calculator",
] as const;

export type ToolSlug = (typeof TOOL_SLUGS)[number];

export type ToolGroupId = "conceive" | "dating" | "weekly" | "health";

export type ToolMeta = {
  slug: ToolSlug;
  number: number;
  title: string;
  purpose: string;
  group: ToolGroupId;
};

export type ToolGroup = {
  id: ToolGroupId;
  title: string;
  tools: ToolMeta[];
};

const TOOLS: ToolMeta[] = [
  {
    slug: "ovulation-calculator",
    number: 1,
    title: "Ovulation",
    purpose: "Find the fertile window and the next six cycles from an LMP date.",
    group: "conceive",
  },
  {
    slug: "conception-calculator",
    number: 2,
    title: "Conception",
    purpose: "Estimate when conception happened, from an LMP or a due date.",
    group: "conceive",
  },
  {
    slug: "pregnancy-due-date-calculator",
    number: 3,
    title: "Due date",
    purpose: "Turn an LMP or the weeks so far into a due date.",
    group: "dating",
  },
  {
    slug: "ivf-due-date-calculator",
    number: 4,
    title: "IVF transfer",
    purpose: "Date a pregnancy from a retrieval or a day-3, day-5, or day-6 transfer.",
    group: "dating",
  },
  {
    slug: "crl-calculator",
    number: 5,
    title: "CRL dating",
    purpose: "Convert a crown–rump length or a scan week into dates.",
    group: "dating",
  },
  {
    slug: "pregnancy-week-calculator",
    number: 6,
    title: "Week calculator",
    purpose: "See the current week, day, and trimester from a due date.",
    group: "weekly",
  },
  {
    slug: "pregnancy-date-lookup",
    number: 7,
    title: "Date lookup",
    purpose: "Ask what week any date falls in during the pregnancy.",
    group: "weekly",
  },
  {
    slug: "pregnancy-weeks-to-months",
    number: 8,
    title: "Weeks to months",
    purpose: "Map a pregnancy week to its month and trimester.",
    group: "weekly",
  },
  {
    slug: "baby-size-by-week",
    number: 9,
    title: "Baby size",
    purpose: "Compare the week with a familiar fruit or vegetable.",
    group: "weekly",
  },
  {
    slug: "pregnancy-milestone-timeline",
    number: 10,
    title: "Milestones",
    purpose: "List the dated milestones from an LMP to the due date.",
    group: "weekly",
  },
  {
    slug: "pregnancy-bmi-calculator",
    number: 11,
    title: "BMI",
    purpose: "Read a pre-pregnancy BMI and the healthy weight range.",
    group: "health",
  },
  {
    slug: "pregnancy-weight-gain-calculator",
    number: 12,
    title: "Weight gain",
    purpose: "Compare weight gain with the typical range for the week.",
    group: "health",
  },
];

const GROUP_TITLES: { id: ToolGroupId; title: string }[] = [
  { id: "conceive", title: "Trying to conceive" },
  { id: "dating", title: "Due date & dating" },
  { id: "weekly", title: "Week by week" },
  { id: "health", title: "Health & weight" },
];

const TOOL_BY_SLUG = new Map<string, ToolMeta>(TOOLS.map((tool) => [tool.slug, tool]));

const TOOL_GROUPS: ToolGroup[] = GROUP_TITLES.map((group) => ({
  id: group.id,
  title: group.title,
  tools: TOOLS.filter((tool) => tool.group === group.id),
}));

export function toolBySlug(slug: string): ToolMeta | undefined {
  return TOOL_BY_SLUG.get(slug);
}

export function toolGroups(): ToolGroup[] {
  return TOOL_GROUPS;
}

export function allTools(): ToolMeta[] {
  return TOOLS;
}
