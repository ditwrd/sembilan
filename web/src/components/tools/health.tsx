import { useForm } from "@tanstack/react-form";
import { useState } from "react";

import { ChoiceGroup, FormAlert, NumberField } from "@/components/form-fields";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import {
  ApiError,
  type BmiInput,
  BmiInput as BmiSchema,
  type BmiResult,
  formIssuesFrom,
  networkFormIssues,
  runBmi,
  runWeightGain,
  type WeightGainInput,
  WeightGainInput as WeightGainSchema,
  type WeightGainResult,
} from "@/lib/api";

import { ResultRegion, ResultSheet, ToolNote } from "./tool-ui";

function decimal(value: number): string {
  return value.toFixed(1);
}

const KG_TO_LB = 2.20462262;

type BmiFormValues = {
  units: "metric" | "imperial";
  background: "standard" | "asian";
  heightCm: number;
  weightKg: number;
  heightFt: number;
  heightIn: number;
  weightLb: number;
};

function buildBmiInput(value: BmiFormValues): BmiInput {
  if (value.units === "metric") {
    return {
      units: "metric",
      background: value.background,
      heightCm: value.heightCm,
      weightKg: value.weightKg,
    };
  }

  return {
    units: "imperial",
    background: value.background,
    heightFt: value.heightFt,
    heightIn: value.heightIn,
    weightLb: value.weightLb,
  };
}

export function BmiTool() {
  const [result, setResult] = useState<BmiResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: BmiFormValues = {
    units: "metric",
    background: "standard",
    heightCm: 165,
    weightKg: 60,
    heightFt: 5,
    heightIn: 5,
    weightLb: 132,
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: BmiSchema,
      onBlur: BmiSchema,
      onSubmit: BmiSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runBmi(buildBmiInput(value)));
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
          <form.Field name="units">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="Units"
                choices={[
                  { value: "metric", label: "Centimetres and kilograms" },
                  { value: "imperial", label: "Feet and pounds" },
                ]}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.units}>
            {(units) =>
              units === "metric" ? (
                <div className="grid grid-cols-2 gap-4">
                  <form.Field name="heightCm">
                    {(field) => (
                      <NumberField field={field} label="Height in cm" min={120} max={220} />
                    )}
                  </form.Field>
                  <form.Field name="weightKg">
                    {(field) => (
                      <NumberField field={field} label="Weight in kg" min={30} max={300} />
                    )}
                  </form.Field>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4">
                  <form.Field name="heightFt">
                    {(field) => <NumberField field={field} label="Height, ft" min={4} max={7} />}
                  </form.Field>
                  <form.Field name="heightIn">
                    {(field) => <NumberField field={field} label="Height, in" min={0} max={11} />}
                  </form.Field>
                  <form.Field name="weightLb">
                    {(field) => <NumberField field={field} label="Weight, lb" min={66} max={660} />}
                  </form.Field>
                </div>
              )
            }
          </form.Subscribe>

          <form.Field name="background">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="BMI categories"
                choices={[
                  { value: "standard", label: "Standard thresholds" },
                  { value: "asian", label: "Asian thresholds" },
                ]}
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
                {isSubmitting ? "Calculating…" : "Calculate BMI"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          BMI is a screening number. It does not measure body fat or health on its own.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <ResultSheet
            title="Your BMI"
            rows={[
              { label: "BMI", value: decimal(result.bmi) },
              { label: "Band", value: result.band },
              {
                label: "Healthy range",
                value: `${decimal(result.healthyMinKg)}–${decimal(result.healthyMaxKg)} kg`,
              },
              {
                label: "In pounds",
                value: `${decimal(result.healthyMinLb)}–${decimal(result.healthyMaxLb)} lb`,
              },
            ]}
          />
        )}
      </ResultRegion>
    </div>
  );
}

type WeightGainFormValues = {
  units: "metric" | "imperial";
  heightCm: number;
  prePregnancyWeightKg: number;
  currentWeightKg: number;
  heightFt: number;
  heightIn: number;
  prePregnancyWeightLb: number;
  currentWeightLb: number;
  week: number;
  expecting: "one" | "twins";
};

function buildWeightGainInput(value: WeightGainFormValues): WeightGainInput {
  if (value.units === "metric") {
    return {
      units: "metric",
      heightCm: value.heightCm,
      prePregnancyKg: value.prePregnancyWeightKg,
      currentKg: value.currentWeightKg,
      week: value.week,
      expecting: value.expecting,
    };
  }

  return {
    units: "imperial",
    heightFt: value.heightFt,
    heightIn: value.heightIn,
    prePregnancyLb: value.prePregnancyWeightLb,
    currentLb: value.currentWeightLb,
    week: value.week,
    expecting: value.expecting,
  };
}

function statusLabel(status: WeightGainResult["status"]): string {
  if (status === "within") return "Within the typical range";

  if (status === "below") return "Below the typical range";

  if (status === "above") return "Above the typical range";

  return "No guideline for this combination";
}

