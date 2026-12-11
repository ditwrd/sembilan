import { type, Type, TraversalError } from "arktype";

/* ------------------------------------------------------------------ *
 * I/O boundary schemas. Every schema is a module-scope literal so
 * @ark/aot can precompile it without `new Function` (CSP forbids it).
 * ------------------------------------------------------------------ */

export const Session = type({
  authenticated: "boolean",
  version: "string",
  commit: "string",
});

export type Session = typeof Session.infer;

export const Trimester = type({
  index: "number.integer",
  label: "string",
  shortLabel: "string",
  progress: "number",
});

export type Trimester = typeof Trimester.infer;

export const BabySize = type({
  week: "number.integer",
  label: "string",
  size: "string",
});

export type BabySize = typeof BabySize.infer;

export const NextMilestone = type({
  id: "string",
  label: "string",
  date: "string",
  daysFromAsOf: "number.integer",
  isPast: "boolean",
});

export type NextMilestone = typeof NextMilestone.infer;

export const Milestone = type({
  id: "string",
  label: "string",
  date: "string",
  daysFromAsOf: "number.integer",
  isPast: "boolean",
  week: "number.integer",
});

export type Milestone = typeof Milestone.infer;

export const Progress = type({
  weekDisplay: "number.integer",
  day: "number.integer",
  medicalWeek: "number.integer",
  trimester: Trimester,
  trimesterProgress: "number",
  percent: "number.integer",
  daysElapsed: "number.integer",
  daysRemaining: "number.integer",
  weeksLeft: "number.integer",
  dueDate: "string",
  lmp: "string",
  pastDue: "boolean",
  beforeStart: "boolean",
  babySize: BabySize.or("null"),
  nextMilestone: NextMilestone.or("null"),
});

export type Progress = typeof Progress.infer;

export const Settings = type({
  dueDate: "string",
  updatedAt: "string",
});

export type Settings = typeof Settings.infer;

export const AppState = type({
  settings: Settings.or("null"),
  today: "string",
  timezone: "string",
  progress: Progress.or("null"),
});

export type AppState = typeof AppState.infer;

export const TimelineWeek = type({
  medicalWeek: "number.integer",
  start: "string",
  end: "string",
  trimester: "number.integer",
  current: "boolean",
  babySize: BabySize.or("null"),
  milestones: Milestone.array(),
});

export type TimelineWeek = typeof TimelineWeek.infer;

export const Timeline = type({
  weeks: TimelineWeek.array(),
  milestones: Milestone.array(),
  current: type({ medicalWeek: "number.integer", weekDisplay: "number.integer" }).or("null"),
});

export type Timeline = typeof Timeline.infer;

/* Settings writes */

export const DueDateInput = type({
  mode: "'due_date'",
  dueDate: "string",
});

export const LmpInput = type({
  mode: "'lmp'",
  lmp: "string",
});

export const WeeksInput = type({
  mode: "'weeks'",
  weeks: "number.integer",
  days: "number.integer",
});

export const SettingsInput = type(DueDateInput.or(LmpInput).or(WeeksInput));

export type SettingsInput = typeof SettingsInput.infer;

/* Tool input contracts */

export const OvulationInput = type({
  lmp: "string",
  "cycleLength?": "number.integer",
});

export type OvulationInput = typeof OvulationInput.infer;

export const ConceptionByLmp = type({
  mode: "'lmp'",
  lmp: "string",
  "cycleLength?": "number.integer",
});

export const ConceptionByDue = type({
  mode: "'due'",
  dueDate: "string",
});

export const ConceptionInput = type(ConceptionByLmp.or(ConceptionByDue));

export type ConceptionInput = typeof ConceptionInput.infer;

export const CrlByLength = type({
  mode: "'crl'",
  crlMm: "number",
  scanDate: "string",
});

export const CrlByWeeks = type({
  mode: "'weeks'",
  weeks: "number.integer",
  days: "number.integer",
  "scanDate?": "string",
});

export const CrlInput = type(CrlByLength.or(CrlByWeeks));

