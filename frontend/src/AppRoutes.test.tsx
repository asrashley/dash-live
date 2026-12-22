import { render, waitFor } from "@testing-library/preact";
import { Router } from "wouter-preact";
import { memoryLocation } from "wouter-preact/memory-location";
import { describe, expect, test, vi } from "vitest";

import { uiRouteMap } from "@dashlive/routemap";

import { AppRoutes } from "./AppRoutes";

vi.mock("./mps/components/AddStreamPage", () => ({ default: () => null }));
vi.mock("./mps/components/EditStreamPage", () => ({ default: () => null }));
vi.mock("./home/components/HomePage", () => ({ default: () => null }));
vi.mock("./mps/components/ListStreamsPage", () => ({ default: () => null }));
vi.mock("./user/components/LoginPage", () => ({ default: () => null }));
vi.mock("./cgi/components/CgiOptionsPage", () => ({ default: () => null }));
vi.mock("./user/components/ListUsersPage", () => ({ default: () => null }));
vi.mock("./user/components/EditUserPage", () => ({ default: () => null }));
vi.mock("./user/components/ChangePasswordPage", () => ({ default: () => null }));
vi.mock("./validator/components/ValidatorPage", () => ({ default: () => null }));
vi.mock("./player/components/VideoPlayerPage", () => ({ default: () => null }));

describe("AppRoutes", () => {
  test("redirects the edit multi-period streams route to the list", async () => {
    const location = memoryLocation({
      path: uiRouteMap.editMpsRedirect.url(),
      record: true,
    });

    render(
      <Router hook={location.hook}>
        <AppRoutes />
      </Router>
    );

    await waitFor(() => {
      expect(location.history).toEqual([
        uiRouteMap.editMpsRedirect.url(),
        uiRouteMap.listMps.url(),
      ]);
    });
  });
});
