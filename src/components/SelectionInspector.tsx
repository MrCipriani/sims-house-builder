import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Lightbulb,
  LightbulbOff,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react';
import { useLotStore } from '../store/useLotStore';
import { getCatalogItem } from '../data/catalog';
import { getFinishesByCategory } from '../data/finishes';
import { FinishCategory, RoofStyle, StairStyle } from '../types/lot';

const FRAME_SWATCHES = [
  { id: 'white', name: 'White', hex: '#f8fafc' },
  { id: 'oak', name: 'Warm Oak', hex: '#b6834e' },
  { id: 'walnut', name: 'Walnut', hex: '#5c3c24' },
  { id: 'charcoal', name: 'Charcoal', hex: '#334155' },
  { id: 'black', name: 'Matte Black', hex: '#18181b' },
  { id: 'sage', name: 'Sage', hex: '#7f9b85' },
];

const ROOF_STYLES: Array<{ id: RoofStyle; label: string }> = [
  { id: 'gabled', label: 'Gabled' },
  { id: 'hipped', label: 'Hipped' },
  { id: 'shed', label: 'Shed' },
  { id: 'flat', label: 'Flat' },
];

const WATER_TINTS = [
  { id: '#2dd4bf', label: 'Aqua' },
  { id: '#38bdf8', label: 'Sky' },
  { id: '#0284c7', label: 'Cobalt' },
  { id: '#0f766e', label: 'Lagoon' },
];

