import { Fragment } from "preact";
import { type ReadonlySignal, useComputed, useSignal } from "@preact/signals";
import { useContext, useCallback } from "preact/hooks";

import { AppStateContext } from "../../appState";
import { TextInput } from "../../form/components/TextInput";
import { TimeDeltaInput } from "../../form/components/TimeDeltaInput";
import { AllStreamsContext } from "../../hooks/useAllStreams";
import { MultiPeriodModelContext, MpsPeriodValidationErrors, UseMultiPeriodStreamHook } from "../../hooks/useMultiPeriodStream";
import { PeriodOrder } from "./PeriodOrder";
import { StreamSelection } from "./StreamSelection";
import { TrackSelectionButton } from "./TrackSelectionButton";
import { DecoratedStream } from "../../types/DecoratedStream";
import { MpsTrack } from "../../types/MpsTrack";
import { MpsPeriod } from "../../types/MpsPeriod";

function setPeriodStream(periodPk: string | number, stream: DecoratedStream, currentTracks: MpsTrack[], modifyPeriod: UseMultiPeriodStreamHook["modifyPeriod"]) {
  let tracks: MpsTrack[] = [...currentTracks];
  const tids = new Set(tracks.map((tk) => tk.track_id));
  const activeContent = new Set(
    tracks.filter((tk) => tk.enabled).map((tk) => tk.content_type)
  );
  const streamTracks = new Set<number>();
  stream.tracks.forEach((tk) => {
    streamTracks.add(tk.track_id);
    if (!tids.has(tk.track_id)) {
      const newTk: MpsTrack = {
        lang: null,
        ...tk,
        role: activeContent.has(tk.content_type) ? "alternate": "main",
        enabled: !activeContent.has(tk.content_type),
        encrypted: false,
      };
      if (newTk.enabled) {
        activeContent.add(newTk.content_type);
      }
      tracks.push(newTk);
    }
  });
  tracks = tracks.filter(tk => streamTracks.has(tk.track_id));
  tracks.sort((a, b) => a.track_id - b.track_id);

  modifyPeriod({
    periodPk,
    period: {
      stream: stream.pk,
      duration: stream.duration,
    },
    tracks,
  });
}

export interface PeriodRowProps {
  period: ReadonlySignal<MpsPeriod>;
}

export function PeriodRow({ period }: PeriodRowProps) {
  const { streamsMap } = useContext(AllStreamsContext);
  const { dialog } = useContext(AppStateContext);
  const { errors, modifyPeriod, addPeriod, removePeriod } = useContext(
    MultiPeriodModelContext
  );
  const prdErrors = useComputed<MpsPeriodValidationErrors>(() => {
    if (!errors.value) {
      return {};
    }
    return errors.value?.periods?.[period.value.pid] ?? {};
  });
  const pidError = useComputed(() => prdErrors.value.pid);
  const currentStream = useComputed<DecoratedStream | undefined>(() => streamsMap.value.get(`${period.value.stream}`));
  const start = useSignal<string>(period.value.start);
  const duration = useSignal<string>(period.value.duration);
  const startError = useComputed<string | undefined>(() => prdErrors.value.start);
  const durationError = useComputed<string | undefined>(() => prdErrors.value.duration);
  const streamSelectionError = useComputed<string | undefined>(() => prdErrors.value.stream);
  const periodId = useComputed(() => period.value.pid);

  const selectTracks = useCallback(() => {
    const stream = currentStream.value;
    if (!stream) {
      return;
    }
    dialog.value = {
      backdrop: true,
      trackPicker: {
        pk: period.value.pk,
        pid: period.value.pid,
        guest: false,
        stream,
      },
    };
  }, [dialog, period, currentStream]);

  const setPid = useCallback((ev: Event) => {
      modifyPeriod({
        periodPk: period.value.pk,
        period: {
          pid: (ev.target as HTMLInputElement).value,
        },
      });
    },
    [modifyPeriod, period]
  );

  const setField = useCallback(
    (name: string, value: string) => {
      const fieldName = name.split("_")[0];
      modifyPeriod({
        periodPk: period.value.pk,
        period: {
          [fieldName]: value,
        },
      });
    },
    [modifyPeriod, period]
  );

  function setStream({ value }: {name: string, value: number}) {
      const stream = streamsMap.value.get(`${value}`);
      const curPeriod = period.value;
      if (stream){
        setPeriodStream(curPeriod.pk, stream, curPeriod.tracks, modifyPeriod);
      }
  }

  function deletePeriodBtn() {
    removePeriod(period.value.pk);
  }

  return <Fragment>
    <div className="col period-ordering">
      <PeriodOrder addPeriod={addPeriod} deletePeriod={deletePeriodBtn} />
    </div>
    <div className="col period-id">
      <TextInput
        value={periodId}
        name="pid"
        onInput={setPid}
        error={pidError}
        required />
    </div>
    <div className="col period-stream">
      <StreamSelection
        name="stream"
        value={currentStream}
        onChange={setStream}
        error={streamSelectionError}
        required />
    </div>
    <div className="col period-start">
      <TimeDeltaInput
        value={start}
        name="start"
        onChange={setField}
        error={startError}
        required />
    </div>
    <div className="col period-duration">
      <TimeDeltaInput
        value={duration}
        name="duration"
        onChange={setField}
        min="00:00:01"
        error={durationError}
        required />
    </div>
    <TrackSelectionButton period={period} stream={currentStream} selectTracks={selectTracks} />
  </Fragment>;
}
