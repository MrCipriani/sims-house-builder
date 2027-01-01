import { useCallback, useEffect, useRef, useState } from 'react';
import { SceneRoot } from './scene/SceneRoot';
import { TopToolbar } from './components/TopToolbar';
import { BuildBuyDock } from './components/BuildBuyDock';
import { SelectionInspector } from './components/SelectionInspector';
import { loadAutosavedLot, useLotStore } from './store/useLotStore';
import { LOT_PRESETS } from './data/presets';
import { BuildToolMode, FloorLevel } from './types/lot';

const TOOL_HINTS: Record<BuildToolMode, string> = {
  select: 'Click any item, wall, roof, or pool to inspect · Drag items to move · K to demolish',
  wall: 'Click & drag on the grid to draw a wall · Esc to cancel',
  room: 'Click & drag a rectangle to build an enclosed room with flooring',
  fence: 'Click & drag to draw fences or balcony glass railings',
  door: 'Hover over any wall and click to carve a doorway',
  window: 'Hover over any wall and click to carve a window opening',
  floor: 'Click or drag to tile floors · Hold Shift to fill an enclosed room',
  wall_paint: 'Click any wall face to paint or apply material finish',
  room_paint: 'Click inside an enclosed room to paint all interior walls at once',
  roof: 'Click & drag a rectangle to place a roof · Switch style & pitch in the dock',
  stair: 'Click to place staircase · R to rotate · Automatically cuts upper floor opening',
  pool: 'Click & drag to excavate pool · Overlap rects to create seamless L-shaped pools',
  terrain_sculpt: 'Click & drag lawn to sculpt terrain · Rooms & pools stay protected',
  terrain_paint: 'Click & drag lawn to blend grass, cobblestone, gravel, or mulch',
  buy: 'Click to place · R / , / . to rotate · Hold Alt for free move · Esc to finish',
  eyedropper: 'Click any object, wall, floor, roof, or pool to clone it',
  sledgehammer: 'Click any wall, opening, roof, stair, pool, or item to demolish it',
};

export function App() {
  const activeTool = useLotStore((s) => s.activeTool);
  const freeMove = useLotStore((s) => s.freeMove);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'info' | 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const altHeldRef = useRef(false);
  const initializedRef = useRef(false);

  const notify = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  // Load autosave if non-empty, otherwise load Modern Glass Villa starter preset
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    const saved = loadAutosavedLot();
    const hasContent =
      saved &&
      (saved.walls.length > 0 || saved.items.length > 0 || saved.pools.length > 0 || Object.keys(saved.floors).length > 0);
    if (hasContent && saved) {
      useLotStore.getState().loadLot(saved, true);
    } else if (LOT_PRESETS[0]) {
      useLotStore.getState().loadLot(LOT_PRESETS[0].lot, true);
    }
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const isTypingTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const store = useLotStore.getState();

      // Hold Alt -> freeMove
      if (e.key === 'Alt' && !altHeldRef.current) {
        altHeldRef.current = true;
        if (!store.freeMove) store.setFreeMove(true);
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        store.redo();
        return;
      }

      const key = e.key.toLowerCase();

      if (key === 'g') {
        store.toggleGrid();
      } else if (key === 'r' || key === '.') {
        store.rotatePlacement(Math.PI / 4);
      } else if (key === ',') {
        store.rotatePlacement(-Math.PI / 4);
      } else if (key === 'v') {
        store.setActiveTool('select');
      } else if (key === 'e' || key === 'i') {
        store.setActiveTool('eyedropper');
      } else if (key === 'k') {
        store.setActiveTool('sledgehammer');
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        store.setActiveFloor(Math.min(2, store.activeFloor + 1) as FloorLevel);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        store.setActiveFloor(Math.max(0, store.activeFloor - 1) as FloorLevel);
      } else if (e.key === 'Escape') {
        store.setSelectedEntity(null);
        store.setActiveTool('select');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (store.selectedEntity) {
          e.preventDefault();
          store.deleteEntity(store.selectedEntity.type, store.selectedEntity.id);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt' && altHeldRef.current) {
        altHeldRef.current = false;
        useLotStore.getState().setFreeMove(false);
      }
    };

    const onBlur = () => {
      if (altHeldRef.current) {
        altHeldRef.current = false;
        useLotStore.getState().setFreeMove(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-200 select-none">
      {/* Full-viewport 3D Scene */}
      <div className="absolute inset-0">
        <SceneRoot />
      </div>

      {/* Top Glassmorphic Toolbar */}
      <TopToolbar onNotify={notify} />

      {/* Selection Inspector (Floating Right Panel) */}
      <SelectionInspector />

      {/* Subtle Active-Tool Hint Pill */}
      <div
        className={[
          'pointer-events-none fixed left-3 z-20 hidden max-w-[460px] items-center gap-2 rounded-full border border-white/70 bg-slate-900/60 px-3 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur-md transition-all duration-200 sm:flex',
          dockCollapsed ? 'bottom-3' : 'bottom-[228px]',
        ].join(' ')}
      >
        <span className={`h-2 w-2 shrink-0 rounded-full ${activeTool === 'sledgehammer' ? 'bg-rose-400' : freeMove ? 'bg-amber-400' : 'bg-emerald-400'}`} />
        <span className="truncate">{TOOL_HINTS[activeTool]}</span>
      </div>

      {/* Bottom Build/Buy Dock */}
      <BuildBuyDock collapsed={dockCollapsed} onCollapsedChange={setDockCollapsed} />

      {/* Toast Notification */}
      {toast && (
        <div
          className={[
            'pointer-events-none fixed left-1/2 top-[62px] z-50 -translate-x-1/2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-xl backdrop-blur-xl transition',
            toast.tone === 'error'
              ? 'border-rose-200 bg-rose-50/95 text-rose-700'
              : toast.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50/95 text-emerald-700'
                : 'border-white/80 bg-white/95 text-slate-700',
          ].join(' ')}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
