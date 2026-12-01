import { beforeEach, describe, expect, it } from 'vitest';
import { parseDelimited } from '../data/parse';
import {
  addAnnotation,
  addSlide,
  loadDataset,
  sanitizeView,
  setBubbleSize,
  setNoteContext,
  updateSlide,
  useStore,
} from './store';

const csv = 'name,species,mass\na,x,1.5\nb,y,2.5\nc,x,3.5\nd,y,4.5\ne,z,5.5\n';

describe('slide frames and note placement', () => {
  beforeEach(() => {
    loadDataset(parseDelimited(csv, 'f'));
    setNoteContext(null);
  });

  it('records the frame a slide was composed at', () => {
    const slide = addSlide(useStore.getState().view, null, 'light', { width: 900, height: 600 });
    expect(useStore.getState().slides[0].frame).toEqual({ width: 900, height: 600 });
    updateSlide(slide.id, useStore.getState().view, null, 'light', { width: 1000, height: 700 });
    expect(useStore.getState().slides[0].frame).toEqual({ width: 1000, height: 700 });
    updateSlide(slide.id, useStore.getState().view, null);
    expect(useStore.getState().slides[0].frame).toEqual({ width: 1000, height: 700 });
  });

  it('stores the side the placer picks for callouts, but not for text boxes', () => {
    setNoteContext({ place: (_anchor, dx, dy) => [-dx, -dy], frame: () => ({ width: 800, height: 600 }) });
    const id = addAnnotation({ kind: 'point', row: 0 }, 'a');
    const note = useStore.getState().view.annotations.find((a) => a.id === id)!;
    expect(note.dx).toBeLessThan(0);
    expect(note.dy).toBeGreaterThan(0);
    const text = addAnnotation({ kind: 'free', x: 0.5, y: 0.5 }, 't', '', 0, { style: 'text', dx: 0, dy: 0 });
    expect(useStore.getState().view.annotations.find((a) => a.id === text)).toMatchObject({ dx: 0, dy: 0 });
  });
});

describe('note frames', () => {
  it('stamps new notes with the stage frame', () => {
    loadDataset(parseDelimited(csv, 'g'));
    setNoteContext({ place: (_a, dx, dy) => [dx, dy], frame: () => ({ width: 900, height: 640 }) });
    const id = addAnnotation({ kind: 'free', x: 0.5, y: 0.5 }, 'n');
    expect(useStore.getState().view.annotations.find((a) => a.id === id)?.frame).toEqual({
      width: 900,
      height: 640,
    });
    setNoteContext(null);
  });

  it('backfills older notes from their slide frame when a deck loads', () => {
    const view = {
      ...useStore.getState().view,
      annotations: [
        {
          id: 'n1',
          anchor: { kind: 'free' as const, x: 0.2, y: 0.2 },
          dx: 10,
          dy: 10,
          title: 'old',
          text: '',
        },
      ],
    };
    loadDataset(parseDelimited(csv, 'h'), {
      slides: [{ id: 's1', view, thumbnail: null, frame: { width: 800, height: 500 } }],
    });
    const s = useStore.getState();
    expect(s.slides[0].view.annotations[0].frame).toEqual({ width: 800, height: 500 });
    expect(s.view.annotations[0].frame).toEqual({ width: 800, height: 500 });
  });
});

describe('bubble size', () => {
  beforeEach(() => {
    loadDataset(parseDelimited(csv, 'size'));
  });

  it('changes only the current view by default', () => {
    addSlide(useStore.getState().view, null, 'light');
    setBubbleSize(2);
    expect(useStore.getState().view.bubbleSize).toBe(2);
    expect(useStore.getState().slides[0].view.bubbleSize).toBeUndefined();
    setBubbleSize(1);
    expect(useStore.getState().view.bubbleSize).toBeUndefined();
  });

  it('can resize every slide and marks their previews for redrawing', () => {
    addSlide(useStore.getState().view, 'data:a', 'light');
    addSlide(useStore.getState().view, 'data:b', 'light');
    expect(useStore.getState().slides[0].thumbnailStyle).toBe('light');
    setBubbleSize(0.5, { allSlides: true });
    const s = useStore.getState();
    expect(s.view.bubbleSize).toBe(0.5);
    expect(s.slides.map((sl) => sl.view.bubbleSize)).toEqual([0.5, 0.5]);
    expect(s.slides.every((sl) => sl.thumbnailStyle === undefined && sl.thumbnailTheme === undefined)).toBe(
      true,
    );
    expect(s.slides.map((sl) => sl.thumbnail)).toEqual(['data:a', 'data:b']);
  });

  it('is clamped to ¼×–4× and cleaned up when loading views', () => {
    setBubbleSize(10);
    expect(useStore.getState().view.bubbleSize).toBe(4);
    const table = useStore.getState().table!;
    expect(sanitizeView({ ...useStore.getState().view, bubbleSize: 0.01 }, table).bubbleSize).toBe(0.25);
    expect(sanitizeView({ ...useStore.getState().view, bubbleSize: 1 }, table).bubbleSize).toBeUndefined();
  });
});