export const SelectionInspector: React.FC = () => {
  const lot = useLotStore((s) => s.lot);
  const selectedEntity = useLotStore((s) => s.selectedEntity);
  const setSelectedEntity = useLotStore((s) => s.setSelectedEntity);
  const deleteEntity = useLotStore((s) => s.deleteEntity);
  const eyedropperPick = useLotStore((s) => s.eyedropperPick);
  const updateItemSwatch = useLotStore((s) => s.updateItemSwatch);
  const moveItem = useLotStore((s) => s.moveItem);
  const toggleItemLight = useLotStore((s) => s.toggleItemLight);
  const updateRoof = useLotStore((s) => s.updateRoof);
  const updateWallFinish = useLotStore((s) => s.updateWallFinish);
  const updateOpening = useLotStore((s) => s.updateOpening);
  const updateStair = useLotStore((s) => s.updateStair);
  const updatePoolStyle = useLotStore((s) => s.updatePoolStyle);
  const setFloorTile = useLotStore((s) => s.setFloorTile);

  if (!selectedEntity) return null;

  const { type, id } = selectedEntity;

  let title = '';
  let subtitle = '';
  let body: React.ReactNode = null;

  if (type === 'item') {
    const item = lot.items.find((x) => x.id === id);
    if (!item) return null;
    const def = getCatalogItem(item.catalogId);
    title = def?.name ?? item.catalogId;
    subtitle = def ? `${def.category} · §${def.price}` : 'Furniture Item';

    body = (
      <div className="space-y-3">
        {def && def.swatches.length > 0 && (
          <div>
            <Label>Color Swatches</Label>
            <div className="flex flex-wrap gap-1.5">
              {def.swatches.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  title={sw.name}
                  onClick={() => updateItemSwatch(item.id, sw.id)}
                  className={[
                    'h-6 w-6 rounded-full border transition hover:scale-110',
                    item.swatchId === sw.id && !item.customColor
                      ? 'scale-110 border-sky-500 ring-2 ring-sky-400/50'
                      : 'border-slate-300',
                  ].join(' ')}
                  style={{ backgroundColor: sw.primary }}
                />
              ))}
            </div>
          </div>
        )}

        <ColorTintRow
          value={item.customColor ?? def?.swatches.find((s) => s.id === item.swatchId)?.primary ?? '#e2e8f0'}
          hasCustom={Boolean(item.customColor)}
          onChange={(hex) => updateItemSwatch(item.id, item.swatchId, hex)}
          onReset={() => updateItemSwatch(item.id, item.swatchId, undefined)}
        />

        <div>
          <Label>Rotate</Label>
          <div className="grid grid-cols-3 gap-1">
            <ActionBtn
              onClick={() => moveItem(item.id, { rotation: item.rotation - Math.PI / 4 })}
              title="Rotate -45°"
            >
              <RotateCcw className="h-3.5 w-3.5" /> -45°
            </ActionBtn>
            <ActionBtn
              onClick={() => moveItem(item.id, { rotation: item.rotation + Math.PI / 4 })}
              title="Rotate +45°"
            >
              <RotateCw className="h-3.5 w-3.5" /> +45°
            </ActionBtn>
            <ActionBtn
              onClick={() => moveItem(item.id, { rotation: item.rotation + Math.PI / 2 })}
              title="Rotate 90°"
            >
              90°
            </ActionBtn>
          </div>
        </div>

        {(def?.placement === 'wall' || item.wallId) && (
          <div>
            <Label>Wall Height ({item.y.toFixed(2)}m)</Label>
            <div className="grid grid-cols-2 gap-1">
              <ActionBtn
                onClick={() => moveItem(item.id, { y: Math.max(0.15, item.y - 0.1) })}
                title="Lower item"
              >
                <ArrowDown className="h-3.5 w-3.5" /> Lower
              </ActionBtn>
              <ActionBtn
                onClick={() => moveItem(item.id, { y: Math.min(2.6, item.y + 0.1) })}
                title="Raise item"
              >
                <ArrowUp className="h-3.5 w-3.5" /> Raise
              </ActionBtn>
            </div>
          </div>
        )}

        {def?.isLight && (
          <button
            type="button"
            onClick={() => toggleItemLight(item.id)}
            className={[
              'flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition',
              item.lightOn !== false
                ? 'bg-amber-400/25 text-amber-800 hover:bg-amber-400/35'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            ].join(' ')}
          >
            {item.lightOn !== false ? (
              <>
                <Lightbulb className="h-3.5 w-3.5 text-amber-600" /> Light On
              </>
            ) : (
              <>
                <LightbulbOff className="h-3.5 w-3.5" /> Light Off
              </>
            )}
          </button>
        )}
      </div>
    );
  } else if (type === 'roof') {
    const roof = lot.roofs.find((x) => x.id === id);
    if (!roof) return null;
    title = `${roof.style.charAt(0).toUpperCase() + roof.style.slice(1)} Roof`;
    subtitle = `${roof.width}×${roof.depth}m · Floor ${roof.floor + 1}`;
    const roofMats = getFinishesByCategory('roof');

    body = (
      <div className="space-y-3">
        <div>
          <Label>Style</Label>
          <div className="grid grid-cols-4 gap-1">
            {ROOF_STYLES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  updateRoof(roof.id, {
                    style: st.id,
                    pitch: st.id === 'flat' ? 0 : Math.max(15, roof.pitch || 30),
                  })
                }
                className={[
                  'rounded-lg px-1 py-1 text-[10px] font-bold transition',
                  roof.style === st.id
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-sky-700',
                ].join(' ')}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {roof.style !== 'flat' && (
          <SliderRow
            label="Pitch"
            valueText={`${Math.round(roof.pitch)}°`}
            min={15}
            max={55}
            step={1}
            value={roof.pitch}
            onChange={(v) => updateRoof(roof.id, { pitch: v })}
          />
        )}

        <SliderRow
          label="Eave Overhang"
          valueText={`${roof.overhang.toFixed(2)}m`}
          min={0}
          max={0.6}
          step={0.05}
          value={roof.overhang}
          onChange={(v) => updateRoof(roof.id, { overhang: v })}
        />

        <ActionBtn
          onClick={() => updateRoof(roof.id, { rotation: (roof.rotation + Math.PI / 2) % (Math.PI * 2) })}
        >
          <RotateCw className="h-3.5 w-3.5" /> Rotate 90°
        </ActionBtn>

        <div>
          <Label>Material</Label>
          <div className="grid grid-cols-6 gap-1.5">
            {roofMats.map((m) => (
              <button
                key={m.id}
                type="button"
                title={m.name}
                onClick={() => updateRoof(roof.id, { materialId: m.id, customColor: undefined })}
                className={[
                  'h-6 w-full rounded-md border transition hover:scale-105',
                  roof.materialId === m.id && !roof.customColor
                    ? 'border-sky-500 ring-2 ring-sky-400/50'
                    : 'border-slate-300',
                ].join(' ')}
                style={{ backgroundColor: m.color }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  } else if (type === 'wall') {
    const wall = lot.walls.find((x) => x.id === id);
    if (!wall) return null;
    const isFence = wall.kind === 'fence';
    title = isFence ? 'Fence Segment' : 'Wall Segment';
    subtitle = `Floor ${wall.floor + 1} · ${Math.hypot(wall.x2 - wall.x1, wall.z2 - wall.z1).toFixed(1)}m`;
    const category: FinishCategory = isFence ? 'fence' : 'wall';
    const finishes = getFinishesByCategory(category);

    body = (
      <div className="space-y-3">
        <div>
          <Label>Front Finish (Interior)</Label>
          <MiniFinishGrid
            finishes={finishes}
            activeId={wall.frontFinishId}
            onSelect={(fid) => updateWallFinish(wall.id, 'front', fid)}
          />
          <div className="mt-1.5">
            <ColorTintRow
              label="Tint"
              value={wall.frontCustomColor ?? finishes.find((f) => f.id === wall.frontFinishId)?.color ?? '#f5f0e6'}
              hasCustom={Boolean(wall.frontCustomColor)}
              onChange={(hex) => updateWallFinish(wall.id, 'front', wall.frontFinishId, hex)}
              onReset={() => updateWallFinish(wall.id, 'front', wall.frontFinishId, undefined)}
            />
          </div>
        </div>

        <div>
          <Label>Back Finish (Exterior)</Label>
          <MiniFinishGrid
            finishes={finishes}
            activeId={wall.backFinishId}
            onSelect={(fid) => updateWallFinish(wall.id, 'back', fid)}
          />
          <div className="mt-1.5">
            <ColorTintRow
              label="Tint"
              value={wall.backCustomColor ?? finishes.find((f) => f.id === wall.backFinishId)?.color ?? '#f1f5f9'}
              hasCustom={Boolean(wall.backCustomColor)}
              onChange={(hex) => updateWallFinish(wall.id, 'back', wall.backFinishId, hex)}
              onReset={() => updateWallFinish(wall.id, 'back', wall.backFinishId, undefined)}
            />
          </div>
        </div>
      </div>
    );
  } else if (type === 'opening') {
    const op = lot.openings.find((x) => x.id === id);
    if (!op) return null;
    title = op.type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    subtitle = `${op.width.toFixed(1)}×${op.height.toFixed(1)}m Opening`;

    body = (
      <div className="space-y-3">
        <div>
          <Label>Frame Finish</Label>
          <div className="flex flex-wrap gap-1.5">
            {FRAME_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                title={sw.name}
                onClick={() => updateOpening(op.id, { swatchId: sw.id, customColor: undefined })}
                className={[
                  'h-6 w-6 rounded-full border transition hover:scale-110',
                  op.swatchId === sw.id && !op.customColor
                    ? 'scale-110 border-sky-500 ring-2 ring-sky-400/50'
                    : 'border-slate-300',
                ].join(' ')}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>

        <ColorTintRow
          value={op.customColor ?? FRAME_SWATCHES.find((s) => s.id === op.swatchId)?.hex ?? '#f8fafc'}
          hasCustom={Boolean(op.customColor)}
          onChange={(hex) => updateOpening(op.id, { customColor: hex })}
          onReset={() => updateOpening(op.id, { customColor: undefined })}
        />
      </div>
    );
  } else if (type === 'stair') {
    const stair = lot.stairs.find((x) => x.id === id);
    if (!stair) return null;
    title = stair.style === 'l_shaped' ? 'L-Shaped Staircase' : 'Straight Staircase';
    subtitle = `Floor ${stair.floor + 1} → ${stair.floor + 2} · ${stair.width} tile wide`;

    body = (
      <div className="space-y-3">
        <div>
          <Label>Style</Label>
          <div className="grid grid-cols-2 gap-1">
            {(['straight', 'l_shaped'] as StairStyle[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => updateStair(stair.id, { style: st })}
                className={[
                  'rounded-lg px-2 py-1 text-[11px] font-semibold transition',
                  stair.style === st
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-sky-50',
                ].join(' ')}
              >
                {st === 'straight' ? 'Straight' : 'L-Shaped'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label>Width</Label>
          <div className="grid grid-cols-2 gap-1">
            {[1, 2].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateStair(stair.id, { width: w })}
                className={[
                  'rounded-lg px-2 py-1 text-[11px] font-semibold transition',
                  stair.width === w
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-emerald-50',
                ].join(' ')}
              >
                {w} Tile{w > 1 ? 's' : ''}
              </button>
            ))}
          </div>
        </div>

        <div>
          <Label>Finish Swatch</Label>
          <div className="flex flex-wrap gap-1.5">
            {FRAME_SWATCHES.map((sw) => (
              <button
                key={sw.id}
                type="button"
                title={sw.name}
                onClick={() => updateStair(stair.id, { swatchId: sw.id, customColor: undefined })}
                className={[
                  'h-6 w-6 rounded-full border transition hover:scale-110',
                  stair.swatchId === sw.id && !stair.customColor
                    ? 'scale-110 border-sky-500 ring-2 ring-sky-400/50'
                    : 'border-slate-300',
                ].join(' ')}
                style={{ backgroundColor: sw.hex }}
              />
            ))}
          </div>
        </div>

        <ActionBtn
          onClick={() => updateStair(stair.id, { rotation: (stair.rotation + Math.PI / 2) % (Math.PI * 2) })}
        >
          <RotateCw className="h-3.5 w-3.5" /> Rotate 90°
        </ActionBtn>
      </div>
    );
  } else if (type === 'pool') {
    const pool = lot.pools.find((x) => x.id === id);
    if (!pool) return null;
    title = 'Swimming Pool';
    subtitle = `${pool.width}×${pool.depth}m Recessed Pool`;

    body = (
      <div className="space-y-3">
        <div>
          <Label>Wall Tile</Label>
          <MiniFinishGrid
            finishes={getFinishesByCategory('pool_wall')}
            activeId={pool.wallTileId}
            onSelect={(fid) => updatePoolStyle(pool.id, { wallTileId: fid })}
          />
        </div>
        <div>
          <Label>Floor Tile</Label>
          <MiniFinishGrid
            finishes={getFinishesByCategory('pool_floor')}
            activeId={pool.floorTileId}
            onSelect={(fid) => updatePoolStyle(pool.id, { floorTileId: fid })}
          />
        </div>
        <div>
          <Label>Coping Stone</Label>
          <MiniFinishGrid
            finishes={getFinishesByCategory('coping')}
            activeId={pool.copingId}
            onSelect={(fid) => updatePoolStyle(pool.id, { copingId: fid })}
          />
        </div>
        <div>
          <Label>Water Tint</Label>
          <div className="flex gap-1.5">
            {WATER_TINTS.map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => updatePoolStyle(pool.id, { waterTint: t.id })}
                className={[
                  'h-6 w-6 rounded-full border transition hover:scale-110',
                  pool.waterTint === t.id
                    ? 'scale-110 border-sky-500 ring-2 ring-sky-400/50'
                    : 'border-slate-300',
                ].join(' ')}
                style={{ backgroundColor: t.id }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  } else if (type === 'floor') {
    const tile = lot.floors[id];
    if (!tile) return null;
    const [flStr, gxStr, gzStr] = id.split(':');
    const fl = Number(flStr) as 0 | 1 | 2;
    const gx = Number(gxStr);
    const gz = Number(gzStr);
    title = 'Floor Tile';
    subtitle = `Floor ${fl + 1} · Tile (${gx}, ${gz})`;
    const floorFinishes = getFinishesByCategory('floor');

    body = (
      <div className="space-y-3">
        <div>
          <Label>Flooring</Label>
          <MiniFinishGrid
            finishes={floorFinishes}
            activeId={tile.finishId}
            onSelect={(fid) => setFloorTile(fl, gx, gz, fid)}
          />
        </div>
        <ColorTintRow
          label="Tint"
          value={tile.customColor ?? floorFinishes.find((f) => f.id === tile.finishId)?.color ?? '#d6bfa2'}
          hasCustom={Boolean(tile.customColor)}
          onChange={(hex) => setFloorTile(fl, gx, gz, tile.finishId, hex)}
          onReset={() => setFloorTile(fl, gx, gz, tile.finishId, undefined)}
        />
      </div>
    );
  }

  return (
    <aside className="pointer-events-auto fixed right-3 top-[60px] z-30 w-64 rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-[0_12px_36px_rgba(15,23,42,0.16)] backdrop-blur-xl">
      <div className="mb-3 flex items-start justify-between gap-2 border-b border-slate-200/70 pb-2.5">
        <div className="min-w-0">
          <h3 className="truncate text-xs font-bold text-slate-900">{title}</h3>
          <p className="truncate text-[11px] font-medium text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setSelectedEntity(null)}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          title="Close inspector"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="max-h-[48vh] overflow-y-auto pr-0.5">{body}</div>

      <div className="mt-3 flex items-center gap-1.5 border-t border-slate-200/70 pt-2.5">
        <button
          type="button"
          onClick={() => eyedropperPick({ type, id })}
          className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-100"
        >
          <Copy className="h-3.5 w-3.5" /> Clone
        </button>
        <button
          type="button"
          onClick={() => deleteEntity(type, id)}
          className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-500 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </aside>
  );
};

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
    {children}
  </div>
);

const ActionBtn: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
  children,
  className = '',
  ...props
}) => (
  <button
    type="button"
    {...props}
    className={`flex w-full items-center justify-center gap-1 rounded-xl bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-sky-100 hover:text-sky-700 ${className}`}
  >
    {children}
  </button>
);

const SliderRow: React.FC<{
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, valueText, min, max, step, value, onChange }) => (
  <div>
    <div className="mb-0.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
      <span>{label}</span>
      <span className="font-mono text-slate-700">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="h-1.5 w-full cursor-pointer accent-sky-500"
    />
  </div>
);

const ColorTintRow: React.FC<{
  label?: string;
  value: string;
  hasCustom: boolean;
  onChange: (hex: string) => void;
  onReset: () => void;
}> = ({ label = 'Custom Tint', value, hasCustom, onChange, onReset }) => (
  <div className="flex items-center justify-between gap-2">
    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
      {label}
    </span>
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
      />
      {hasCustom && (
        <button
          type="button"
          onClick={onReset}
          className="text-[10px] font-semibold text-sky-600 hover:underline"
        >
          Reset
        </button>
      )}
    </div>
  </div>
);

const MiniFinishGrid: React.FC<{
  finishes: Array<{ id: string; name: string; color: string; secondaryColor?: string }>;
  activeId: string;
  onSelect: (id: string) => void;
}> = ({ finishes, activeId, onSelect }) => (
  <div className="grid max-h-24 grid-cols-6 gap-1 overflow-y-auto pr-0.5">
    {finishes.map((f) => (
      <button
        key={f.id}
        type="button"
        title={f.name}
        onClick={() => onSelect(f.id)}
        className={[
          'h-6 w-full rounded-md border transition hover:scale-105',
          activeId === f.id
            ? 'border-sky-500 ring-2 ring-sky-400/50'
            : 'border-slate-300',
        ].join(' ')}
        style={{
          background: f.secondaryColor
            ? `linear-gradient(135deg, ${f.color} 55%, ${f.secondaryColor} 100%)`
            : f.color,
        }}
      />
    ))}
  </div>
);
