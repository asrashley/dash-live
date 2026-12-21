import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { cleanup, createEvent, fireEvent } from "@testing-library/preact";
import { signal } from "@preact/signals";

import { renderWithProviders } from "../test/renderWithProviders";
import { DragAndDropList } from "./DragAndDropList";

type ItemType = {
  pk: number;
  title: string;
};

function RenderItem({ item, index }: {item: ItemType; index: number}) {
  return (
    <span>
      {index}: {item.title}
    </span>
  );
}

function createDragOver(elt: HTMLElement, y: number): DragEvent {
    const dragOver = createEvent.dragOver(elt, {
    y,
    target: { y },
    });
    (dragOver as unknown as { y: number }).y = y;
    return dragOver as DragEvent;
}

function getKey(item: ItemType) {
  return item.pk.toString();
}

describe("DragAndDropList component", () => {
  const testDate = new Date(2026, 11, 22);
  const items = signal<ItemType[]>([]);
  const setOrdering = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(testDate);
    items.value = [
      {
        pk: 1,
        title: "Item One",
      },
      {
        pk: 2,
        title: "Item Two",
      },
      {
        pk: 3,
        title: "Item Three",
      },
      {
        pk: 4,
        title: "Item Four",
      },
    ];
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    cleanup();
  });

  test("matches snapshot", () => {
    const { asFragment } = renderWithProviders(
      <DragAndDropList
        items={items}
        getKey={getKey}
        setOrdering={setOrdering}
      >
        {(item, index) => <RenderItem item={item} index={index} />}
      </DragAndDropList>
    );
    expect(asFragment()).toMatchSnapshot();
  });

  test("can drag and drop an item", () => {
    const { getAllBySelector } = renderWithProviders(
      <DragAndDropList
        items={items}
        getKey={getKey}
        setOrdering={setOrdering}
      >
        {(item, index) => <RenderItem item={item} index={index} />}
      </DragAndDropList>
    );
    const listItems = getAllBySelector("li");
    const boxes = listItems.map((elt) => elt.getBoundingClientRect());

    fireEvent.dragStart(listItems[0]);
    fireEvent.dragEnter(listItems[1]);
    fireEvent.drag(listItems[0]);
    let dragOver = createDragOver(listItems[1], boxes[1].top + 2);
    expect(dragOver.y).toBeDefined();
    fireEvent(listItems[1], dragOver);
    fireEvent.drag(listItems[0]);
    fireEvent.dragEnter(listItems[2]);
    fireEvent.drag(listItems[0]);
    dragOver = createDragOver(listItems[2], boxes[2].top + 2);
    fireEvent(listItems[2], dragOver);
    fireEvent.drag(listItems[0]);
    expect(setOrdering).not.toHaveBeenCalled();
    fireEvent.drop(listItems[2]);
    fireEvent.dragEnd(listItems[0]);
    expect(setOrdering).toHaveBeenCalledTimes(1);
    expect(setOrdering).toHaveBeenCalledWith(["2", "3", "1", "4"]);
  });
});
