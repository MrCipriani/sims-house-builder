import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Hammer,
  Mountain,
  Paintbrush,
  RotateCcw,
  Search,
  Sofa,
  Sparkles,
  Trees,
  Waves,
} from 'lucide-react';
import { useLotStore } from '../store/useLotStore';
import {
  CatalogItemDef,
  FinishCategory,
  FinishDef,
  ItemCategory,
  OpeningType,
  RoofStyle,
  RoomTag,
  StairStyle,
  TERRAIN_PAINTS,
  TerrainBrushMode,
} from '../types/lot';
import { getFinishesByCategory } from '../data/finishes';
import { CATALOG_ITEMS, getCatalogByCategory, getCatalogByRoom } from '../data/catalog';
import { CatalogPreviewThumbnail } from '../catalog/CatalogPreviewThumbnail';

type BuildSection =
  | 'walls'
  | 'rooms'
  | 'floors'
  | 'wall_paint'
  | 'doors'
  | 'windows'
  | 'roofs'
  | 'stairs'
  | 'fences'
  | 'pools'
  | 'terrain_sculpt'
  | 'terrain_paint'
  | 'landscaping';

const OPENING_PRESETS: Array<{
  type: OpeningType;
  label: string;
  kind: 'door' | 'window';
  width: number;
  height: number;
  sillHeight: number;
}> = [
  { type: 'door', label: 'Single Door', kind: 'door', width: 1.0, height: 2.2, sillHeight: 0 },
  { type: 'double_door', label: 'Double Door', kind: 'door', width: 1.8, height: 2.2, sillHeight: 0 },
  { type: 'archway', label: 'Archway', kind: 'door', width: 1.4, height: 2.3, sillHeight: 0 },
  { type: 'window_casement', label: 'Casement', kind: 'window', width: 1.2, height: 1.25, sillHeight: 0.9 },
  { type: 'window_full', label: 'Full Height', kind: 'window', width: 1.8, height: 2.25, sillHeight: 0.15 },
  { type: 'window_bay', label: 'Bay Window', kind: 'window', width: 2.0, height: 1.4, sillHeight: 0.8 },
  { type: 'window_round', label: 'Round Accent', kind: 'window', width: 1.0, height: 1.0, sillHeight: 1.3 },
];

const FRAME_SWATCHES = [
  { id: 'white', name: 'White', hex: '#f8fafc' },
  { id: 'oak', name: 'Oak', hex: '#b6834e' },
  { id: 'walnut', name: 'Walnut', hex: '#5c3c24' },
  { id: 'charcoal', name: 'Charcoal', hex: '#334155' },
  { id: 'black', name: 'Black', hex: '#18181b' },
  { id: 'sage', name: 'Sage', hex: '#7f9b85' },
];

const ROOM_TABS: Array<{ id: RoomTag; label: string }> = [
  { id: 'living', label: 'Living' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'dining', label: 'Dining' },
  { id: 'bedroom', label: 'Bedroom' },
  { id: 'bathroom', label: 'Bath' },
  { id: 'study', label: 'Study' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'kids', label: 'Kids' },
];

const CATEGORY_TABS: Array<{ id: ItemCategory; label: string }> = [
  { id: 'seating', label: 'Seating' },
  { id: 'tables', label: 'Tables' },
  { id: 'beds', label: 'Beds' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'bathroom', label: 'Bath' },
  { id: 'storage', label: 'Storage' },
  { id: 'lighting', label: 'Lights' },
  { id: 'decor', label: 'Decor' },
  { id: 'electronics', label: 'Tech' },
  { id: 'plants', label: 'Plants' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'pool', label: 'Pool' },
];

