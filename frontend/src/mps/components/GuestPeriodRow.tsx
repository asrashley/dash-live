import { Fragment } from "preact";
import { useComputed, type ReadonlySignal } from "@preact/signals";
import { useCallback, useContext } from "preact/hooks";

import { AppStateContext } from "../../appState";
import { TimeDeltaInput } from "../../form/components/TimeDeltaInput";
import { AllStreamsContext } from "../../hooks/useAllStreams";
import { TrackSelectionButton } from "./TrackSelectionButton";
import { MpsPeriod } from "../../types/MpsPeriod";

export interface GuestPeriodRowProps {
  period: ReadonlySignal<MpsPeriod>;
}

export function GuestPeriodRow({ period }: GuestPeriodRowProps) {
  const start = useComputed<string>(() => period.value.start);
  const duration = useComputed<string>(() => period.value.duration);
  const { streamsMap } = useContext(AllStreamsContext);
  const { dialog } = useContext(AppStateContext);
  const stream = useComputed(() => streamsMap.value.get(`${period.value.stream}`));
  const title = useComputed<string>(() => stream.value?.title ?? "Unknown Stream");
  const ordering = useComputed<number>(() => period.value.ordering);
  const periodId = useComputed<string>(() => period.value.pid);
  const selectTracks = useCallback(() => {
    const selectedStream = stream.value;
    if (!selectedStream) {
      return;
    }
    dialog.value = {
      backdrop: true,
      trackPicker: {
        pk: period.value.pk,
        pid: period.value.pid,
        guest: true,
        stream: selectedStream,
      },
    };
  }, [dialog, period, stream]);

  return <Fragment>
    <div className="col period-ordering">{ordering}</div>
    <div className="col period-id">{periodId}</div>
    <div className="col period-stream">{title}</div>
    <div className="col period-start">
      <TimeDeltaInput
        value={start}
        name="start"
        disabled />
    </div>
    <div className="col period-duration">
      <TimeDeltaInput
        value={duration}
        name="duration"
        disabled />
    </div>
    <TrackSelectionButton period={period} stream={stream} selectTracks={selectTracks} />
  </Fragment>;
}
