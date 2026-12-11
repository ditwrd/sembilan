import { useForm } from "@tanstack/react-form";
import { useState } from "react";

import { DateField, FormAlert, NumberField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  ApiError,
  type BabySizeInput,
  BabySizeInput as BabySizeSchema,
  type BabySizeResult,
  type DateLookupInput,
  DateLookupInput as DateLookupSchema,
  type DateLookupResult,
  type Milestone,
  type MilestonesInput,
  MilestonesInput as MilestonesSchema,
  type MilestonesResult,
  formIssuesFrom,
  networkFormIssues,
  runBabySize,
  runDateLookup,
  runMilestones,
  runWeek,
  runWeeksToMonths,
  type Segment,
  type WeekInput,
  WeekInput as WeekSchema,
  type WeekResult,
  type WeeksToMonthsInput,
  WeeksToMonthsInput as WeeksToMonthsSchema,
  type WeeksToMonthsResult,
} from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { formatSize } from "@/lib/measure";

import { ResultRegion, ResultSheet, ResultTable, ToolNote } from "./tool-ui";

function SegmentsTable({ segments }: { segments: Segment[] }) {
  return (
    <ResultTable
      caption="Trimester segments"
      columns={["Trimester", "Start week", "End week"]}
      rows={segments.map((segment) => [
        `T${segment.trimester}`,
        String(segment.startWeek),
        String(segment.endWeek),
      ])}
    />
  );
}

type WeekFormValues = {
  dueDate: string;
};

export function WeekTool() {
  const [result, setResult] = useState<WeekResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const initialValues: WeekFormValues = { dueDate: "" };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: WeekSchema,
      onBlur: WeekSchema,
      onSubmit: WeekSchema,
      onSubmitAsync: async ({ value }) => {
        const input: WeekInput = { dueDate: value.dueDate };

        try {
          setResult(await runWeek(input));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          if (error instanceof ApiError) {
            const issues = formIssuesFrom(error);
            setFormMessage(issues.form);

            return issues;
          }

          const issues = networkFormIssues();
          setFormMessage(issues.form);

          return issues;
        }
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-5">
          <form.Field name="dueDate">
            {(field) => <DateField field={field} label="Due date" />}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Calculating…" : "Show this week"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          The week counter follows the last-period convention: week 1 starts at the first day of the
          last period.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="This week"
            rows={[
              {
                label: "Current",
                value: `${result.weekDisplay} weeks ${result.day} days`,
              },
              { label: "Medical week", value: String(result.medicalWeek) },
              { label: "Trimester", value: result.trimester.label },
              { label: "Due date", value: formatDate(result.dueDate) },
              { label: "Weeks left", value: String(result.weeksLeft) },
              { label: "Complete", value: `${result.percent}%` },
              {
                label: "Baby size",
                value:
                  result.babySize === null
                    ? "—"
                    : `${result.babySize.label} · ${formatSize(result.babySize.size)}`,
              },
            ]}
          />
        )}
      </ResultRegion>

      {result === null ? null : <SegmentsTable segments={result.segments} />}
    </div>
  );
}

type DateLookupFormValues = {
  dueDate: string;
  dateToCheck: string;
};

export function DateLookupTool() {
  const [result, setResult] = useState<DateLookupResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const initialValues: DateLookupFormValues = { dueDate: "", dateToCheck: "" };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: DateLookupSchema,
      onBlur: DateLookupSchema,
      onSubmit: DateLookupSchema,
      onSubmitAsync: async ({ value }) => {
        const input: DateLookupInput = {
          dueDate: value.dueDate,
          dateToCheck: value.dateToCheck,
        };

        try {
          setResult(await runDateLookup(input));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          if (error instanceof ApiError) {
            const issues = formIssuesFrom(error);
            setFormMessage(issues.form);

            return issues;
          }

          const issues = networkFormIssues();
          setFormMessage(issues.form);

          return issues;
        }
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-5">
          <form.Field name="dueDate">
            {(field) => <DateField field={field} label="Due date" />}
          </form.Field>
          <form.Field name="dateToCheck">
            {(field) => <DateField field={field} label="Date to look up" />}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Looking up…" : "Look up the date"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          The lookup is anchored on the due date, so it answers for any day of the pregnancy, past
          or future.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="On that date"
            rows={[
              {
                label: "Week",
                value: `${result.weekDisplay} weeks ${result.day} days`,
              },
              { label: "Medical week", value: String(result.medicalWeek) },
              { label: "Trimester", value: result.trimester.label },
            ]}
          />
        )}
      </ResultRegion>

      {result === null ? null : <SegmentsTable segments={result.segments} />}
    </div>
  );
}

