"use client";

import dynamic from "next/dynamic";

/**
 * Floating widgets that are never needed for the first paint. Loading them as
 * separate, client-only chunks keeps them out of the initial JavaScript that
 * every page has to download, parse and hydrate before it becomes interactive.
 */
const FloatingActions = dynamic(
  () => import("./FloatingActions").then((m) => m.FloatingActions),
  { ssr: false },
);
const InstallPrompt = dynamic(
  () => import("./InstallPrompt").then((m) => m.InstallPrompt),
  { ssr: false },
);

export function LazyChrome() {
  return (
    <>
      <FloatingActions />
      <InstallPrompt />
    </>
  );
}
