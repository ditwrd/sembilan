import { useForm } from "@tanstack/react-form";
import { useState } from "react";

import { ChoiceGroup, DateField, FormAlert, NumberField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  ApiError,
  type CrlInput,
  CrlInput as CrlSchema,
  type CrlResult,
  runCrl,
  type IvfInput,
  IvfInput as IvfSchema,
  type IvfResult,
  runIvf,
  type SettingsInput,
  SettingsInput as SettingsSchema,
  runDueDateTool,
  formIssuesFrom,
  networkFormIssues,
  type DueDateResult,
} from "@/lib/api";
import { formatDate } from "@/lib/dates";

import { ResultRegion, ResultSheet, ToolNote } from "./tool-ui";

type DueDateFormValues = {
  mode: "lmp" | "weeks";
  lmp: string;
  weeks: number;
  days: number;
};

function buildDueDateInput(value: DueDateFormValues): SettingsInput {
  if (value.mode === "lmp") {
    return { mode: "lmp", lmp: value.lmp };
  }

  return { mode: "weeks", weeks: value.weeks, days: value.days };
}

export function DueDateTool() {
  const [result, setResult] = useState<DueDateResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: DueDateFormValues = {
    mode: "lmp",
    lmp: "",
    weeks: 18,
    days: 0,
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: SettingsSchema,
      onBlur: SettingsSchema,
      onSubmit: SettingsSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runDueDateTool(buildDueDateInput(value)));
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
                legend="Count from"
                choices={[
                  { value: "lmp", label: "Last period" },
                  { value: "weeks", label: "Weeks and days pregnant" },
                ]}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.mode}>
            {(mode) =>
              mode === "lmp" ? (
                <form.Field name="lmp">
                  {(field) => <DateField field={field} label="First day of your last period" />}
                </form.Field>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <form.Field name="weeks">
                    {(field) => <NumberField field={field} label="Weeks" min={0} max={42} />}
                  </form.Field>
                  <form.Field name="days">
                    {(field) => <NumberField field={field} label="Days" min={0} max={6} />}
                  </form.Field>
                </div>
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
                {isSubmitting ? "Calculating…" : "Find due date"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          A due date is 280 days from the last period, or 266 days from conception.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="Your due date"
            rows={[
              { label: "Due date", value: formatDate(result.dueDate) },
              { label: "Last period", value: formatDate(result.lmp) },
              { label: "Medical week", value: String(result.medicalWeek) },
              { label: "Week display", value: `${result.weekDisplay} weeks ${result.day} days` },
              { label: "Trimester", value: result.trimester.label },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}

type IvfFormValues = {
  transferType: "retrieval" | "day3" | "day5" | "day6";
  transferDate: string;
};

export function IvfTool() {
  const [result, setResult] = useState<IvfResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: IvfFormValues = {
    transferType: "day5",
    transferDate: "",
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: IvfSchema,
      onBlur: IvfSchema,
      onSubmit: IvfSchema,
      onSubmitAsync: async ({ value }) => {
        const input: IvfInput = {
          transferType: value.transferType,
          transferDate: value.transferDate,
        };

        try {
          setResult(await runIvf(input));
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
          <form.Field name="transferType">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="What was transferred?"
                choices={[
                  { value: "retrieval", label: "Egg retrieval" },
                  { value: "day3", label: "Day 3 embryo" },
                  { value: "day5", label: "Day 5 blastocyst" },
                  { value: "day6", label: "Day 6 blastocyst" },
                ]}
              />
            )}
          </form.Field>
          <form.Field name="transferDate">
            {(field) => <DateField field={field} label="Transfer or retrieval date" />}
          </form.Field>

          {formMessage === null ? null : <FormAlert message={formMessage} />}

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 w-full rounded-none bg-primary px-5 text-sm text-primary-foreground hover:bg-ink/90 sm:w-auto"
              >
                {isSubmitting ? "Calculating…" : "Find due date"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          IVF dating replaces the last-period estimate. The first scan confirms it.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="IVF due date"
            rows={[
              { label: "Due date", value: formatDate(result.dueDate) },
              { label: "Equivalent last period", value: formatDate(result.lmp) },
              { label: "First scan", value: formatDate(result.firstScan) },
              { label: "Transfer", value: result.transferType },
              { label: "Week display", value: `${result.weekDisplay} weeks ${result.day} days` },
              { label: "Trimester", value: result.trimester.label },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}

type CrlFormValues = {
  mode: "crl" | "weeks";
  crlMm: number;
  scanDate: string;
  weeks: number;
  days: number;
};

function buildCrlInput(value: CrlFormValues): CrlInput {
  if (value.mode === "crl") {
    return { mode: "crl", crlMm: value.crlMm, scanDate: value.scanDate };
  }

  return { mode: "weeks", weeks: value.weeks, days: value.days };
}

export function CrlTool() {
  const [result, setResult] = useState<CrlResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: CrlFormValues = {
    mode: "crl",
    crlMm: 20,
    scanDate: "",
    weeks: 9,
    days: 0,
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: CrlSchema,
      onBlur: CrlSchema,
      onSubmit: CrlSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runCrl(buildCrlInput(value)));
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
                legend="Measure from"
                choices={[
                  { value: "crl", label: "Crown–rump length" },
                  { value: "weeks", label: "Weeks and days" },
                ]}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.mode}>
            {(mode) =>
              mode === "crl" ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <form.Field name="crlMm">
                      {(field) => (
                        <NumberField field={field} label="CRL in mm" min={2} max={84} step={0.1} />
                      )}
                    </form.Field>
                    <form.Field name="scanDate">
                      {(field) => <DateField field={field} label="Scan date" />}
                    </form.Field>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <form.Field name="weeks">
                    {(field) => <NumberField field={field} label="Weeks" min={6} max={14} />}
                  </form.Field>
                  <form.Field name="days">
                    {(field) => <NumberField field={field} label="Days" min={0} max={6} />}
                  </form.Field>
                </div>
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
                {isSubmitting ? "Calculating…" : "Estimate gestation"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          The crown–rump length formula dates a first-trimester scan. A CRL above 84 mm needs the
          head-circumference method.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="Gestation estimate"
            rows={[
              { label: "Weeks", value: String(result.weeks) },
              { label: "Days", value: String(result.days) },
              { label: "CRL", value: `${result.crlMm.toFixed(1)} mm` },
              {
                label: "Expected range",
                value:
                  result.range === undefined
                    ? "—"
                    : `${result.range.low.toFixed(1)}–${result.range.high.toFixed(1)} mm`,
              },
              {
                label: "Due date",
                value: result.dueDate === undefined ? "—" : formatDate(result.dueDate),
              },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}