export type CrlInput = typeof CrlInput.infer;

export const IvfInput = type({
  transferType: "'retrieval' | 'day3' | 'day5' | 'day6'",
  transferDate: "string",
});

export type IvfInput = typeof IvfInput.infer;

export const WeekInput = type({ dueDate: "string" });

export type WeekInput = typeof WeekInput.infer;

export const DateLookupInput = type({
  dueDate: "string",
  dateToCheck: "string",
});

export type DateLookupInput = typeof DateLookupInput.infer;

export const WeeksToMonthsInput = type({ week: "number.integer" });

export type WeeksToMonthsInput = typeof WeeksToMonthsInput.infer;

export const BabySizeInput = type({
  week: "number.integer",
  "dueDate?": "string",
});

export type BabySizeInput = typeof BabySizeInput.infer;

export const MilestonesInput = type({ dueDate: "string" });

export type MilestonesInput = typeof MilestonesInput.infer;

export const BmiInput = type({
  units: "'metric' | 'imperial'",
  "background?": "'standard' | 'asian'",
  "heightCm?": "number",
  "weightKg?": "number",
  "heightFt?": "number",
  "heightIn?": "number",
  "weightLb?": "number",
});

export type BmiInput = typeof BmiInput.infer;

export const WeightGainInput = type({
  units: "'metric' | 'imperial'",
  "heightCm?": "number",
  "heightFt?": "number",
  "heightIn?": "number",
  "prePregnancyKg?": "number",
  "currentKg?": "number",
  "prePregnancyLb?": "number",
  "currentLb?": "number",
  week: "number.integer",
  "expecting?": "'one' | 'twins'",
});

export type WeightGainInput = typeof WeightGainInput.infer;

/* Tool result contracts */

const Range = type({ low: "number", high: "number" });

export type Range = typeof Range.infer;

export const Cycle = type({
  cycleStart: "string",
  ovulation: "string",
  fertileStart: "string",
  fertileEnd: "string",
  nextPeriod: "string",
});

export type Cycle = typeof Cycle.infer;

export const OvulationResult = type({
  ovulation: "string",
  fertileStart: "string",
  fertileEnd: "string",
  mostFertileStart: "string",
  mostFertileEnd: "string",
  nextPeriod: "string",
  testFrom: "string",
  dueIfConceived: "string",
  windowLabel: "string",
  upcomingCycles: Cycle.array(),
});

export type OvulationResult = typeof OvulationResult.infer;

export const ConceptionResult = type({
  conception: "string",
  windowStart: "string",
  windowEnd: "string",
  dueDate: "string",
  weekDisplay: "number.integer",
  day: "number.integer",
  trimester: Trimester,
  "pastDue?": "boolean",
  "beforeStart?": "boolean",
});

export type ConceptionResult = typeof ConceptionResult.infer;

export const DueDateResult = type({
  dueDate: "string",
  lmp: "string",
  weekDisplay: "number.integer",
  day: "number.integer",
  medicalWeek: "number.integer",
  trimester: Trimester,
});

export type DueDateResult = typeof DueDateResult.infer;

export const IvfResult = type({
  dueDate: "string",
  lmp: "string",
  firstScan: "string",
  weekDisplay: "number.integer",
  day: "number.integer",
  trimester: Trimester,
  transferType: "string",
});

export type IvfResult = typeof IvfResult.infer;

export const CrlResult = type({
  weeks: "number.integer",
  days: "number.integer",
  crlMm: "number",
  "range?": Range,
  "dueDate?": "string",
  "progress?": Progress,
});

export type CrlResult = typeof CrlResult.infer;

export const Segment = type({
  trimester: "number.integer",
  startWeek: "number.integer",
  endWeek: "number.integer",
});

export type Segment = typeof Segment.infer;

export const WeekResult = Progress.and(
  type({
    segments: Segment.array(),
  }),
);

export type WeekResult = typeof WeekResult.infer;

