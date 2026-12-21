import { Component, type ComponentChildren } from "preact";
import { batch, signal, useComputed, type ReadonlySignal, type Signal } from "@preact/signals";
import log from 'loglevel';
import { For } from "@preact/signals/utils";

import * as styles from './DragAndDropList.module.css';

const END_TARGET = Symbol('end');
export interface SortableListProps<T> {
  items: ReadonlySignal<T[]>;
  getKey: (item: T) => string;
  children: (item: T, index: number) => ComponentChildren;
  classNames?: (item: T, index: number) => string;
  setOrdering: (itemKeys: string[]) => void;
}

export interface SortableListState {
  modified: string;
}
export class DragAndDropList<T> extends Component<SortableListProps<T>, SortableListState> {
  private draggingItem: Signal<string | undefined>;
  private draggingTarget: Signal<string | typeof END_TARGET | undefined>;
  private nearestItem: Signal<Element | undefined>;
  private lastY: Signal<number>;
  private itemOrdering: Signal<string[]>;

  constructor() {
    super();
    this.draggingTarget = signal(undefined);
    this.nearestItem = signal(undefined);
    this.lastY = signal(-1);
    this.draggingItem = signal(undefined);
    this.itemOrdering = signal([]);
    this.state = {
      modified: new Date().toISOString(),
    };
  }

  render() {
    const { items, getKey } = this.props;
  
    return <ul className={styles.dragContainer} data-last-modified={this.state.modified} onDragEnter={this.onDragEnter} onDragOver={this.onDragOver} onDrop={this.onDrop}>
      <For each={items} getKey={getKey}>
        {(item, index) => <RenderItem {...this.itemProps(item, index)} />}
      </For>
    </ul>;
  }

  private onDragStart = (e: DragEvent) => {
    const { items, getKey } = this.props;
    const target = e.target as HTMLElement;
    const el = target.closest('[data-item-id]');
    if (!el) {
       return;
    }
    const itemId = el.getAttribute('data-item-id');
    if (!itemId) {
      return;
    }
    const ordering = items.value.map(it => getKey(it));
    log.debug('start dragging', itemId, ordering);
    batch(() => {
      this.itemOrdering.value = ordering;
      this.draggingItem.value = itemId;
    });
  };

  private onDrag = (e: DragEvent) => {
    e.preventDefault();
    if (!this.draggingItem.value) {
      return;
    }
    const nearestItem = this.nearestItem.value;
    const lastY = this.lastY.value;
    if (nearestItem) {
      const {top, height} = nearestItem.getBoundingClientRect();
      const isAfter = lastY > (top + height / 2);
      const after = isAfter ? nearestItem.nextElementSibling : nearestItem;
      const draggingTarget = after?.getAttribute('data-item-id') ?? END_TARGET;
      log.debug('drag event', draggingTarget);
      this.draggingTarget.value = draggingTarget;
    } else {
      log.debug('drag event - discarding target');
      this.draggingTarget.value = undefined;
    }
  };

  private onDragEnd = (_ev: DragEvent) => {
    const { setOrdering } = this.props;
    const draggingTarget = this.draggingTarget.value;
    const ordering = this.itemOrdering.value;
    if (draggingTarget !== undefined && ordering) {
      log.debug(`drag end - draggingTarget=${String(draggingTarget)}, ordering=${JSON.stringify(ordering)}`);
      setOrdering(ordering);
    }
    batch(() => {
      this.nearestItem.value = undefined;
      this.draggingItem.value = undefined;
      this.draggingTarget.value = undefined;
      this.itemOrdering.value = [];
    });
    if (draggingTarget !== undefined && ordering) {
      this.setState({ modified: new Date().toISOString() });
    }
  };

  private onDragEnter = (ev: DragEvent) => {
    ev.preventDefault();
    if (!ev.target) {
      log.debug('drag enter with no event target');
      return;
    }
    const nearestItem = (ev.target as HTMLElement).closest(`[data-item-id]`);
    log.debug(`drag enter data-item-id=${nearestItem?.getAttribute('data-item-id')}`);
    this.nearestItem.value = nearestItem ?? undefined;
  };

  private onDragOver = (e: DragEvent) => {
    e.preventDefault();
    this.lastY.value = e.y;
  };

  private onDrop = (e: DragEvent) => {
    e.preventDefault();
    const currentOrdering = this.itemOrdering.value;
    const draggingItem = this.draggingItem.value;

    if (!draggingItem) {
      log.debug('drop - no item being dragged');
      return;
    }

    const draggingTarget = this.draggingTarget.value;
    log.debug(`draggingTarget=${String(draggingTarget)}`);

    const newItems: string[] = currentOrdering.filter(t => t !== draggingItem);
    if (draggingTarget === END_TARGET) {
      newItems.push(draggingItem);
    } else {
      let ref = currentOrdering.findIndex((key) => key === draggingTarget);
      if (currentOrdering.indexOf(draggingItem) < ref) {
        ref--;
      }
      newItems.splice(ref, 0, draggingItem);
    }
    this.itemOrdering.value = newItems;
  };

  private itemProps(item: T, index: number): RenderItemProps<T> {
    const { getKey, items, children, classNames } = this.props;

    const key = getKey(item);
    const lastItem = index === items.value.length - 1;

    return {
      item,
      index,
      children,
      key,
      draggable: true,
      draggingTarget: this.draggingTarget,
      draggingItem: this.draggingItem,
      itemOrdering: this.itemOrdering,
      lastItem,
      className: classNames?.(item, index),
      'data-item-id': key,
      onDragStart: this.onDragStart,
      onDrag: this.onDrag,
      onDragEnd: this.onDragEnd,
    };
  }
}

interface RenderItemProps<T> {
  item: T;
  index: number;
  key: string;
  draggable: boolean;
  draggingItem: ReadonlySignal<string | undefined>;
  draggingTarget: ReadonlySignal<string | typeof END_TARGET | undefined>;
  itemOrdering: ReadonlySignal<string[]>;
  lastItem: boolean;
  className?: string;
  'data-item-id': string;
  children: (item: T, index: number) => ComponentChildren;
  onDragStart: (e: DragEvent) => void;
  onDrag: (e: DragEvent) => void;
  onDragEnd: (e: DragEvent) => void;
}

function RenderItem<T>({children, item, index, className="", draggingItem, draggingTarget, itemOrdering, lastItem, ...props}: RenderItemProps<T>) {
  const itemId = props['data-item-id'];
  const clsName = useComputed<string>(() => {
    const target = draggingTarget.value;
    const names: string[] = [className];
    if (target === itemId) {
      names.push(styles.draggingTargetStart);
    }
    else if(target === END_TARGET && lastItem) {
      names.push(styles.draggingTargetEnd);
    }
    if (draggingItem.value === itemId) {
      names.push(styles.dragging);
    }
    return names.join(' ');
  });
  const gridRow = useComputed(() => {
    const ordering = itemOrdering.value;
    const index = ordering.indexOf(itemId);
    if (index === -1) {
      return {};
    }
    return {gridRow: index + 1};
  });
  
  return (<li {...props} className={clsName} style={gridRow} >
    {children(item, index)}
  </li>);
}
