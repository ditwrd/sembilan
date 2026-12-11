import { StrictMode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import { setUnauthorizedHandler } from "@/lib/api";
import { ThemeProvider } from "@/lib/theme";
import { queryClient, router } from "./router";
import "./styles.css";

registerSW({ immediate: true });

setUnauthorizedHandler(() => {
  queryClient.clear();
  void router.navigate({ to: "/login" });
});

const rootElement = document.getElementById("root");

if (rootElement === null) {
  throw new Error("Missing #root element in index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
