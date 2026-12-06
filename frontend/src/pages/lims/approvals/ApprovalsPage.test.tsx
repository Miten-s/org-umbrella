import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: "en" } })
}));

const fetchApprovals = vi.fn();
vi.mock("./approvals.api", async () => {
  const actual =
    await vi.importActual<typeof import("./approvals.api")>("./approvals.api");
  return {
    ...actual,
    fetchApprovals: (...a: unknown[]) => fetchApprovals(...a)
  };
});

const ApprovalsPage = (await import("./ApprovalsPage")).default;

const selfRow = {
  table: "analysis",
  entityName: "Test Template",
  recordId: "r1",
  businessId: "ANL-1",
  name: "Assay",
  step: "Approved",
  plan: { id: "p1", inspectionId: "INSP-1", name: "Plan one" },
  eSign: false,
  assignedOn: "2026-03-01T10:00:00.000Z"
};

const labRow = {
  ...selfRow,
  status: "In-Progress",
  cycle: 1,
  waitingOn: [{ type: "Role", name: "Lab Manager" }],
  signedCount: 1,
  totalSteps: 3,
  lastActionOn: "2026-03-02T10:00:00.000Z"
};

const show = (scope: string) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MemoryRouter>
        <ApprovalsPage scope={scope as never} titleKey="title" hintKey="hint" />
      </MemoryRouter>
    </QueryClientProvider>
  );

describe("ApprovalsPage — one page, five scopes", () => {
  beforeEach(() => fetchApprovals.mockReset());

  it("asks the service for the scope it was given", async () => {
    fetchApprovals.mockResolvedValue([]);
    show("group");
    await waitFor(() =>
      expect(fetchApprovals).toHaveBeenCalledWith("group", expect.anything())
    );
  });

  it("shows the queue columns for a self-scoped view", async () => {
    fetchApprovals.mockResolvedValue([selfRow]);
    show("personal");
    expect(await screen.findByText("approvalAssignedOn")).toBeInTheDocument();
    // Lab-wide columns belong to the other scopes.
    expect(screen.queryByText("approvalWaitingOn")).not.toBeInTheDocument();
  });

  it("shows status, who it waits on, and progress for a lab-wide view", async () => {
    fetchApprovals.mockResolvedValue([labRow]);
    show("all");
    expect(await screen.findByText("approvalWaitingOn")).toBeInTheDocument();
    // Named, never an id.
    expect(screen.getByText("Lab Manager")).toBeInTheDocument();
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(screen.getByText("In-Progress")).toBeInTheDocument();
  });

  it("links a row through to the record", async () => {
    fetchApprovals.mockResolvedValue([selfRow]);
    show("my");
    expect(
      await screen.findByRole("link", { name: "approvalOpen" })
    ).toHaveAttribute("href", "/lims/analyses/r1");
  });
});
