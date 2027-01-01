import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Download,
  Eye,
  Grid3x3,
  Hammer,
  HelpCircle,
  Home,
  Layers,
  Magnet,
  Moon,
  MousePointer2,
  Pipette,
  Redo2,
  Sun,
  Sunrise,
  Sunset,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { useLotStore } from '../store/useLotStore';
import {
  CameraPreset,
  FloorLevel,
  LightingPreset,
  LotPreset,
  WallVisibilityMode,
} from '../types/lot';
import { deserializeLot, serializeLot } from '../engine/serialization';
import { getWallLength } from '../engine/wallSplit';
import { getFinishById } from '../data/finishes';
import { getCatalogItem } from '../data/catalog';
import { LOT_PRESETS } from '../data/presets';

interface TopToolbarProps {
  onNotify?: (message: string, tone?: 'info' | 'success' | 'error') => void;
}

const LIGHTING_OPTIONS: Array<{
  id: LightingPreset;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'morning', label: 'Morning', Icon: Sunrise },
  { id: 'afternoon', label: 'Afternoon', Icon: Sun },
  { id: 'sunset', label: 'Sunset', Icon: Sunset },
  { id: 'night', label: 'Night', Icon: Moon },
];

const CAMERA_OPTIONS: Array<{ id: CameraPreset; label: string; short: string }> = [
  { id: 'isometric', label: 'Isometric 3/4 View', short: 'Iso' },
  { id: 'topdown', label: 'Top-Down Plan View', short: 'Top' },
  { id: 'curb', label: 'Street Curb Appeal View', short: 'Curb' },
];

const WALL_VIS_LABELS: Record<WallVisibilityMode, string> = {
  up: 'Walls Up',
  cutaway: 'Cutaway',
  down: 'Walls Down',
};

