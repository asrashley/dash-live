import { useCallback, useContext } from "preact/hooks";
import { type ReadonlySignal, useComputed } from "@preact/signals";
import { For, Show } from "@preact/signals/utils";

import { Alert } from "../../components/Alert";
import {
  DragAndDropList,
} from "../../components/DragAndDropList";
import { GuestPeriodRow } from "./GuestPeriodRow";
import { PeriodRow } from "./PeriodRow";

import { MultiPeriodModelContext } from "../../hooks/useMultiPeriodStream";
import { MpsPeriod } from "../../types/MpsPeriod";
import { WhoAmIContext } from "../../user/hooks/useWhoAmI";
import { rowColours } from "./rowColours";

interface ButtonToolbarProps {
  onAddPeriod: (ev: Event) => void;
}

function ButtonToolbar({ onAddPeriod }: ButtonToolbarProps) {
  const { user } = useContext(WhoAmIContext);
  if (!user.value.permissions.media) {
    return null;
  }
  return (
    <div className="btn-toolbar">
      <button className="btn btn-primary btn-sm m-2" onClick={onAddPeriod}>
        Add a Period
      </button>
    </div>
  );
}

export function PeriodsTable() {
  const { errors, model, addPeriod, setPeriodOrdering } = useContext(
    MultiPeriodModelContext
  );
  const { user } = useContext(WhoAmIContext);
  const periods = useComputed<MpsPeriod[]>(() => model.value?.periods ?? []);
  const errorList = useComputed<string[]>(() => {
    const errs: string[] = Object.entries(errors.value.periods ?? []).map(
      ([pid, err]) => {
        return `${pid}: ${Object.values(err).join(". ")}`;
      }
    );
    if (errors.value.allPeriods) {
      errs.push(errors.value.allPeriods);
    }
    return errs;
  });
  const mediaPermission = useComputed<boolean>(() => !!user.value.permissions.media);

  const addPeriodBtn = useCallback(
    (ev: Event) => {
      ev.preventDefault();
      addPeriod();
    },
    [addPeriod]
  );

  return (
    <div>
      <div className="period-table border">
        <div className="row bg-secondary text-white table-head">
          <div className="col period-ordering">#</div>
          <div className="col period-id">ID</div>
          <div className="col period-stream">Stream</div>
          <div className="col period-start">Start Time</div>
          <div className="col period-duration">Duration</div>
          <div className="col period-tracks">Tracks</div>
        </div>
          <DragAndDropList
            items={periods}
            setOrdering={setPeriodOrdering}
            classNames={classNames}
            getKey={getKey}
          >
            {(item) => <RenderRow pk={item.pk} periods={periods} mediaPermission={mediaPermission} />}
          </DragAndDropList>
        <ButtonToolbar onAddPeriod={addPeriodBtn} />
      </div>
      <For each={errorList}>
        {(err: string, index: number) => <Alert id={index} key={err} text={err} level="warning" />}
      </For>
    </div>
  );
}

function getKey(item: MpsPeriod): string {
  return item.pk?.toString() ?? '';
}

interface RenderRowProps {
  pk: number | string;
  periods: ReadonlySignal<MpsPeriod[]>;
  mediaPermission: ReadonlySignal<boolean>;
}
function RenderRow({ pk, periods, mediaPermission }: RenderRowProps) {
  const item = useComputed(() => periods.value.find(prd => prd.pk === pk)); 
  return (
    <Show when={item}>
      <Show when={mediaPermission} fallback={<GuestPeriodRow period={item as ReadonlySignal<MpsPeriod>} />}>
        <PeriodRow period={item as ReadonlySignal<MpsPeriod>} />
      </Show> 
    </Show>
  )
}

function classNames(_item: MpsPeriod, index: number) {
  return `row mt-1 p-1 ${rowColours[index % rowColours.length]}`;
}