export const DateLookupResult = type({
  weekDisplay: "number.integer",
  day: "number.integer",
  medicalWeek: "number.integer",
  trimester: Trimester,
  segments: Segment.array(),
});

export type DateLookupResult = typeof DateLookupResult.infer;

export const WeeksToMonthsResult = type({
  month: "number.integer",
  trimester: "number.integer",
  label: "string",
});

export type WeeksToMonthsResult = typeof WeeksToMonthsResult.infer;

export const BabySizeResult = type({
  week: "number.integer",
  label: "string",
  size: "string",
  "currentWeek?": "number.integer",
});

export type BabySizeResult = typeof BabySizeResult.infer;

export const MilestonesResult = type({
  milestones: Milestone.array(),
});

export type MilestonesResult = typeof MilestonesResult.infer;

export const BmiResult = type({
  bmi: "number",
  band: "string",
  healthyMinKg: "number",
  healthyMaxKg: "number",
  healthyMinLb: "number",
  healthyMaxLb: "number",
});

export type BmiResult = typeof BmiResult.infer;

export const WeightGainResult = type({
  bmi: "number",
  band: "string",
  prePregnancyKg: "number",
  currentKg: "number",
  gainKg: "number",
  gainLb: "number.integer",
  "typicalByWeek?": Range,
  "typicalTotal?": Range,
  "note?": "string",
  status: "'below' | 'within' | 'above' | 'unknown'",
});

export type WeightGainResult = typeof WeightGainResult.infer;

/* Error envelope */

export const ApiErrorEnvelope = type({
  error: type({
    code: "string",
    message: "string",
    "fields?": type({ "[string]": "string" }),
  }),
});

export type ApiErrorEnvelope = typeof ApiErrorEnvelope.infer;

export type FieldErrors = { [name: string]: string };