interface BuildBuyDockProps {
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

export const BuildBuyDock: React.FC<BuildBuyDockProps> = ({
  collapsed: controlledCollapsed,
  onCollapsedChange,
}) => {
  const activeTab = useLotStore((s) => s.activeTab);
  const activeTool = useLotStore((s) => s.activeTool);
  const selectedFinishId = useLotStore((s) => s.selectedFinishId);
  const selectedCustomColor = useLotStore((s) => s.selectedCustomColor);
  const selectedCatalogId = useLotStore((s) => s.selectedCatalogId);
  const selectedSwatchId = useLotStore((s) => s.selectedSwatchId);
  const openingConfig = useLotStore((s) => s.openingConfig);
  const roofConfig = useLotStore((s) => s.roofConfig);
  const stairConfig = useLotStore((s) => s.stairConfig);
  const poolConfig = useLotStore((s) => s.poolConfig);
  const terrainBrush = useLotStore((s) => s.terrainBrush);
  const terrainPaintId = useLotStore((s) => s.terrainPaintId);
  const foundationHeight = useLotStore((s) => s.lot.foundationHeight);

  const setActiveTab = useLotStore((s) => s.setActiveTab);
  const setActiveTool = useLotStore((s) => s.setActiveTool);
  const setSelectedFinishId = useLotStore((s) => s.setSelectedFinishId);
  const setSelectedCustomColor = useLotStore((s) => s.setSelectedCustomColor);
  const setSelectedCatalogId = useLotStore((s) => s.setSelectedCatalogId);
  const setSelectedSwatchId = useLotStore((s) => s.setSelectedSwatchId);
  const setOpeningConfig = useLotStore((s) => s.setOpeningConfig);
  const setRoofConfig = useLotStore((s) => s.setRoofConfig);
  const setStairConfig = useLotStore((s) => s.setStairConfig);
  const setPoolConfig = useLotStore((s) => s.setPoolConfig);
  const setTerrainBrush = useLotStore((s) => s.setTerrainBrush);
  const setTerrainPaintId = useLotStore((s) => s.setTerrainPaintId);
  const resetTerrain = useLotStore((s) => s.resetTerrain);
  const setFoundationHeight = useLotStore((s) => s.setFoundationHeight);

  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const collapsed = controlledCollapsed ?? internalCollapsed;
  const setCollapsed = (updater: boolean | ((prev: boolean) => boolean)) => {
    const next = typeof updater === 'function' ? updater(collapsed) : updater;
    if (onCollapsedChange) onCollapsedChange(next);
    else setInternalCollapsed(next);
  };
  const [buildSection, setBuildSection] = useState<BuildSection>('walls');
  const [buyFilterMode, setBuyFilterMode] = useState<'room' | 'category'>('category');
  const [activeRoom, setActiveRoom] = useState<RoomTag>('living');
  const [activeCategory, setActiveCategory] = useState<ItemCategory>('seating');
  const [searchQuery, setSearchQuery] = useState('');
  const [itemSwatches, setItemSwatches] = useState<Record<string, string>>({});
  const [openSwatchPopover, setOpenSwatchPopover] = useState<string | null>(null);

  const selectBuildSection = (section: BuildSection) => {
    setBuildSection(section);
    setActiveTab('build');
    setCollapsed(false);
    switch (section) {
      case 'walls':
        setActiveTool('wall');
        break;
      case 'rooms':
        setActiveTool('room');
        break;
      case 'floors':
        setActiveTool('floor');
        break;
      case 'wall_paint':
        setActiveTool('wall_paint');
        break;
      case 'doors': {
        const preset = OPENING_PRESETS.find((p) => p.kind === 'door' && p.type === openingConfig.type) ?? OPENING_PRESETS[0];
        setOpeningConfig({
          type: preset.type,
          width: preset.width,
          height: preset.height,
          sillHeight: preset.sillHeight,
        });
        setActiveTool('door');
        break;
      }
      case 'windows': {
        const preset = OPENING_PRESETS.find((p) => p.kind === 'window' && p.type === openingConfig.type) ?? OPENING_PRESETS[3];
        setOpeningConfig({
          type: preset.type,
          width: preset.width,
          height: preset.height,
          sillHeight: preset.sillHeight,
        });
        setActiveTool('window');
        break;
      }
      case 'roofs':
        setActiveTool('roof');
        break;
      case 'stairs':
        setActiveTool('stair');
        break;
      case 'fences':
        setActiveTool('fence');
        break;
      case 'pools':
        setActiveTool('pool');
        break;
      case 'terrain_sculpt':
        setActiveTool('terrain_sculpt');
        break;
      case 'terrain_paint':
        setActiveTool('terrain_paint');
        break;
      case 'landscaping':
        setActiveTab('buy');
        setBuyFilterMode('category');
        setActiveCategory('plants');
        setSearchQuery('');
        break;
    }
  };

  const jumpToBuyCategory = (cat: ItemCategory) => {
    setActiveTab('buy');
    setBuyFilterMode('category');
    setActiveCategory(cat);
    setSearchQuery('');
    setCollapsed(false);
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return CATALOG_ITEMS.filter(
        (item) =>
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          item.rooms.some((r) => r.toLowerCase().includes(q))
      );
    }
    return buyFilterMode === 'room'
      ? getCatalogByRoom(activeRoom)
      : getCatalogByCategory(activeCategory);
  }, [buyFilterMode, activeRoom, activeCategory, searchQuery]);

  const handleSelectCatalogItem = (item: CatalogItemDef, swatchOverride?: string) => {
    const sw = swatchOverride ?? itemSwatches[item.id] ?? item.swatches[0]?.id ?? 'default';
    if (swatchOverride) {
      setItemSwatches((prev) => ({ ...prev, [item.id]: swatchOverride }));
    }
    setSelectedCatalogId(item.id);
    setSelectedSwatchId(sw);
    setSelectedCustomColor(null);
    setActiveTab('buy');
    setActiveTool('buy');
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center px-3 pb-2.5">
      {/* Collapse Handle */}
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        className="pointer-events-auto mb-1 flex h-6 items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-600 shadow-md backdrop-blur-lg transition hover:bg-white hover:text-sky-600"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" /> Open {activeTab === 'build' ? 'Build' : 'Buy'} Dock
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" /> Hide Dock
          </>
        )}
      </button>

      {!collapsed && (
        <section className="pointer-events-auto flex h-[196px] w-full max-w-[1280px] overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-[0_14px_48px_rgba(15,23,42,0.18)] backdrop-blur-xl">
          {/* Left Mode Switcher */}
          <div className="flex w-[92px] shrink-0 flex-col gap-1.5 border-r border-slate-200/75 bg-gradient-to-b from-sky-50/70 to-white/60 p-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab('build');
                setCollapsed(false);
              }}
              className={[
                'flex flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl text-xs font-bold transition-all',
                activeTab === 'build'
                  ? 'bg-gradient-to-br from-sky-500 to-sky-600 text-white shadow-md shadow-sky-500/30'
                  : 'bg-white/70 text-slate-600 hover:bg-sky-50 hover:text-sky-700',
              ].join(' ')}
            >
              <Hammer className="h-5 w-5" />
              <span>Build</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('buy');
                setCollapsed(false);
              }}
              className={[
                'flex flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl text-xs font-bold transition-all',
                activeTab === 'buy'
                  ? 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-500/30'
                  : 'bg-white/70 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700',
              ].join(' ')}
            >
              <Sofa className="h-5 w-5" />
              <span>Buy</span>
            </button>
          </div>

          {activeTab === 'build' ? (
            <div className="flex min-w-0 flex-1">
              {/* Interactive Stylized SVG House Diagram */}
              <div className="flex w-[262px] shrink-0 flex-col justify-between border-r border-slate-200/75 bg-sky-50/35 px-2.5 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                    House Blueprint
                  </span>
                  <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-slate-500">
                    Click any part
                  </span>
                </div>

                <InteractiveHouseDiagram
                  activeSection={buildSection}
                  onSelect={selectBuildSection}
                />

                <div className="flex items-center justify-between gap-1">
                  <QuickChip
                    active={buildSection === 'terrain_sculpt'}
                    onClick={() => selectBuildSection('terrain_sculpt')}
                    icon={<Mountain className="h-3 w-3" />}
                    label="Sculpt"
                  />
                  <QuickChip
                    active={buildSection === 'terrain_paint'}
                    onClick={() => selectBuildSection('terrain_paint')}
                    icon={<Paintbrush className="h-3 w-3" />}
                    label="Paint"
                  />
                  <QuickChip
                    active={buildSection === 'pools'}
                    onClick={() => selectBuildSection('pools')}
                    icon={<Waves className="h-3 w-3" />}
                    label="Pool"
                  />
                  <QuickChip
                    active={buildSection === 'landscaping'}
                    onClick={() => selectBuildSection('landscaping')}
                    icon={<Trees className="h-3 w-3" />}
                    label="Yard"
                  />
                </div>
              </div>

              {/* Build Sub-panel */}
              <div className="flex min-w-0 flex-1 flex-col p-2.5">
                <BuildSubPanel
                  section={buildSection}
                  activeTool={activeTool}
                  selectedFinishId={selectedFinishId}
                  selectedCustomColor={selectedCustomColor}
                  openingConfig={openingConfig}
                  roofConfig={roofConfig}
                  stairConfig={stairConfig}
                  poolConfig={poolConfig}
                  terrainBrush={terrainBrush}
                  terrainPaintId={terrainPaintId}
                  foundationHeight={foundationHeight}
                  setActiveTool={setActiveTool}
                  setSelectedFinishId={setSelectedFinishId}
                  setSelectedCustomColor={setSelectedCustomColor}
                  setOpeningConfig={setOpeningConfig}
                  setRoofConfig={setRoofConfig}
                  setStairConfig={setStairConfig}
                  setPoolConfig={setPoolConfig}
                  setTerrainBrush={setTerrainBrush}
                  setTerrainPaintId={setTerrainPaintId}
                  resetTerrain={resetTerrain}
                  setFoundationHeight={setFoundationHeight}
                  onJumpToPoolItems={() => jumpToBuyCategory('pool')}
                />
              </div>
            </div>
          ) : (
            /* BUY MODE */
            <div className="flex min-w-0 flex-1 flex-col p-2.5">
              {/* Filter Bar */}
              <div className="mb-2 flex items-center gap-2">
                <div className="flex shrink-0 rounded-xl bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setBuyFilterMode('category')}
                    className={[
                      'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                      buyFilterMode === 'category'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800',
                    ].join(' ')}
                  >
                    Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyFilterMode('room')}
                    className={[
                      'rounded-lg px-2.5 py-1 text-[11px] font-bold transition',
                      buyFilterMode === 'room'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800',
                    ].join(' ')}
                  >
                    Room
                  </button>
                </div>

                <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pb-0.5">
                  {buyFilterMode === 'category'
                    ? CATEGORY_TABS.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveCategory(tab.id);
                            setSearchQuery('');
                          }}
                          className={[
                            'shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition',
                            !searchQuery && activeCategory === tab.id
                              ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                              : 'bg-slate-100/90 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700',
                          ].join(' ')}
                        >
                          {tab.label}
                        </button>
                      ))
                    : ROOM_TABS.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setActiveRoom(tab.id);
                            setSearchQuery('');
                          }}
                          className={[
                            'shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition',
                            !searchQuery && activeRoom === tab.id
                              ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                              : 'bg-slate-100/90 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700',
                          ].join(' ')}
                        >
                          {tab.label}
                        </button>
                      ))}
                </div>

                <div className="relative flex w-44 shrink-0 items-center">
                  <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search catalog..."
                    className="h-7 w-full rounded-xl border border-slate-200 bg-white/90 pl-8 pr-2.5 text-xs text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/25"
                  />
                </div>

                <span className="shrink-0 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 tabular-nums">
                  {filteredCatalog.length}
                </span>
              </div>

              {/* Horizontal Catalog Cards */}
              <div className="flex flex-1 items-stretch gap-2 overflow-x-auto pb-1">
                {filteredCatalog.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center text-xs font-medium text-slate-400">
                    No items match "{searchQuery}"
                  </div>
                ) : (
                  filteredCatalog.map((item) => {
                    const chosenSwatchId = itemSwatches[item.id] ?? item.swatches[0]?.id ?? 'default';
                    const chosenSwatch =
                      item.swatches.find((s) => s.id === chosenSwatchId) ?? item.swatches[0];
                    const isSelected = activeTool === 'buy' && selectedCatalogId === item.id;

                    return (
                      <div
                        key={item.id}
                        className={[
                          'group relative flex w-[116px] shrink-0 flex-col rounded-2xl border p-1.5 transition-all',
                          isSelected
                            ? 'border-emerald-500 bg-emerald-50/70 shadow-md shadow-emerald-500/15 ring-1 ring-emerald-400'
                            : 'border-slate-200/80 bg-white/85 hover:border-emerald-300 hover:bg-white hover:shadow-sm',
                        ].join(' ')}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectCatalogItem(item)}
                          className="flex flex-1 flex-col items-center text-left"
                        >
                          <div className="flex h-[68px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-slate-50 to-slate-100/70">
                            <CatalogPreviewThumbnail
                              item={item}
                              swatchId={chosenSwatch?.id}
                              size={58}
                            />
                          </div>
                          <div className="mt-1 w-full truncate text-center text-[10px] font-bold text-slate-800">
                            {item.name}
                          </div>
                          <div className="text-[10px] font-bold text-emerald-600 tabular-nums">
                            §{item.price}
                          </div>
                        </button>

                        {/* Swatch dots row + popover */}
                        <div className="mt-1 flex items-center justify-center gap-1">
                          {item.swatches.slice(0, 4).map((sw) => (
                            <button
                              key={sw.id}
                              type="button"
                              title={sw.name}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectCatalogItem(item, sw.id);
                              }}
                              className={[
                                'h-3 w-3 rounded-full border transition hover:scale-125',
                                chosenSwatch?.id === sw.id && (isSelected ? selectedSwatchId === sw.id : true)
                                  ? 'border-sky-600 ring-1 ring-sky-400'
                                  : 'border-black/20',
                              ].join(' ')}
                              style={{ backgroundColor: sw.primary }}
                            />
                          ))}
                          {item.swatches.length > 4 && (
                            <button
                              type="button"
                              title="More swatches"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenSwatchPopover((cur) => (cur === item.id ? null : item.id));
                              }}
                              className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-200 text-[8px] font-bold text-slate-600 hover:bg-sky-200"
                            >
                              +
                            </button>
                          )}
                        </div>

                        {openSwatchPopover === item.id && (
                          <div
                            className="absolute bottom-9 left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {item.swatches.map((sw) => (
                              <button
                                key={sw.id}
                                type="button"
                                title={sw.name}
                                onClick={() => {
                                  handleSelectCatalogItem(item, sw.id);
                                  setOpenSwatchPopover(null);
                                }}
                                className="h-5 w-5 rounded-full border border-black/15 transition hover:scale-110"
                                style={{ backgroundColor: sw.primary }}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

const QuickChip: React.FC<{
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}> = ({ active, onClick, icon, label }) => (
  <button
    type="button"
    onClick={onClick}
    className={[
      'flex flex-1 items-center justify-center gap-1 rounded-lg px-1 py-1 text-[10px] font-bold transition',
      active
        ? 'bg-sky-500 text-white shadow-sm'
        : 'bg-white/80 text-slate-600 hover:bg-sky-100 hover:text-sky-700',
    ].join(' ')}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const InteractiveHouseDiagram: React.FC<{
  activeSection: BuildSection;
  onSelect: (section: BuildSection) => void;
}> = ({ activeSection, onSelect }) => {
  const fill = (sec: BuildSection, base: string, active = '#0ea5e9') =>
    activeSection === sec ? active : base;
  const stroke = (sec: BuildSection) => (activeSection === sec ? '#0369a1' : '#64748b');
  const sw = (sec: BuildSection) => (activeSection === sec ? 2.2 : 1.1);

  return (
    <svg
      viewBox="0 0 240 112"
      className="h-[108px] w-full select-none"
      role="img"
      aria-label="Interactive house build diagram"
    >
      {/* Lawn base */}
      <rect x="6" y="92" width="228" height="14" rx="5" fill="#bbf7d0" stroke="#86efac" />

      {/* Roof */}
      <g className="cursor-pointer transition" onClick={() => onSelect('roofs')}>
        <title>Roofs</title>
        <polygon
          points="26,46 118,8 210,46"
          fill={fill('roofs', '#475569')}
          stroke={stroke('roofs')}
          strokeWidth={sw('roofs')}
          strokeLinejoin="round"
        />
        <text x="118" y="34" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="700">
          ROOF
        </text>
      </g>

      {/* Main House Body (Rooms) */}
      <g className="cursor-pointer" onClick={() => onSelect('rooms')}>
        <title>Draw Rooms</title>
        <rect
          x="42"
          y="46"
          width="152"
          height="46"
          fill={fill('rooms', '#f8fafc', '#bae6fd')}
          stroke={stroke('rooms')}
          strokeWidth={sw('rooms')}
        />
      </g>

      {/* Left Wall Segment (Wall Draw) */}
      <g className="cursor-pointer" onClick={() => onSelect('walls')}>
        <title>Draw Walls</title>
        <rect
          x="42"
          y="46"
          width="12"
          height="46"
          fill={fill('walls', '#cbd5e1')}
          stroke={stroke('walls')}
          strokeWidth={sw('walls')}
        />
      </g>

      {/* Wall Paint Band */}
      <g className="cursor-pointer" onClick={() => onSelect('wall_paint')}>
        <title>Wall Paint & Finishes</title>
        <rect
          x="170"
          y="46"
          width="24"
          height="46"
          fill={fill('wall_paint', '#fed7aa', '#0ea5e9')}
          stroke={stroke('wall_paint')}
          strokeWidth={sw('wall_paint')}
        />
        <text x="182" y="72" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="800" transform="rotate(-90 182 72)">
          PAINT
        </text>
      </g>

      {/* Floor Slab */}
      <g className="cursor-pointer" onClick={() => onSelect('floors')}>
        <title>Flooring</title>
        <rect
          x="42"
          y="84"
          width="152"
          height="8"
          fill={fill('floors', '#d9a773')}
          stroke={stroke('floors')}
          strokeWidth={sw('floors')}
        />
      </g>

      {/* Door */}
      <g className="cursor-pointer" onClick={() => onSelect('doors')}>
        <title>Doors & Archways</title>
        <rect
          x="104"
          y="56"
          width="24"
          height="32"
          rx="2"
          fill={fill('doors', '#92400e', '#10b981')}
          stroke={stroke('doors')}
          strokeWidth={sw('doors')}
        />
        <circle cx="123" cy="73" r="1.8" fill="#fef08a" />
      </g>

      {/* Window */}
      <g className="cursor-pointer" onClick={() => onSelect('windows')}>
        <title>Windows</title>
        <rect
          x="62"
          y="54"
          width="32"
          height="22"
          rx="2"
          fill={fill('windows', '#7dd3fc', '#0284c7')}
          stroke={stroke('windows')}
          strokeWidth={sw('windows')}
        />
        <line x1="78" y1="54" x2="78" y2="76" stroke="#fff" strokeWidth="1.5" />
        <line x1="62" y1="65" x2="94" y2="65" stroke="#fff" strokeWidth="1.5" />
      </g>

      {/* Stairs */}
      <g className="cursor-pointer" onClick={() => onSelect('stairs')}>
        <title>Stairs</title>
        <polygon
          points="136,84 166,84 166,58 158,58 158,64 150,64 150,70 142,70 142,76 136,76"
          fill={fill('stairs', '#a16207')}
          stroke={stroke('stairs')}
          strokeWidth={sw('stairs')}
        />
      </g>

      {/* Fence */}
      <g className="cursor-pointer" onClick={() => onSelect('fences')}>
        <title>Fences & Railings</title>
        <rect
          x="8"
          y="74"
          width="30"
          height="18"
          rx="1"
          fill={fill('fences', '#ffffff', '#38bdf8')}
          stroke={stroke('fences')}
          strokeWidth={sw('fences')}
        />
        <line x1="15" y1="74" x2="15" y2="92" stroke="#94a3b8" strokeWidth="1" />
        <line x1="23" y1="74" x2="23" y2="92" stroke="#94a3b8" strokeWidth="1" />
        <line x1="31" y1="74" x2="31" y2="92" stroke="#94a3b8" strokeWidth="1" />
      </g>

      {/* Tree */}
      <g className="cursor-pointer" onClick={() => onSelect('landscaping')}>
        <title>Trees & Landscaping</title>
        <rect x="213" y="74" width="6" height="18" rx="1" fill="#78350f" />
        <circle
          cx="216"
          cy="62"
          r="15"
          fill={fill('landscaping', '#22c55e', '#16a34a')}
          stroke={stroke('landscaping')}
          strokeWidth={sw('landscaping')}
        />
      </g>
    </svg>
  );
};

interface BuildSubPanelProps {
  section: BuildSection;
  activeTool: string;
  selectedFinishId: string;
  selectedCustomColor: string | null;
  openingConfig: { type: OpeningType; width: number; height: number; sillHeight: number; swatchId: string };
  roofConfig: { style: RoofStyle; pitch: number; overhang: number; materialId: string };
  stairConfig: { style: StairStyle; width: number; swatchId: string };
  poolConfig: { wallTileId: string; floorTileId: string; copingId: string; waterTint?: string };
  terrainBrush: { mode: TerrainBrushMode; radius: number; strength: number; targetHeight: number };
  terrainPaintId: number;
  foundationHeight: number;
  setActiveTool: (tool: any) => void;
  setSelectedFinishId: (id: string) => void;
  setSelectedCustomColor: (color: string | null) => void;
  setOpeningConfig: (patch: any) => void;
  setRoofConfig: (patch: any) => void;
  setStairConfig: (patch: any) => void;
  setPoolConfig: (patch: any) => void;
  setTerrainBrush: (patch: any) => void;
  setTerrainPaintId: (id: number) => void;
  resetTerrain: () => void;
  setFoundationHeight: (h: number) => void;
  onJumpToPoolItems: () => void;
}

const BuildSubPanel: React.FC<BuildSubPanelProps> = (props) => {
  const { section } = props;

  if (section === 'walls' || section === 'rooms' || section === 'wall_paint' || section === 'floors' || section === 'fences') {
    const category: FinishCategory =
      section === 'floors' ? 'floor' : section === 'fences' ? 'fence' : 'wall';
    const finishes = getFinishesByCategory(category);
    const title =
      section === 'walls'
        ? 'Wall Builder · Click & drag on grid'
        : section === 'rooms'
          ? 'Room Tool · Click & drag rectangle'
          : section === 'floors'
            ? 'Floor Tiles · Click/drag (Shift to fill room)'
            : section === 'fences'
              ? 'Fences & Railings · Click & drag'
              : 'Wall Paint & Finishes';

    return (
      <div className="flex h-full flex-col">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800">{title}</span>
            {section === 'wall_paint' && (
              <div className="flex rounded-lg bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => props.setActiveTool('wall_paint')}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                    props.activeTool === 'wall_paint' ? 'bg-sky-500 text-white' : 'text-slate-600'
                  }`}
                >
                  Single Face
                </button>
                <button
                  type="button"
                  onClick={() => props.setActiveTool('room_paint')}
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                    props.activeTool === 'room_paint' ? 'bg-sky-500 text-white' : 'text-slate-600'
                  }`}
                >
                  Whole Room
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">Tint</span>
            <input
              type="color"
              value={props.selectedCustomColor ?? finishes.find((f) => f.id === props.selectedFinishId)?.color ?? '#f8fafc'}
              onChange={(e) => props.setSelectedCustomColor(e.target.value)}
              className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
            />
            {props.selectedCustomColor && (
              <button
                type="button"
                onClick={() => props.setSelectedCustomColor(null)}
                className="text-[10px] font-semibold text-sky-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <FinishCardStrip
          finishes={finishes}
          activeId={props.selectedFinishId}
          onSelect={(id) => {
            props.setSelectedFinishId(id);
            props.setSelectedCustomColor(null);
          }}
        />
      </div>
    );
  }

  if (section === 'doors' || section === 'windows') {
    return (
      <div className="flex h-full flex-col">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">
            Doors & Windows · Click any wall to carve opening
          </span>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400">Frame</span>
            {FRAME_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                title={sw.name}
                onClick={() => {
                  props.setOpeningConfig({ swatchId: sw.id });
                  props.setSelectedCustomColor(null);
                }}
                className={`h-5 w-5 rounded-full border transition hover:scale-110 ${
                  props.openingConfig.swatchId === sw.id
                    ? 'scale-110 border-sky-500 ring-2 ring-sky-400/50'
                    : 'border-slate-300'
                }`}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
          {OPENING_PRESETS.map((preset) => {
            const active = props.openingConfig.type === preset.type;
            return (
              <button
                key={preset.type}
                type="button"
                onClick={() => {
                  props.setOpeningConfig({
                    type: preset.type,
                    width: preset.width,
                    height: preset.height,
                    sillHeight: preset.sillHeight,
                  });
                  props.setActiveTool(preset.kind);
                }}
                className={[
                  'flex w-[112px] shrink-0 flex-col items-center justify-between rounded-2xl border p-2 transition',
                  active
                    ? 'border-sky-500 bg-sky-50 shadow-sm ring-1 ring-sky-400'
                    : 'border-slate-200 bg-white/85 hover:border-sky-300 hover:bg-white',
                ].join(' ')}
              >
                <OpeningMiniSvg type={preset.type} />
                <div className="text-center">
                  <div className="text-[11px] font-bold text-slate-800">{preset.label}</div>
                  <div className="text-[9px] font-medium text-slate-400">
                    {preset.width.toFixed(1)}×{preset.height.toFixed(1)}m
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (section === 'roofs') {
    const roofMats = getFinishesByCategory('roof');
    return (
      <div className="flex h-full flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-xs font-bold text-slate-800">Roof Style</span>
            {(['gabled', 'hipped', 'shed', 'flat'] as RoofStyle[]).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() =>
                  props.setRoofConfig({
                    style,
                    pitch: style === 'flat' ? 0 : Math.max(15, props.roofConfig.pitch || 30),
                  })
                }
                className={`rounded-xl px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                  props.roofConfig.style === style
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700'
                }`}
              >
                {style}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-500">
              Pitch {props.roofConfig.pitch}°
              <input
                type="range"
                min={15}
                max={55}
                step={1}
                disabled={props.roofConfig.style === 'flat'}
                value={props.roofConfig.style === 'flat' ? 15 : props.roofConfig.pitch}
                onChange={(e) => props.setRoofConfig({ pitch: Number(e.target.value) })}
                className="w-24 accent-sky-500"
              />
            </label>
            <label className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-500">
              Eave {props.roofConfig.overhang.toFixed(2)}m
              <input
                type="range"
                min={0}
                max={0.6}
                step={0.05}
                value={props.roofConfig.overhang}
                onChange={(e) => props.setRoofConfig({ overhang: Number(e.target.value) })}
                className="w-24 accent-sky-500"
              />
            </label>
          </div>
        </div>

        <FinishCardStrip
          finishes={roofMats}
          activeId={props.roofConfig.materialId}
          onSelect={(id) => props.setRoofConfig({ materialId: id })}
        />
      </div>
    );
  }

  if (section === 'stairs') {
    return (
      <div className="flex h-full flex-col justify-between">
        <div>
          <div className="mb-2 text-xs font-bold text-slate-800">
            Staircase Tool · Click on floor to place · R to rotate
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {(['straight', 'l_shaped'] as StairStyle[]).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => props.setStairConfig({ style: st })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    props.stairConfig.style === st
                      ? 'bg-sky-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {st === 'straight' ? 'Straight Flight' : 'L-Shaped Landing'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              {[1, 2].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => props.setStairConfig({ width: w })}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    props.stairConfig.width === w
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white'
                  }`}
                >
                  {w} Tile{w > 1 ? 's' : ''} Wide
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Stair Finish
          </span>
          {FRAME_SWATCHES.map((sw) => (
            <button
              key={sw.id}
              type="button"
              title={sw.name}
              onClick={() => props.setStairConfig({ swatchId: sw.id })}
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                props.stairConfig.swatchId === sw.id
                  ? 'border-sky-500 bg-sky-50 text-sky-700 ring-1 ring-sky-400'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300'
              }`}
            >
              <span className="h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: sw.hex }} />
              {sw.name}
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (section === 'pools') {
    const wallTiles = getFinishesByCategory('pool_wall');
    const floorTiles = getFinishesByCategory('pool_floor');
    const coping = getFinishesByCategory('coping');

    return (
      <div className="flex h-full flex-col justify-between gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Custom Pool Builder · Drag overlapping rectangles to craft L-shaped pools
          </span>
          <button
            type="button"
            onClick={props.onJumpToPoolItems}
            className="flex items-center gap-1 rounded-xl bg-cyan-500 px-3 py-1 text-[11px] font-bold text-white shadow-sm transition hover:bg-cyan-600"
          >
            <Sparkles className="h-3.5 w-3.5" /> Pool Ladders & Accessories
          </button>
        </div>

        <div className="grid flex-1 grid-cols-3 gap-3">
          <CompactFinishGroup
            label="Pool Wall Tile"
            finishes={wallTiles}
            activeId={props.poolConfig.wallTileId}
            onSelect={(id) => props.setPoolConfig({ wallTileId: id })}
          />
          <CompactFinishGroup
            label="Pool Floor Tile"
            finishes={floorTiles}
            activeId={props.poolConfig.floorTileId}
            onSelect={(id) => props.setPoolConfig({ floorTileId: id })}
          />
          <CompactFinishGroup
            label="Coping Stone"
            finishes={coping}
            activeId={props.poolConfig.copingId}
            onSelect={(id) => props.setPoolConfig({ copingId: id })}
          />
        </div>
      </div>
    );
  }

  if (section === 'terrain_sculpt') {
    const modes: Array<{ id: TerrainBrushMode; label: string }> = [
      { id: 'raise', label: 'Raise' },
      { id: 'lower', label: 'Lower' },
      { id: 'smooth', label: 'Smooth' },
      { id: 'flatten', label: 'Flatten' },
    ];
    return (
      <div className="flex h-full flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800">
            Terrain Sculpt & Foundation · Rooms and pools stay protected
          </span>
          <button
            type="button"
            onClick={props.resetTerrain}
            className="flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Terrain
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                props.setTerrainBrush({ mode: m.id });
                props.setActiveTool('terrain_sculpt');
              }}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                props.terrainBrush.mode === m.id
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4 rounded-2xl bg-slate-50/90 px-3 py-2">
          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
            <span className="flex justify-between">
              <span>Brush Radius</span>
              <span className="font-mono text-slate-700">{props.terrainBrush.radius.toFixed(1)}m</span>
            </span>
            <input
              type="range"
              min={1}
              max={8}
              step={0.5}
              value={props.terrainBrush.radius}
              onChange={(e) => props.setTerrainBrush({ radius: Number(e.target.value) })}
              className="accent-emerald-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
            <span className="flex justify-between">
              <span>Brush Strength</span>
              <span className="font-mono text-slate-700">{props.terrainBrush.strength.toFixed(2)}</span>
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={props.terrainBrush.strength}
              onChange={(e) => props.setTerrainBrush({ strength: Number(e.target.value) })}
              className="accent-emerald-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-[10px] font-bold uppercase text-slate-500">
            <span className="flex justify-between">
              <span>Foundation Height</span>
              <span className="font-mono text-slate-700">{props.foundationHeight.toFixed(2)}m</span>
            </span>
            <input
              type="range"
              min={0}
              max={0.9}
              step={0.05}
              value={props.foundationHeight}
              onChange={(e) => props.setFoundationHeight(Number(e.target.value))}
              className="accent-sky-500"
            />
          </label>
        </div>
      </div>
    );
  }

  // terrain_paint
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-bold text-slate-800">
          Terrain Paint Brushes · Drag across lawn to blend paths & mulch
        </span>
        <label className="flex items-center gap-2 text-[10px] font-bold uppercase text-slate-500">
          Radius {props.terrainBrush.radius.toFixed(1)}m
          <input
            type="range"
            min={0.8}
            max={6}
            step={0.2}
            value={props.terrainBrush.radius}
            onChange={(e) => props.setTerrainBrush({ radius: Number(e.target.value) })}
            className="w-28 accent-emerald-500"
          />
        </label>
      </div>

      <div className="grid flex-1 grid-cols-4 gap-2 pt-2 lg:grid-cols-8">
        {TERRAIN_PAINTS.map((p) => {
          const active = props.terrainPaintId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                props.setTerrainPaintId(p.id);
                props.setActiveTool('terrain_paint');
              }}
              className={[
                'flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 transition',
                active
                  ? 'border-emerald-500 bg-emerald-50 shadow-sm ring-1 ring-emerald-400'
                  : 'border-slate-200 bg-white/85 hover:border-emerald-300',
              ].join(' ')}
            >
              <span
                className="h-9 w-9 rounded-full border-2 border-white shadow-md"
                style={{ backgroundColor: p.color }}
              />
              <span className="text-center text-[10px] font-bold leading-tight text-slate-700">
                {p.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

const FinishCardStrip: React.FC<{
  finishes: FinishDef[];
  activeId: string;
  onSelect: (id: string) => void;
}> = ({ finishes, activeId, onSelect }) => (
  <div className="flex flex-1 gap-2 overflow-x-auto pb-1">
    {finishes.map((f) => {
      const active = activeId === f.id;
      return (
        <button
          key={f.id}
          type="button"
          onClick={() => onSelect(f.id)}
          className={[
            'flex w-[96px] shrink-0 flex-col rounded-2xl border p-1.5 text-left transition',
            active
              ? 'border-sky-500 bg-sky-50/80 shadow-sm ring-1 ring-sky-400'
              : 'border-slate-200/80 bg-white/85 hover:border-sky-300 hover:bg-white',
          ].join(' ')}
        >
          <div
            className="h-14 w-full rounded-xl border border-black/10 shadow-inner"
            style={{
              background: f.secondaryColor
                ? `linear-gradient(135deg, ${f.color} 55%, ${f.secondaryColor} 100%)`
                : f.color,
            }}
          />
          <div className="mt-1 truncate text-[10px] font-bold text-slate-800">{f.name}</div>
          <div className="text-[9px] font-semibold text-emerald-600 tabular-nums">§{f.price}</div>
        </button>
      );
    })}
  </div>
);

const CompactFinishGroup: React.FC<{
  label: string;
  finishes: FinishDef[];
  activeId: string;
  onSelect: (id: string) => void;
}> = ({ label, finishes, activeId, onSelect }) => (
  <div className="flex flex-col rounded-2xl bg-slate-50/90 p-2">
    <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
      {label}
    </div>
    <div className="grid flex-1 grid-cols-2 gap-1.5">
      {finishes.map((f) => (
        <button
          key={f.id}
          type="button"
          title={`${f.name} (§${f.price})`}
          onClick={() => onSelect(f.id)}
          className={[
            'flex items-center gap-1.5 rounded-xl border px-1.5 py-1 text-left transition',
            activeId === f.id
              ? 'border-cyan-500 bg-cyan-50 ring-1 ring-cyan-400'
              : 'border-slate-200 bg-white hover:border-cyan-300',
          ].join(' ')}
        >
          <span
            className="h-5 w-5 shrink-0 rounded-md border border-black/10"
            style={{ backgroundColor: f.color }}
          />
          <span className="truncate text-[10px] font-semibold text-slate-700">
            {f.name.replace(/^Pool (Wall|Floor) /i, '')}
          </span>
        </button>
      ))}
    </div>
  </div>
);

const OpeningMiniSvg: React.FC<{ type: OpeningType }> = ({ type }) => {
  switch (type) {
    case 'door':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <rect x="13" y="6" width="22" height="36" rx="2" fill="#92400e" stroke="#451a03" strokeWidth="2" />
          <rect x="17" y="10" width="14" height="12" rx="1" fill="#b45309" />
          <rect x="17" y="26" width="14" height="12" rx="1" fill="#b45309" />
          <circle cx="30" cy="24" r="2" fill="#fde047" />
        </svg>
      );
    case 'double_door':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <rect x="6" y="7" width="36" height="35" rx="2" fill="#e2e8f0" stroke="#475569" strokeWidth="2" />
          <rect x="10" y="11" width="12" height="27" fill="#bae6fd" stroke="#475569" strokeWidth="1.5" />
          <rect x="26" y="11" width="12" height="27" fill="#bae6fd" stroke="#475569" strokeWidth="1.5" />
        </svg>
      );
    case 'archway':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <path d="M10,42 L10,20 A14,14 0 0,1 38,20 L38,42 Z" fill="#cbd5e1" stroke="#475569" strokeWidth="2" />
          <path d="M14,42 L14,20 A10,10 0 0,1 34,20 L34,42 Z" fill="#f8fafc" />
        </svg>
      );
    case 'window_casement':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <rect x="9" y="11" width="30" height="26" rx="2" fill="#7dd3fc" stroke="#334155" strokeWidth="2" />
          <line x1="24" y1="11" x2="24" y2="37" stroke="#f8fafc" strokeWidth="2" />
          <line x1="9" y1="24" x2="39" y2="24" stroke="#f8fafc" strokeWidth="2" />
        </svg>
      );
    case 'window_full':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <rect x="7" y="6" width="34" height="36" rx="1" fill="#38bdf8" stroke="#1e293b" strokeWidth="2" />
          <line x1="24" y1="6" x2="24" y2="42" stroke="#1e293b" strokeWidth="2" />
          <line x1="12" y1="13" x2="20" y2="21" stroke="#e0f2fe" strokeWidth="2" opacity="0.7" />
        </svg>
      );
    case 'window_bay':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <polygon points="6,18 14,10 34,10 42,18 42,36 6,36" fill="#7dd3fc" stroke="#334155" strokeWidth="2" />
          <line x1="15" y1="10" x2="15" y2="36" stroke="#f8fafc" strokeWidth="1.5" />
          <line x1="33" y1="10" x2="33" y2="36" stroke="#f8fafc" strokeWidth="1.5" />
        </svg>
      );
    case 'window_round':
      return (
        <svg viewBox="0 0 48 48" className="h-12 w-12">
          <circle cx="24" cy="24" r="15" fill="#7dd3fc" stroke="#334155" strokeWidth="2.5" />
          <line x1="24" y1="9" x2="24" y2="39" stroke="#f8fafc" strokeWidth="1.8" />
          <line x1="9" y1="24" x2="39" y2="24" stroke="#f8fafc" strokeWidth="1.8" />
        </svg>
      );
  }
};
