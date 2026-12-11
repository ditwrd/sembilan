import { useForm } from "@tanstack/react-form";
import { useState } from "react";

import { ChoiceGroup, DateField, FormAlert, NumberField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  ApiError,
  runConception,
  type ConceptionInput,
  ConceptionInput as ConceptionSchema,
  type ConceptionResult,
  formIssuesFrom,
  networkFormIssues,
  runOvulation,
  type OvulationInput,
  OvulationInput as OvulationSchema,
  type OvulationResult,
} from "@/lib/api";
import { formatDate } from "@/lib/dates";

import { ResultRegion, ResultSheet, ResultTable, ToolNote } from "./tool-ui";

type OvulationFormValues = {
  lmp: string;
  cycleLength: number;
};

export function OvulationTool() {
  const [result, setResult] = useState<OvulationResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: OvulationFormValues = {
    lmp: "",
    cycleLength: 28,
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: OvulationSchema,
      onBlur: OvulationSchema,
      onSubmit: OvulationSchema,
      onSubmitAsync: async ({ value }) => {
        const input: OvulationInput = { lmp: value.lmp, cycleLength: value.cycleLength };

        try {
          setResult(await runOvulation(input));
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
          <form.Field name="lmp">
            {(field) => (
              <DateField
                field={field}
                label="First day of your last period"
                description="Used to estimate the next ovulation and fertile window."
              />
            )}
          </form.Field>
          <form.Field name="cycleLength">
            {(field) => (
              <NumberField
                field={field}
                label="Cycle length in days"
                description="Between 21 and 45 days."
                min={21}
                max={45}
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
                {isSubmitting ? "Calculating…" : "Calculate"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          The estimate uses a 14-day luteal phase. Cycles outside 21–45 days need clinical advice.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="Your fertile window"
            rows={[
              { label: "Ovulation", value: formatDate(result.ovulation) },
              {
                label: "Fertile window",
                value: `${formatDate(result.fertileStart)} – ${formatDate(result.fertileEnd)}`,
              },
              {
                label: "Most fertile",
                value: `${formatDate(result.mostFertileStart)} – ${formatDate(result.mostFertileEnd)}`,
              },
              { label: "Next period", value: formatDate(result.nextPeriod) },
              { label: "Test from", value: formatDate(result.testFrom) },
              { label: "Due date if conceived", value: formatDate(result.dueIfConceived) },
              { label: "Window", value: result.windowLabel },
            ]}
          />
        )}
      </ResultRegion>

      {result === null ? null : (
        <ResultTable
          caption="Upcoming cycles"
          columns={["Cycle start", "Ovulation", "Fertile window", "Next period"]}
          rows={result.upcomingCycles.map((cycle) => [
            formatDate(cycle.cycleStart),
            formatDate(cycle.ovulation),
            `${formatDate(cycle.fertileStart)} – ${formatDate(cycle.fertileEnd)}`,
            formatDate(cycle.nextPeriod),
          ])}
        />
      )}
    </div>
  );
}

type ConceptionFormValues = {
  mode: "lmp" | "due";
  lmp: string;
  cycleLength: number;
  dueDate: string;
};

function buildConceptionInput(value: ConceptionFormValues): ConceptionInput {
  if (value.mode === "due") {
    return { mode: "due", dueDate: value.dueDate };
  }

  return { mode: "lmp", lmp: value.lmp, cycleLength: value.cycleLength };
}

function conceptionStatus(result: ConceptionResult): string {
  if (result.pastDue) return "The due date has passed.";

  if (result.beforeStart) return "Conception is still ahead.";

  return `${result.trimester.label} · ${result.weekDisplay} weeks ${result.day} days`;
}

export function ConceptionTool() {
  const [result, setResult] = useState<ConceptionResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: ConceptionFormValues = {
    mode: "lmp",
    lmp: "",
    cycleLength: 28,
    dueDate: "",
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: ConceptionSchema,
      onBlur: ConceptionSchema,
      onSubmit: ConceptionSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runConception(buildConceptionInput(value)));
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
          <form.Field name="mode">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="What do you know?"
                choices={[
                  { value: "lmp", label: "Last period" },
                  { value: "due", label: "Due date" },
                ]}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.mode}>
            {(mode) =>
              mode === "due" ? (
                <form.Field name="dueDate">
                  {(field) => <DateField field={field} label="Due date" />}
                </form.Field>
              ) : (
                <>
                  <form.Field name="lmp">
                    {(field) => <DateField field={field} label="First day of your last period" />}
                  </form.Field>
                  <form.Field name="cycleLength">
                    {(field) => (
                      <NumberField field={field} label="Cycle length in days" min={21} max={45} />
                    )}
                  </form.Field>
                </>
              )
            }
          </form.Subscribe>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Calculating…" : "Find conception date"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          Conception is estimated 14 days before the next period starts. The window covers the six
          days before and the day of ovulation.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="Likely conception"
            rows={[
              { label: "Conception", value: formatDate(result.conception) },
              {
                label: "Fertile window",
                value: `${formatDate(result.windowStart)} – ${formatDate(result.windowEnd)}`,
              },
              { label: "Due date", value: formatDate(result.dueDate) },
              { label: "Progress", value: conceptionStatus(result) },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}
