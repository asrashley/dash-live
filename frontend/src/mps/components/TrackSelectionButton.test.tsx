import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { signal } from "@preact/signals";
import { fireEvent } from "@testing-library/preact";

import { MpsPeriod } from "../../types/MpsPeriod";
import { DecoratedStream } from "../../types/DecoratedStream";
import { decorateAllStreams } from "../../hooks/useAllStreams";
import { renderWithProviders } from "../../test/renderWithProviders";
import { TrackSelectionButton } from "./TrackSelectionButton";
import { MpsTrack } from "../../types/MpsTrack";

import { streams } from "../../test/fixtures/streams.json";

describe("TrackSelectionButton component", () => {
  const dStream: DecoratedStream = decorateAllStreams(streams)[0];
  const tracks: MpsTrack[] = [{
    ...dStream.tracks[0],
    encrypted: false,
    lang: null,
    pk: 23,
    role: "main",
    enabled: true,
  }, {
    ...dStream.tracks[1],
    encrypted: false,
    lang: "en-gb",
    pk: 34,
    role: "main",
    enabled: true,
  }, {
    ...dStream.tracks[2],
    encrypted: false,
    lang: "en-gb",
    pk: 45,
    role: "alternate",
    enabled: false,
  }];
  const periodTemplate: MpsPeriod = {
    duration: "PT30S",
    ordering: 1,
    parent: 1,
    pid: "p1",
    pk: 5,
    start: "PT0S",
    stream: dStream.pk,
    tracks,
  };
  const period = signal<MpsPeriod>(periodTemplate);
  const stream = signal<DecoratedStream | undefined>(dStream);
  const selectTracks = vi.fn();

  beforeEach(() => {
    stream.value = undefined;
    period.value = structuredClone(periodTemplate);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("no selected stream", () => {
    const { getByText, getBySelector } = renderWithProviders(
      <TrackSelectionButton period={period} stream={stream} selectTracks={selectTracks} />
    );
    getByText("----");
    const elt = getBySelector('.btn') as HTMLAnchorElement;
    expect(elt.classList.contains('disabled')).toEqual(true);
  });

  test("no selected tracks", () => {
    period.value.tracks[0].enabled = false;
    period.value.tracks[1].enabled = false;
    const { getByText, getBySelector } = renderWithProviders(
      <TrackSelectionButton period={period} stream={stream} selectTracks={selectTracks} />
    );
    getByText("----");
    const elt = getBySelector('.btn') as HTMLAnchorElement;
    expect(elt.classList.contains('disabled')).toEqual(true);
    expect(elt.classList.contains('btn-warning')).toEqual(true);
  });

  test("one selected track in a stream", () => {
    period.value.tracks = [period.value.tracks[0]];
    const dStream2 = structuredClone(dStream);
    dStream2.tracks = [dStream.tracks[0]];
    stream.value = dStream2;
    const { getByText } = renderWithProviders(
      <TrackSelectionButton
        period={period}
        stream={stream}
        selectTracks={selectTracks}
      />
    );
    getByText("1 track");
  });

  test("1/3 selected tracks", () => {
    period.value.tracks[1].enabled = false;
    stream.value = dStream;
    const { getByText } = renderWithProviders(
      <TrackSelectionButton
        period={period}
        stream={stream}
        selectTracks={selectTracks}
      />
    );
    getByText("1/3 tracks");
  });

  test("2/3 selected tracks", () => {
    stream.value = dStream;
    const { getByText } = renderWithProviders(
      <TrackSelectionButton
        period={period}
        stream={stream}
        selectTracks={selectTracks}
      />
    );
    getByText("2/3 tracks");
  });

  test('change selection', () => {
    stream.value = dStream;
    const { getBySelector } = renderWithProviders(
        <TrackSelectionButton
          period={period}
          stream={stream}
          selectTracks={selectTracks}
        />
      );
      const elt = getBySelector('.btn') as HTMLAnchorElement;
      expect(elt.classList.contains('btn-success')).toEqual(true);
      fireEvent.click(elt);
      expect(selectTracks).toHaveBeenCalledTimes(1);
    });
});