type WeeksToMonthsFormValues = {
  week: number;
};

export function WeeksToMonthsTool() {
  const [result, setResult] = useState<WeeksToMonthsResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const initialValues: WeeksToMonthsFormValues = { week: 20 };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: WeeksToMonthsSchema,
      onBlur: WeeksToMonthsSchema,
      onSubmit: WeeksToMonthsSchema,
      onSubmitAsync: async ({ value }) => {
        const input: WeeksToMonthsInput = { week: value.week };

        try {
          setResult(await runWeeksToMonths(input));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          if (error instanceof ApiError) {
            const issues = formIssuesFrom(error);
            setFormMessage(issues.form);

            return issues;
          }

          const issues = networkFormIssues();
          setFormMessage(issues.form);

          return issues;
        }
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-5">
          <form.Field name="week">
            {(field) => (
              <NumberField
                field={field}
                label="Week of pregnancy"
                description="Use the medical week number, 1 to 40."
                min={1}
                max={40}
              />
            )}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Converting…" : "Convert to months"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          Months here are calendar months of pregnancy, not the lunar months some apps use.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="About this month"
            rows={[
              { label: "Month", value: String(result.month) },
              { label: "Trimester", value: `T${result.trimester}` },
              { label: "Label", value: result.label },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}

type BabySizeFormValues = {
  week: number;
  dueDate: string;
};

function buildBabySizeInput(value: BabySizeFormValues): BabySizeInput {
  const input: BabySizeInput = { week: value.week };

  if (value.dueDate !== "") {
    input.dueDate = value.dueDate;
  }

  return input;
}

export function BabySizeTool() {
  const [result, setResult] = useState<BabySizeResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const initialValues: BabySizeFormValues = { week: 20, dueDate: "" };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: BabySizeSchema,
      onBlur: BabySizeSchema,
      onSubmit: BabySizeSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runBabySize(buildBabySizeInput(value)));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          if (error instanceof ApiError) {
            const issues = formIssuesFrom(error);
            setFormMessage(issues.form);

            return issues;
          }

          const issues = networkFormIssues();
          setFormMessage(issues.form);

          return issues;
        }
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-5">
          <form.Field name="week">
            {(field) => (
              <NumberField
                field={field}
                label="Medical week"
                description="Comparisons exist from week 4 to week 40."
                min={4}
                max={40}
              />
            )}
          </form.Field>
          <form.Field name="dueDate">
            {(field) => (
              <DateField
                field={field}
                label="Due date (optional)"
                description="Add a due date to see how far along you are today."
              />
            )}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Finding…" : "Show the size"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          Sizes are the source table's display strings. They describe average growth, not this
          baby's measurements.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title={`Week ${result.week}`}
            rows={[
              { label: "Compared to", value: result.label },
              { label: "Length", value: formatSize(result.size) },
              {
                label: "Your current week",
                value: result.currentWeek === undefined ? "—" : String(result.currentWeek),
              },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}

type MilestonesFormValues = {
  dueDate: string;
};

function milestoneWhen(milestone: Milestone): string {
  if (milestone.isPast) return "Past";

  if (milestone.daysFromAsOf === 0) return "Today";

  return `${milestone.daysFromAsOf} days`;
}

export function MilestonesTool() {
  const [result, setResult] = useState<MilestonesResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);
  const initialValues: MilestonesFormValues = { dueDate: "" };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: MilestonesSchema,
      onBlur: MilestonesSchema,
      onSubmit: MilestonesSchema,
      onSubmitAsync: async ({ value }) => {
        const input: MilestonesInput = { dueDate: value.dueDate };

        try {
          setResult(await runMilestones(input));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          if (error instanceof ApiError) {
            const issues = formIssuesFrom(error);
            setFormMessage(issues.form);

            return issues;
          }

          const issues = networkFormIssues();
          setFormMessage(issues.form);

          return issues;
        }
      },
    },
  });

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void form.handleSubmit();
        }}
      >
        <FieldGroup className="gap-5">
          <form.Field name="dueDate">
            {(field) => <DateField field={field} label="Due date" />}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Building…" : "Show milestones"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>Milestones are anchored to the due date and listed in date order.</ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultTable
            caption="Milestones"
            columns={["Milestone", "Week", "Date", "When"]}
            rows={result.milestones.map((milestone) => [
              milestone.label,
              String(milestone.week),
              formatDate(milestone.date),
              milestoneWhen(milestone),
            ])}
          />
        )}
      </ResultRegion>
    </div>
  );
}
