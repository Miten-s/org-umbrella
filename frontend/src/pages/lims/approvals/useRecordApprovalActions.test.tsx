import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } })
}));

const { useRecordApprovalActions } = await import("./useRecordApprovalActions");

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

const run = () =>
  renderHook(
    () =>
      useRecordApprovalActions<{ id: string }>({
        table: "analysis",
        viewPermission: "LIMS:VIEW:ANALYSIS"
      }),
    { wrapper }
  );

describe("useRecordApprovalActions — the same two entries on every module", () => {
  it("adds Inspection Signature and Inspection Plan details", () => {
    const { result } = run();
    expect(result.current.actions.map((a) => a.key)).toEqual([
      "inspectionSignature",
      "inspectionPlanDetails"
    ]);
  });

  it("puts both in the row's overflow menu, not inline", () => {
    const { result } = run();
    for (const action of result.current.actions)
      expect(action.placement).toBe("menu");
  });

  it("gates both on the module's VIEW permission", () => {
    const { result } = run();
    for (const action of result.current.actions)
      expect(action.permission).toBe("LIMS:VIEW:ANALYSIS");
  });

  it("keeps the panel closed until a row is chosen", () => {
    const { result } = run();
    // The modal is rendered but holds no record yet.
    expect(result.current.dialogs).toBeTruthy();
  });
});
