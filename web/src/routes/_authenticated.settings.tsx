import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { DueDateForm } from "@/components/due-date-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { ApiError, downloadCalendar, logout } from "@/lib/api";
import { formatDate } from "@/lib/dates";
import { queryKeys, useAppState, useResetSettings } from "@/lib/queries";
import { useTheme, type Theme } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/settings")({
  component: SettingsPage,
});

const THEME_CHOICES: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

function SettingsPage() {
  const state = useAppState();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reset = useResetSettings();
  const { theme, setTheme } = useTheme();
  const [downloading, setDownloading] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (state.data === undefined) {
    return (
      <p className="mx-auto w-full max-w-[720px] px-5 py-16 text-sm text-muted-foreground sm:px-10">
        Loading settings…
      </p>
    );
  }

  const settings = state.data.settings;

  async function download() {
    setDownloading(true);

    try {
      await downloadCalendar();
      toast.add({
        title: "Calendar downloaded",
        description: "Import sembilan.ics into your calendar app.",
      });
    } catch (error) {
      toast.add({
        title: "Calendar did not download",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
    } finally {
      setDownloading(false);
    }
  }

  async function signOut() {
    setSigningOut(true);

    try {
      await logout();
      queryClient.clear();
      await navigate({ to: "/login" });
    } catch (error) {
      toast.add({
        title: "Sign out failed",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
      setSigningOut(false);
    }
  }

  async function confirmReset() {
    try {
      await reset.mutateAsync();
      await queryClient.refetchQueries({ queryKey: queryKeys.state });
      toast.add({ title: "Pregnancy reset", description: "Set a new due date to start again." });
      await navigate({ to: "/setup" });
    } catch (error) {
      toast.add({
        title: "Reset failed",
        description:
          error instanceof ApiError ? error.message : "Check your connection and try again.",
      });
    }
  }

  return (
    <div className="mx-auto w-full max-w-[720px] px-5 sm:px-10">
      <article className="flex flex-col gap-10">
        <header>
          <p className="type-label text-muted-foreground">Controls</p>
          <h1 className="type-title mt-2 text-foreground">Settings</h1>
        </header>

        <section aria-labelledby="due-date-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              01
            </span>
            <h2 id="due-date-heading" className="type-label text-muted-foreground">
              Due date
            </h2>
          </div>
          {settings === null ? (
            <p className="type-small mt-3 text-muted-foreground">
              No due date is set.{" "}
              <Link to="/setup" className="text-foreground underline underline-offset-4">
                Set one now
              </Link>
              .
            </p>
          ) : (
            <>
              <p className="type-small mt-3 text-muted-foreground">
                Current due date: {formatDate(settings.dueDate)}.
              </p>
              <div className="mt-6">
                <DueDateForm initialDueDate={settings.dueDate} submitLabel="Update due date" />
              </div>
            </>
          )}
        </section>

        <section aria-labelledby="calendar-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              02
            </span>
            <h2 id="calendar-heading" className="type-label text-muted-foreground">
              Calendar
            </h2>
          </div>
          <p className="type-small mt-3 text-muted-foreground">
            Forty weekly events plus the due date, as an .ics file.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={downloading || settings === null}
            onClick={() => void download()}
            className="type-label mt-4 h-11 rounded-sm border-line bg-surface px-4 text-muted-foreground hover:border-foreground hover:text-foreground"
          >
            {downloading ? "Preparing…" : "Download .ics"}
          </Button>
        </section>

        <section aria-labelledby="clock-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              03
            </span>
            <h2 id="clock-heading" className="type-label text-muted-foreground">
              Clock
            </h2>
          </div>
          <p className="type-small mt-3 text-muted-foreground tabular-nums">
            Civil today: {state.data.today}. Timezone: {state.data.timezone}.
          </p>
        </section>

        <section aria-labelledby="theme-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              04
            </span>
            <h2 id="theme-heading" className="type-label text-muted-foreground">
              Theme
            </h2>
          </div>
          <RadioGroup
            value={theme}
            onValueChange={(value) => {
              if (value === "light" || value === "dark" || value === "system") {
                setTheme(value);
              }
            }}
            className="mt-3 gap-0 divide-y divide-line"
          >
            {THEME_CHOICES.map((choice) => (
              <div key={choice.value} className="flex min-h-11 items-center gap-3">
                <RadioGroupItem id={`theme-${choice.value}`} value={choice.value} />
                <Label htmlFor={`theme-${choice.value}`} className="type-small text-foreground">
                  {choice.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </section>

        <section aria-labelledby="session-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              05
            </span>
            <h2 id="session-heading" className="type-label text-muted-foreground">
              Session
            </h2>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={signingOut}
            onClick={() => void signOut()}
            className="type-label mt-4 h-11 rounded-sm border-line bg-surface px-4 text-muted-foreground hover:border-foreground hover:text-foreground"
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </Button>
        </section>

        <section aria-labelledby="reset-heading" className="border-t border-line pt-6">
          <div className="flex items-baseline gap-3">
            <span aria-hidden="true" className="type-small text-muted-foreground tabular-nums">
              06
            </span>
            <h2 id="reset-heading" className="type-label text-muted-foreground">
              Start over
            </h2>
          </div>
          <p className="type-small mt-3 text-muted-foreground">
            Resetting removes the due date from this app. It cannot be undone.
          </p>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  type="button"
                  variant="link"
                  className="mt-4 h-auto w-fit justify-start rounded-none p-0 text-sm font-normal text-error underline underline-offset-4 hover:text-error"
                />
              }
            >
              Reset pregnancy
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset the pregnancy?</AlertDialogTitle>
                <AlertDialogDescription>
                  The due date and the timeline derived from it will be removed.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep it</AlertDialogCancel>
                <AlertDialogAction
                  disabled={reset.isPending}
                  onClick={() => void confirmReset()}
                  className="rounded-none bg-error text-white hover:bg-error/90"
                >
                  {reset.isPending ? "Resetting…" : "Reset"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </section>
      </article>
    </div>
  );
}