export function WeightGainTool() {
  const [result, setResult] = useState<WeightGainResult | null>(null);
  const [formMessage, setFormMessage] = useState<string | null>(null);

  const initialValues: WeightGainFormValues = {
    units: "metric",
    heightCm: 165,
    prePregnancyWeightKg: 60,
    currentWeightKg: 67,
    heightFt: 5,
    heightIn: 5,
    prePregnancyWeightLb: 132,
    currentWeightLb: 148,
    week: 20,
    expecting: "one",
  };

  const form = useForm({
    defaultValues: initialValues,
    validators: {
      onChange: WeightGainSchema,
      onBlur: WeightGainSchema,
      onSubmit: WeightGainSchema,
      onSubmitAsync: async ({ value }) => {
        try {
          setResult(await runWeightGain(buildWeightGainInput(value)));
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
          <form.Field name="units">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="Units"
                choices={[
                  { value: "metric", label: "Centimetres and kilograms" },
                  { value: "imperial", label: "Feet and pounds" },
                ]}
              />
            )}
          </form.Field>

          <form.Subscribe selector={(state) => state.values.units}>
            {(units) =>
              units === "metric" ? (
                <div className="grid grid-cols-2 gap-4">
                  <form.Field name="heightCm">
                    {(field) => (
                      <NumberField field={field} label="Height in cm" min={120} max={220} />
                    )}
                  </form.Field>
                  <div />
                  <form.Field name="prePregnancyWeightKg">
                    {(field) => (
                      <NumberField field={field} label="Pre-pregnancy kg" min={30} max={300} />
                    )}
                  </form.Field>
                  <form.Field name="currentWeightKg">
                    {(field) => <NumberField field={field} label="Current kg" min={30} max={350} />}
                  </form.Field>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <form.Field name="heightFt">
                    {(field) => <NumberField field={field} label="Height, ft" min={4} max={7} />}
                  </form.Field>
                  <form.Field name="heightIn">
                    {(field) => <NumberField field={field} label="Height, in" min={0} max={11} />}
                  </form.Field>
                  <form.Field name="prePregnancyWeightLb">
                    {(field) => (
                      <NumberField field={field} label="Pre-pregnancy lb" min={66} max={660} />
                    )}
                  </form.Field>
                  <form.Field name="currentWeightLb">
                    {(field) => <NumberField field={field} label="Current lb" min={66} max={770} />}
                  </form.Field>
                </div>
              )
            }
          </form.Subscribe>

          <form.Field name="week">
            {(field) => (
              <NumberField
                field={field}
                label="Current week"
                description="Medical week, 0 to 42."
                min={1}
                max={42}
              />
            )}
          </form.Field>

          <form.Field name="expecting">
            {(field) => (
              <ChoiceGroup
                field={field}
                legend="Expecting"
                choices={[
                  { value: "one", label: "One baby" },
                  { value: "twins", label: "Twins" },
                ]}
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
                {isSubmitting ? "Calculating…" : "Compare weight gain"}
              </Button>
            )}
          </form.Subscribe>
        </FieldGroup>
        <ToolNote>
          The ranges come from the Institute of Medicine and the National Academy of Medicine. They
          are a guide, not a target.
        </ToolNote>
      </form>

      <ResultRegion>
        {result === null ? null : (
          <>
            <ResultSheet
              title="Your gain"
              rows={[
                { label: "BMI before pregnancy", value: decimal(result.bmi) },
                { label: "Band", value: result.band },
                {
                  label: "Gain",
                  value: `${decimal(result.gainKg)} kg · ${decimal(result.gainLb)} lb`,
                },
                ...(result.typicalByWeek === undefined
                  ? []
                  : [
                      {
                        label: "Typical by this week",
                        value: `${decimal(result.typicalByWeek.low)}–${decimal(result.typicalByWeek.high)} kg`,
                      },
                      {
                        label: "In pounds this week",
                        value: `${Math.round(result.typicalByWeek.low * KG_TO_LB)}–${Math.round(result.typicalByWeek.high * KG_TO_LB)} lb`,
                      },
                    ]),
                ...(result.typicalTotal === undefined
                  ? []
                  : [
                      {
                        label: "Typical total",
                        value: `${decimal(result.typicalTotal.low)}–${decimal(result.typicalTotal.high)} kg`,
                      },
                      {
                        label: "In pounds total",
                        value: `${Math.round(result.typicalTotal.low * KG_TO_LB)}–${Math.round(result.typicalTotal.high * KG_TO_LB)} lb`,
                      },
                    ]),
                { label: "Status", value: statusLabel(result.status) },
              ]}
            />
            {result.status === "unknown" ? (
              <p className="mt-4 text-sm text-warning">
                There is no guideline for twins with this pre-pregnancy BMI. Ask your clinician for
                a range that fits your care.
              </p>
            ) : null}
          </>
        )}
      </ResultRegion>
    </div>
  );
}
