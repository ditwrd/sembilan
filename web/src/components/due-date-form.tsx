import { useForm } from "@tanstack/react-form";
import { useRef, useState } from "react";

import { ChoiceGroup, DateField, FormAlert, NumberField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import {
  ApiError,
  SettingsInput,
  formIssuesFrom,
  networkFormIssues,
  type AppState,
} from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { useSaveSettings } from "@/lib/queries";

type DueDateMode = "due_date" | "lmp" | "weeks";

type DueDateFormValues = {
  mode: DueDateMode;
  dueDate: string;
  lmp: string;
  weeks: number;
  days: number;
};

type DueDateFormProps = {
  initialDueDate?: string;
  submitLabel: string;
  dateLabel?: string;
  onSaved?: (state: AppState) => void;
};

const MODE_CHOICES = [
  { value: "due_date", label: "I know the due date" },
  { value: "lmp", label: "I know the first day of the last period" },
  { value: "weeks", label: "I know how many weeks and days" },
] as const;

function settingsInput(value: DueDateFormValues): SettingsInput {
  if (value.mode === "due_date") {
    return { mode: "due_date", dueDate: value.dueDate };
  }

  if (value.mode === "lmp") {
    return { mode: "lmp", lmp: value.lmp };
  }

  return { mode: "weeks", weeks: value.weeks, days: value.days };
}

export function DueDateForm({
  initialDueDate,
  submitLabel,
  dateLabel = "Due date",
  onSaved,
}: DueDateFormProps) {
  const saveSettings = useSaveSettings();
  const savedState = useRef<AppState | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: DueDateFormValues = {
    mode: "due_date",
    dueDate: initialDueDate ?? "",
    lmp: "",
    weeks: 18,
    days: 0,
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: SettingsInput,
      onBlur: SettingsInput,
      onSubmit: SettingsInput,
      onSubmitAsync: async ({ value }) => {
        try {
          savedState.current = await saveSettings.mutateAsync(settingsInput(value));
          setFormMessage(null);

          return undefined;
        } catch (error) {
          const issues = error instanceof ApiError ? formIssuesFrom(error) : networkFormIssues();

          setFormMessage(issues.form);

          return issues;
        }
      },
    },
    onSubmit: () => {
      const state = savedState.current;

      if (state === null) {
        return;
      }

      toast.add({
        title: "Due date saved",
        description:
          state.settings === null ? "The due date was saved." : formatDate(state.settings.dueDate),
      });
      onSaved?.(state);
    },
  });

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      className="flex flex-col gap-6"
    >
      <FieldGroup className="gap-5">
        <form.Field name="mode">
          {(field) => (
            <ChoiceGroup field={field} legend="What do you know?" choices={MODE_CHOICES} />
          )}
        </form.Field>

        <form.Subscribe selector={(state) => state.values.mode}>
          {(mode) =>
            mode === "due_date" ? (
              <form.Field name="dueDate">
                {(field) => (
                  <DateField
                    field={field}
                    label={dateLabel}
                    description="Use the date your clinician gave you."
                  />
                )}
              </form.Field>
            ) : mode === "lmp" ? (
              <form.Field name="lmp">
                {(field) => (
                  <DateField
                    field={field}
                    label="First day of the last period"
                    description="Used with a 28-day cycle to estimate the due date."
                  />
                )}
              </form.Field>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <form.Field name="weeks">
                  {(field) => <NumberField field={field} label="Weeks" min="0" max="42" />}
                </form.Field>
                <form.Field name="days">
                  {(field) => <NumberField field={field} label="Days" min="0" max="6" />}
                </form.Field>
              </div>
            )
          }
        </form.Subscribe>
      </FieldGroup>

      {formMessage === null ? null : <FormAlert message={formMessage} />}

      <div className="flex flex-col gap-5">
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full rounded-sm bg-foreground px-5 text-sm text-background hover:bg-[var(--accent)] hover:text-surface"
            >
              {isSubmitting ? "Saving…" : submitLabel}
            </Button>
          )}
        </form.Subscribe>
      </div>
    </form>
  );
}