export type FormIssueMap = {
  form: string;
  fields: { [name: string]: { message: string } };
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: FieldErrors;

  constructor(status: number, code: string, message: string, fields: FieldErrors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

/* ------------------------------------------------------------------ *
 * Transport
 * ------------------------------------------------------------------ */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

function fallbackMessage(status: number): string {
  if (status === 403) return "The request was blocked. Reload the app and try again.";

  if (status === 404) return "The server could not find that record.";

  if (status === 409) return "The pregnancy is not set up yet.";

  if (status === 429) return "Too many attempts. Wait a moment and try again.";

  if (status >= 500) return "The server hit a problem. Try again.";

  return "The request failed. Try again.";
}

function toApiError(status: number, payload: JsonValue): ApiError {
  const envelope = ApiErrorEnvelope(payload);

  if (envelope instanceof type.errors) {
    return new ApiError(status, "internal", fallbackMessage(status), {});
  }

  return new ApiError(
    status,
    envelope.error.code,
    envelope.error.message,
    envelope.error.fields ?? {},
  );
}

async function readPayload(response: Response): Promise<JsonValue> {
  try {
    const payload: JsonValue = await response.json();

    return payload;
  } catch {
    return null;
  }
}

async function requestPayload(
  method: HttpMethod,
  path: string,
  body: JsonValue | undefined,
): Promise<JsonValue> {
  const headers = new Headers({ Accept: "application/json" });

  const init: RequestInit = {
    method,
    credentials: "same-origin",
    headers,
  };

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
    init.body = JSON.stringify(body);
  }

  const response = await fetch(path, init);

  if (!response.ok) {
    if (response.status === 401 && path !== "/api/login") {
      unauthorizedHandler?.();
    }

    const payload = await readPayload(response);
    throw toApiError(response.status, payload);
  }

  if (response.status === 204) {
    return null;
  }

  return readPayload(response);
}

function parsePayload<T>(payload: JsonValue, schema: Type<T>): T {
  try {
    // SAFETY: `assert` narrows the payload to the schema's output type; the
    // generic `T` is that same output type, but the arktype signature cannot
    // propagate it through the generic parameter.
    return schema.assert(payload) as T;
  } catch (error) {
    if (error instanceof TraversalError) {
      throw new ApiError(502, "internal", "The server sent an unexpected response.", {});
    }

    throw error;
  }
}

export function formIssuesFrom(error: ApiError): FormIssueMap {
  const issues = Object.fromEntries(
    Object.entries(error.fields).map(([name, message]) => [name, { message }]),
  );

  return { form: error.message, fields: issues };
}

export function networkFormIssues(): FormIssueMap {
  return {
    form: "Could not reach the server. Check your connection and try again.",
    fields: {},
  };
}

/* ------------------------------------------------------------------ *
 * Endpoints (§7)
 * ------------------------------------------------------------------ */

export async function getSession(): Promise<Session> {
  return parsePayload(await requestPayload("GET", "/api/session", undefined), Session);
}

export async function login(password: string): Promise<void> {
  await requestPayload("POST", "/api/login", { password });
}

export async function logout(): Promise<void> {
  await requestPayload("POST", "/api/logout", undefined);
}

export async function getState(demo = false): Promise<AppState> {
  return parsePayload(
    await requestPayload("GET", demo ? "/api/state?demo=1" : "/api/state", undefined),
    AppState,
  );
}

export async function putSettings(input: SettingsInput): Promise<AppState> {
  return parsePayload(await requestPayload("PUT", "/api/settings", { ...input }), AppState);
}

export async function deleteSettings(): Promise<void> {
  await requestPayload("DELETE", "/api/settings", undefined);
}

export async function getTimeline(demo = false): Promise<Timeline> {
  return parsePayload(
    await requestPayload("GET", demo ? "/api/timeline?demo=1" : "/api/timeline", undefined),
    Timeline,
  );
}

export async function downloadCalendar(): Promise<void> {
  const response = await fetch("/api/calendar.ics", { credentials: "same-origin" });

  if (!response.ok) {
    if (response.status === 401) {
      unauthorizedHandler?.();
    }

    const payload = await readPayload(response);
    throw toApiError(response.status, payload);
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = "sembilan.ics";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function runOvulation(input: OvulationInput): Promise<OvulationResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/ovulation", { ...input }),
    OvulationResult,
  );
}

export async function runConception(input: ConceptionInput): Promise<ConceptionResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/conception", { ...input }),
    ConceptionResult,
  );
}

export async function runDueDateTool(input: SettingsInput): Promise<DueDateResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/due-date", { ...input }),
    DueDateResult,
  );
}

export async function runIvf(input: IvfInput): Promise<IvfResult> {
  return parsePayload(await requestPayload("POST", "/api/tools/ivf", { ...input }), IvfResult);
}

export async function runCrl(input: CrlInput): Promise<CrlResult> {
  return parsePayload(await requestPayload("POST", "/api/tools/crl", { ...input }), CrlResult);
}

export async function runWeek(input: WeekInput): Promise<WeekResult> {
  return parsePayload(await requestPayload("POST", "/api/tools/week", { ...input }), WeekResult);
}

export async function runDateLookup(input: DateLookupInput): Promise<DateLookupResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/date-lookup", { ...input }),
    DateLookupResult,
  );
}

export async function runWeeksToMonths(input: WeeksToMonthsInput): Promise<WeeksToMonthsResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/weeks-to-months", { ...input }),
    WeeksToMonthsResult,
  );
}

export async function runBabySize(input: BabySizeInput): Promise<BabySizeResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/baby-size", { ...input }),
    BabySizeResult,
  );
}

export async function runMilestones(input: MilestonesInput): Promise<MilestonesResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/milestones", { ...input }),
    MilestonesResult,
  );
}

export async function runBmi(input: BmiInput): Promise<BmiResult> {
  return parsePayload(await requestPayload("POST", "/api/tools/bmi", { ...input }), BmiResult);
}

export async function runWeightGain(input: WeightGainInput): Promise<WeightGainResult> {
  return parsePayload(
    await requestPayload("POST", "/api/tools/weight-gain", { ...input }),
    WeightGainResult,
  );
}