export const TopToolbar: React.FC<TopToolbarProps> = ({ onNotify }) => {
  const lot = useLotStore((s) => s.lot);
  const canUndo = useLotStore((s) => s.canUndo);
  const canRedo = useLotStore((s) => s.canRedo);
  const activeTool = useLotStore((s) => s.activeTool);
  const activeFloor = useLotStore((s) => s.activeFloor);
  const wallVisibility = useLotStore((s) => s.wallVisibility);
  const lightingPreset = useLotStore((s) => s.lightingPreset);
  const cameraPreset = useLotStore((s) => s.cameraPreset);
  const showGrid = useLotStore((s) => s.showGrid);
  const freeMove = useLotStore((s) => s.freeMove);

  const undo = useLotStore((s) => s.undo);
  const redo = useLotStore((s) => s.redo);
  const setLotName = useLotStore((s) => s.setLotName);
  const setActiveTool = useLotStore((s) => s.setActiveTool);
  const setActiveFloor = useLotStore((s) => s.setActiveFloor);
  const setWallVisibility = useLotStore((s) => s.setWallVisibility);
  const setLightingPreset = useLotStore((s) => s.setLightingPreset);
  const setCameraPreset = useLotStore((s) => s.setCameraPreset);
  const toggleGrid = useLotStore((s) => s.toggleGrid);
  const toggleFreeMove = useLotStore((s) => s.toggleFreeMove);
  const loadLot = useLotStore((s) => s.loadLot);
  const triggerScreenshot = useLotStore((s) => s.triggerScreenshot);

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(lot.name);
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<LotPreset | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;
      }
      if (e.key === '?') {
        e.preventDefault();
        setHelpOpen((v) => !v);
      } else if (e.key === 'Escape' && helpOpen) {
        setHelpOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpOpen]);

  const lotValue = useMemo(() => {
    let total = 0;
    for (const wall of lot.walls) {
      const len = getWallLength(wall);
      const baseRate = wall.kind === 'fence' ? 28 : 55;
      const frontPrice = getFinishById(wall.frontFinishId)?.price ?? 0;
      const backPrice = getFinishById(wall.backFinishId)?.price ?? 0;
      total += Math.round(len * (baseRate + (frontPrice + backPrice) * 0.4));
    }
    for (const op of lot.openings) {
      total += op.type === 'double_door' ? 420 : op.type === 'window_bay' ? 380 : op.type === 'window_full' ? 280 : 180;
    }
    for (const tile of Object.values(lot.floors)) {
      total += getFinishById(tile.finishId)?.price ?? 12;
    }
    for (const roof of lot.roofs) {
      const matPrice = getFinishById(roof.materialId)?.price ?? 18;
      total += Math.round(roof.width * roof.depth * (20 + matPrice));
    }
    for (const stair of lot.stairs) {
      total += stair.style === 'l_shaped' ? 950 : 650;
      if (stair.width > 1) total += 300;
    }
    for (const pool of lot.pools) {
      const area = pool.width * pool.depth;
      const wallPrice = getFinishById(pool.wallTileId)?.price ?? 18;
      const floorPrice = getFinishById(pool.floorTileId)?.price ?? 16;
      const copingPrice = getFinishById(pool.copingId)?.price ?? 22;
      total += Math.round(area * (85 + wallPrice + floorPrice) + (pool.width + pool.depth) * 2 * copingPrice);
    }
    for (const item of lot.items) {
      total += getCatalogItem(item.catalogId)?.price ?? 120;
    }
    return total;
  }, [lot]);

  const cycleWallVisibility = () => {
    const order: WallVisibilityMode[] = ['up', 'cutaway', 'down'];
    const next = order[(order.indexOf(wallVisibility) + 1) % order.length];
    setWallVisibility(next);
  };

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed && trimmed !== lot.name) {
      setLotName(trimmed);
    } else {
      setNameDraft(lot.name);
    }
    setEditingName(false);
  };

  const handleExport = () => {
    try {
      const json = serializeLot(lot);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const safeName = lot.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sims-lot';
      a.href = url;
      a.download = `${safeName}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onNotify?.(`Exported "${lot.name}" as JSON`, 'success');
    } catch {
      onNotify?.('Could not export lot JSON', 'error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = deserializeLot(text);
      loadLot(parsed, false);
      onNotify?.(`Loaded "${parsed.name}"`, 'success');
    } catch (err) {
      onNotify?.(err instanceof Error ? err.message : 'Invalid lot JSON file', 'error');
    }
  };

  const applyPreset = (preset: LotPreset) => {
    loadLot(preset.lot, false);
    setPendingPreset(null);
    setPresetMenuOpen(false);
    onNotify?.(`Loaded preset: ${preset.name}`, 'success');
  };

  const handlePresetClick = (preset: LotPreset) => {
    if (lot.walls.length === 0 && lot.items.length === 0 && lot.pools.length === 0) {
      applyPreset(preset);
    } else {
      setPendingPreset(preset);
    }
  };

  const pillClass =
    'flex items-center gap-1 rounded-2xl border border-white/75 bg-white/90 px-1.5 py-1 shadow-[0_8px_28px_rgba(15,23,42,0.12)] backdrop-blur-xl';

  const iconBtnClass = (active: boolean, danger = false) =>
    [
      'flex h-8 w-8 items-center justify-center rounded-xl transition-all duration-150',
      danger && active
        ? 'bg-rose-500 text-white shadow-sm shadow-rose-500/35'
        : danger
          ? 'text-slate-600 hover:bg-rose-50 hover:text-rose-600'
          : active
            ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/35'
            : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700',
    ].join(' ');

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3 pt-2.5">
        {/* Left: Plumbob + Lot Name + Live Simoleon Value */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className={`${pillClass} gap-2.5 pl-2.5 pr-3`}>
            <div
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-green-600 shadow-inner"
              title="Sims House Builder 3D"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 drop-shadow-sm" aria-hidden="true">
                <polygon points="12,1 20,12 12,23 4,12" fill="#d9f99d" stroke="#15803d" strokeWidth="1.4" />
                <polygon points="12,1 16,12 12,23 8,12" fill="#86efac" opacity="0.65" />
              </svg>
            </div>

            <div className="flex flex-col leading-tight">
              {editingName ? (
                <input
                  autoFocus
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitName}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') commitName();
                    if (e.key === 'Escape') {
                      setNameDraft(lot.name);
                      setEditingName(false);
                    }
                  }}
                  maxLength={42}
                  className="w-40 rounded-md border border-sky-300 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-sky-400/50"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(lot.name);
                    setEditingName(true);
                  }}
                  title="Click to rename lot"
                  className="max-w-[168px] truncate text-left text-xs font-bold tracking-tight text-slate-800 transition hover:text-sky-600"
                >
                  {lot.name}
                </button>
              )}
              <span className="text-[11px] font-bold text-emerald-600 tabular-nums">
                §{lotValue.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Center-Left: Undo/Redo + Select / Eyedropper / Sledgehammer */}
          <div className={pillClass}>
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-600"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-600 transition hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-600"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <div className="mx-0.5 h-5 w-px bg-slate-200/90" />
            <button
              type="button"
              onClick={() => setActiveTool('select')}
              title="Select & Move (V)"
              className={iconBtnClass(activeTool === 'select')}
            >
              <MousePointer2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('eyedropper')}
              title="Eyedropper Clone (E)"
              className={iconBtnClass(activeTool === 'eyedropper')}
            >
              <Pipette className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('sledgehammer')}
              title="Sledgehammer Demolish (K)"
              className={iconBtnClass(activeTool === 'sledgehammer', true)}
            >
              <Hammer className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Center: Wall Visibility, Floor Switcher, Grid, Free Move */}
        <div className="pointer-events-auto hidden items-center gap-2 lg:flex">
          <div className={pillClass}>
            <button
              type="button"
              onClick={cycleWallVisibility}
              title={`Cycle Wall Visibility (currently ${WALL_VIS_LABELS[wallVisibility]})`}
              className="flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-sky-50 hover:text-sky-700"
            >
              <Eye className="h-3.5 w-3.5 text-sky-600" />
              <span>{WALL_VIS_LABELS[wallVisibility]}</span>
            </button>

            <div className="mx-0.5 h-5 w-px bg-slate-200/90" />

            <div className="flex items-center gap-0.5" title="Active Floor (PageUp / PageDown)">
              <Layers className="ml-1 mr-0.5 h-3.5 w-3.5 text-slate-400" />
              {([0, 1, 2] as FloorLevel[]).map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => setActiveFloor(fl)}
                  className={[
                    'h-7 min-w-[28px] rounded-lg px-1.5 text-[11px] font-bold transition',
                    activeFloor === fl
                      ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700',
                  ].join(' ')}
                >
                  {fl + 1}F
                </button>
              ))}
            </div>

            <div className="mx-0.5 h-5 w-px bg-slate-200/90" />

            <button
              type="button"
              onClick={toggleGrid}
              title="Toggle Build Grid (G)"
              className={iconBtnClass(showGrid)}
            >
              <Grid3x3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFreeMove}
              title="Toggle Free Move / Ignore Snap (Hold Alt)"
              className={[
                'flex h-8 items-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition',
                freeMove
                  ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/30'
                  : 'text-slate-600 hover:bg-amber-50 hover:text-amber-700',
              ].join(' ')}
            >
              <Magnet className={`h-3.5 w-3.5 ${freeMove ? 'opacity-100' : 'opacity-70'}`} />
              <span className="hidden xl:inline">{freeMove ? 'Free' : 'Snap'}</span>
            </button>
          </div>
        </div>

        {/* Center-Right & Right: Lighting, Camera, Presets, Export/Import, Screenshot, Help */}
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Lighting segmented pill */}
          <div className={`${pillClass} hidden md:flex`} title="Time of Day Lighting">
            {LIGHTING_OPTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLightingPreset(id)}
                title={label}
                className={[
                  'flex h-8 w-8 items-center justify-center rounded-xl transition',
                  lightingPreset === id
                    ? id === 'night'
                      ? 'bg-indigo-600 text-amber-200 shadow-sm'
                      : id === 'sunset'
                        ? 'bg-orange-500 text-white shadow-sm'
                        : 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-500 hover:bg-sky-50 hover:text-slate-800',
                ].join(' ')}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* Camera presets */}
          <div className={`${pillClass} hidden xl:flex`} title="Camera Presets">
            {CAMERA_OPTIONS.map(({ id, label, short }) => (
              <button
                key={id}
                type="button"
                onClick={() => setCameraPreset(id)}
                title={label}
                className={[
                  'h-7 rounded-lg px-2 text-[11px] font-semibold transition',
                  cameraPreset === id
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-sky-700',
                ].join(' ')}
              >
                {short}
              </button>
            ))}
          </div>

          {/* Actions group */}
          <div className={pillClass}>
            {/* Presets dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setPresetMenuOpen((v) => !v);
                  setPendingPreset(null);
                }}
                title="Load Starter Lot Preset"
                className="flex h-8 items-center gap-1 rounded-xl px-2 text-xs font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
              >
                <Home className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Lots</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </button>

              {presetMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => {
                      setPresetMenuOpen(false);
                      setPendingPreset(null);
                    }}
                  />
                  <div className="absolute right-0 top-10 z-50 w-72 rounded-2xl border border-white/80 bg-white/95 p-2 shadow-2xl backdrop-blur-xl">
                    <div className="px-2 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Starter Lot Presets
                    </div>
                    {LOT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handlePresetClick(preset)}
                        className="flex w-full items-start gap-2.5 rounded-xl p-2 text-left transition hover:bg-sky-50"
                      >
                        <div
                          className="mt-0.5 h-8 w-8 shrink-0 rounded-lg border border-black/10 shadow-inner"
                          style={{ backgroundColor: preset.thumbnailColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-slate-800">
                            {preset.name}
                          </div>
                          <div className="line-clamp-2 text-[11px] leading-snug text-slate-500">
                            {preset.description}
                          </div>
                        </div>
                      </button>
                    ))}
                    {pendingPreset && (
                      <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5">
                        <p className="text-[11px] font-medium text-amber-900">
                          Replace current lot with <strong>{pendingPreset.name}</strong>? (You can Undo anytime.)
                        </p>
                        <div className="mt-2 flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPendingPreset(null)}
                            className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => applyPreset(pendingPreset)}
                            className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm hover:bg-emerald-600"
                          >
                            Load Lot
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="mx-0.5 h-5 w-px bg-slate-200/90" />

            <button
              type="button"
              onClick={handleExport}
              title="Export Lot as JSON"
              className={iconBtnClass(false)}
            >
              <Download className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import Lot JSON"
              className={iconBtnClass(false)}
            >
              <Upload className="h-3.5 w-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => {
                triggerScreenshot();
                onNotify?.('Saved PNG screenshot', 'info');
              }}
              title="Capture PNG Screenshot"
              className={iconBtnClass(false)}
            >
              <Camera className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              title="Controls & Shortcuts (?)"
              className={iconBtnClass(helpOpen)}
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Compact mobile/tablet floor & wall controls pill */}
      <div className="pointer-events-auto fixed left-3 top-[60px] z-20 flex items-center gap-1 rounded-2xl border border-white/75 bg-white/90 px-2 py-1 shadow-md backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={cycleWallVisibility}
          className="flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-slate-700 hover:bg-sky-50"
        >
          <Eye className="h-3.5 w-3.5 text-sky-600" />
          {WALL_VIS_LABELS[wallVisibility]}
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-200" />
        {([0, 1, 2] as FloorLevel[]).map((fl) => (
          <button
            key={fl}
            type="button"
            onClick={() => setActiveFloor(fl)}
            className={[
              'h-6 rounded-md px-1.5 text-[11px] font-bold',
              activeFloor === fl ? 'bg-emerald-500 text-white' : 'text-slate-600 hover:bg-emerald-50',
            ].join(' ')}
          >
            {fl + 1}F
          </button>
        ))}
        <button
          type="button"
          onClick={toggleGrid}
          className={`ml-0.5 flex h-6 w-6 items-center justify-center rounded-md ${showGrid ? 'bg-sky-500 text-white' : 'text-slate-600'}`}
          title="Grid (G)"
        >
          <Grid3x3 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Controls Cheat-Sheet Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-white/80 bg-white/95 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-sm">
                  <HelpCircle className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Controls & Shortcuts</h2>
                  <p className="text-[11px] text-slate-500">Sims House Builder 3D Quick Guide</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-sky-50/70 p-3">
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-700">
                  Camera
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  <ShortcutRow keys="Right Drag" desc="Orbit camera" />
                  <ShortcutRow keys="Middle / Shift" desc="Pan camera" />
                  <ShortcutRow keys="Scroll" desc="Zoom in / out" />
                  <ShortcutRow keys="WASD / Arrows" desc="Move around lot" />
                  <ShortcutRow keys="Q / Shift+Q" desc="Rotate camera 45°" />
                </ul>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 p-3">
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Build & Buy
                </h3>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  <ShortcutRow keys="R / , / ." desc="Rotate placement" />
                  <ShortcutRow keys="Hold Alt" desc="Free move (no snap)" />
                  <ShortcutRow keys="G" desc="Toggle build grid" />
                  <ShortcutRow keys="PgUp / PgDn" desc="Switch floors" />
                  <ShortcutRow keys="Shift + Click" desc="Fill enclosed room" />
                </ul>
              </div>

              <div className="rounded-2xl bg-slate-50 p-3 sm:col-span-2">
                <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  Tools & History
                </h3>
                <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs text-slate-700">
                  <ShortcutRow keys="V" desc="Select / Move" />
                  <ShortcutRow keys="E / I" desc="Eyedropper Clone" />
                  <ShortcutRow keys="K" desc="Sledgehammer Delete" />
                  <ShortcutRow keys="Del / Backspace" desc="Delete selected" />
                  <ShortcutRow keys="Ctrl + Z" desc="Undo last step" />
                  <ShortcutRow keys="Ctrl + Y" desc="Redo step" />
                  <ShortcutRow keys="Esc" desc="Cancel / Select tool" />
                  <ShortcutRow keys="?" desc="Toggle this guide" />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const ShortcutRow: React.FC<{ keys: string; desc: string }> = ({ keys, desc }) => (
  <li className="flex items-center justify-between gap-2">
    <span className="text-slate-600">{desc}</span>
    <kbd className="shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-bold text-slate-700 shadow-sm">
      {keys}
    </kbd>
  </li>
);
