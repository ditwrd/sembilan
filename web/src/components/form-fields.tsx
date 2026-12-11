import type { AnyFieldApi } from "@tanstack/react-form";

import { Field, FieldDescription, FieldError, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type TextFieldProps = {
  field: AnyFieldApi;
  label: string;
  description?: string;
  min?: string | number;
  max?: string | number;
  step?: number;
  autoComplete?: string;
  inputMode?: "numeric" | "decimal";
  placeholder?: string;
};

function fieldInvalid(field: AnyFieldApi): boolean {
  return field.state.meta.isTouched && field.state.meta.errors.length > 0;
}

function describedBy(field: AnyFieldApi, hasDescription: boolean): string {
  return hasDescription ? `${field.name}-description ${field.name}-error` : `${field.name}-error`;
}

export function TextField({
  field,
  label,
  description,
  min,
  max,
  autoComplete,
  inputMode,
  placeholder,
}: TextFieldProps) {
  const invalid = fieldInvalid(field);

  return (
    <Field data-invalid={invalid}>
      <label htmlFor={field.name} className="type-label text-muted-foreground">
        {label}
      </label>
      <Input
        id={field.name}
        name={field.name}
        type="text"
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        min={min}
        max={max}
        value={String(field.state.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy(field, description !== undefined)}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        className="h-11 rounded-sm border-line bg-surface px-3"
      />
      {description === undefined ? null : (
        <FieldDescription
          id={`${field.name}-description`}
          className="type-small text-muted-foreground"
        >
          {description}
        </FieldDescription>
      )}
      <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
    </Field>
  );
}

export function DateField(props: TextFieldProps) {
  const invalid = fieldInvalid(props.field);

  return (
    <Field data-invalid={invalid}>
      <label htmlFor={props.field.name} className="type-label text-muted-foreground">
        {props.label}
      </label>
      <Input
        id={props.field.name}
        name={props.field.name}
        type="date"
        autoComplete={props.autoComplete}
        min={props.min}
        max={props.max}
        value={String(props.field.state.value)}
        aria-invalid={invalid}
        aria-describedby={describedBy(props.field, props.description !== undefined)}
        onBlur={props.field.handleBlur}
        onChange={(event) => props.field.handleChange(event.target.value)}
        className="h-11 rounded-sm border-line bg-surface px-3"
      />
      {props.description === undefined ? null : (
        <FieldDescription
          id={`${props.field.name}-description`}
          className="type-small text-muted-foreground"
        >
          {props.description}
        </FieldDescription>
      )}
      <FieldError id={`${props.field.name}-error`} errors={props.field.state.meta.errors} />
    </Field>
  );
}

export function NumberField({
  field,
  label,
  description,
  min,
  max,
  step,
}: Omit<TextFieldProps, "inputMode" | "autoComplete" | "placeholder">) {
  const invalid = fieldInvalid(field);
  const value = field.state.value;

  return (
    <Field data-invalid={invalid}>
      <label htmlFor={field.name} className="type-label text-muted-foreground">
        {label}
      </label>
      <Input
        id={field.name}
        name={field.name}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={step}
        value={Number.isNaN(value) ? "" : String(value)}
        aria-invalid={invalid}
        aria-describedby={describedBy(field, description !== undefined)}
        onBlur={field.handleBlur}
        onChange={(event) =>
          field.handleChange(event.target.value === "" ? Number.NaN : Number(event.target.value))
        }
        className="h-11 rounded-sm border-line bg-surface px-3 tabular-nums"
      />
      {description === undefined ? null : (
        <FieldDescription
          id={`${field.name}-description`}
          className="type-small text-muted-foreground"
        >
          {description}
        </FieldDescription>
      )}
      <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
    </Field>
  );
}

export type Choice = {
  value: string;
  label: string;
};

type ChoiceGroupProps = {
  field: AnyFieldApi;
  legend: string;
  description?: string;
  choices: readonly Choice[];
};

export function ChoiceGroup({ field, legend, description, choices }: ChoiceGroupProps) {
  const invalid = fieldInvalid(field);
  const selected = String(field.state.value);

  return (
    <FieldSet
      className="min-w-0 gap-2"
      data-invalid={invalid}
      aria-invalid={invalid}
      aria-describedby={
        description === undefined
          ? `${field.name}-error`
          : `${field.name}-description ${field.name}-error`
      }
    >
      <legend className="type-label text-muted-foreground">{legend}</legend>
      {description === undefined ? null : (
        <FieldDescription
          id={`${field.name}-description`}
          className="mb-2 type-small text-muted-foreground"
        >
          {description}
        </FieldDescription>
      )}
      <RadioGroup
        value={selected}
        onValueChange={(value) => field.handleChange(value)}
        onBlur={field.handleBlur}
        className="mt-3 gap-0 divide-y divide-line border-t border-line"
      >
        {choices.map((choice) => (
          <div key={choice.value} className="flex min-h-11 items-center gap-3 py-3">
            <RadioGroupItem id={`${field.name}-${choice.value}`} value={choice.value} />
            <Label htmlFor={`${field.name}-${choice.value}`} className="text-base text-foreground">
              {choice.label}
            </Label>
          </div>
        ))}
      </RadioGroup>
      <FieldError id={`${field.name}-error`} errors={field.state.meta.errors} />
    </FieldSet>
  );
}

export function FormAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="border-t border-line pt-3 type-small text-error">
      {message}
    </div>
  );
}
