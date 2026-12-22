import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup } from "@testing-library/preact";
import { mock, mockReset } from "vitest-mock-extended";

import { renderWithProviders } from "../../test/renderWithProviders";
import AddStreamPage from "./AddStreamPage";
import { ApiRequests, EndpointContext } from "../../endpoints";
import { AllStreamsJson } from "../../types/AllStreams";
import { mediaUser } from "../../test/MockServer";

import allStreamsFixture from "../../test/fixtures/streams.json";

describe("AddStreamPage component", () => {
  const testDate = new Date(2026,1,2);
  const apiRequests = mock<ApiRequests>();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(testDate);
    const { streams, keys } = allStreamsFixture as AllStreamsJson;
    apiRequests.getAllStreams.mockImplementation(async () => ({
      keys,
      streams,
    }));
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    mockReset(apiRequests);
  });

  test("allows a new stream to be added", async () => {
    const { asFragment, findByText, getByText } = renderWithProviders(
      <EndpointContext.Provider value={apiRequests}>
        <AddStreamPage />
      </EndpointContext.Provider>,
      { userInfo: mediaUser }
    );
    await findByText("Add new Multi-Period stream");
    await findByText("At least one Period is required");
    const btn = getByText("Save new stream") as HTMLButtonElement;
    expect(btn.disabled).toEqual(true);
    expect(asFragment()).toMatchSnapshot();
  });
});
