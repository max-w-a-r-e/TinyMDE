export interface HistoryEntry {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

/**
 * Undo/Redo history stack for editor text and selection state.
 */
export class HistoryStack {
  private undoStack: HistoryEntry[] = [];
  private redoStack: HistoryEntry[] = [];
  private current: HistoryEntry;
  private maxSize: number;

  constructor(initialState: HistoryEntry = { value: '', selectionStart: 0, selectionEnd: 0 }, maxSize = 100) {
    this.current = { ...initialState };
    this.maxSize = Math.max(1, maxSize);
  }

  /**
   * Pushes a new state onto the stack if the text value changed.
   * Returns true if a new entry was recorded.
   */
  public push(state: HistoryEntry): boolean {
    if (state.value === this.current.value) {
      this.current.selectionStart = state.selectionStart;
      this.current.selectionEnd = state.selectionEnd;
      return false;
    }

    this.undoStack.push({ ...this.current });
    if (this.undoStack.length > this.maxSize) {
      this.undoStack.shift();
    }

    this.current = { ...state };
    this.redoStack = [];
    return true;
  }

  /**
   * Reverts to the previous state, if available.
   */
  public undo(): HistoryEntry | null {
    const previous = this.undoStack.pop();
    if (!previous) {
      return null;
    }

    this.redoStack.push({ ...this.current });
    this.current = { ...previous };
    return { ...this.current };
  }

  /**
   * Re-applies a previously undone state, if available.
   */
  public redo(): HistoryEntry | null {
    const next = this.redoStack.pop();
    if (!next) {
      return null;
    }

    this.undoStack.push({ ...this.current });
    this.current = { ...next };
    return { ...this.current };
  }

  public canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  public canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  public getCurrent(): HistoryEntry {
    return { ...this.current };
  }

  public reset(state: HistoryEntry): void {
    this.undoStack = [];
    this.redoStack = [];
    this.current = { ...state };
  }
}
