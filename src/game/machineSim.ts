import { getMachineDef, MACHINES } from './gameData';

export const MACHINE_TICK = 0.1; // Fixed 10 Hz deterministic tick
export const MACHINE_SNAP = 24; // Aligns cleanly with TILE_SIZE
export const MACHINE_ADJACENT = 54; // ~2.25 tiles adjacency radius for Taladro -> Horno -> Cofre

export interface MachineInstance {
  id: string;
  type: string;
  x: number;
  y: number;
  progress: number;
  working: boolean;
  bufferIn: Record<string, number>;
  bufferOut: Record<string, number>;
}

export interface PlaceContext {
  isWater: (wx: number, wy: number) => boolean;
  hasNearbyResource: (wx: number, wy: number, radius: number) => boolean;
  playerPos: { x: number; y: number };
  hasItems: (cost: Record<string, number>) => boolean;
  spendItems: (cost: Record<string, number>) => boolean;
  onProgress?: (progressId: string) => void;
}

export function snapMachinePos(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.floor(x / MACHINE_SNAP) * MACHINE_SNAP + MACHINE_SNAP * 0.5,
    y: Math.floor(y / MACHINE_SNAP) * MACHINE_SNAP + MACHINE_SNAP * 0.5,
  };
}

export function totalOutput(m: MachineInstance): number {
  let sum = 0;
  for (const val of Object.values(m.bufferOut)) {
    sum += val;
  }
  return sum;
}

export function machineCap(m: MachineInstance): number {
  return getMachineDef(m.type)?.cap ?? 12;
}

export function addOut(m: MachineInstance, item: string, amount: number): number {
  if (!item || amount <= 0) return 0;
  const space = machineCap(m) - totalOutput(m);
  if (space <= 0) return 0;
  const added = Math.min(amount, space);
  m.bufferOut[item] = (m.bufferOut[item] ?? 0) + added;
  return added;
}

export function removeOut(m: MachineInstance, item: string, amount: number): number {
  const have = m.bufferOut[item] ?? 0;
  if (have <= 0 || amount <= 0) return 0;
  const taken = Math.min(have, amount);
  const left = have - taken;
  if (left <= 0) {
    delete m.bufferOut[item];
  } else {
    m.bufferOut[item] = left;
  }
  return taken;
}

export function addIn(m: MachineInstance, item: string, amount: number): void {
  if (!item || amount <= 0) return;
  m.bufferIn[item] = (m.bufferIn[item] ?? 0) + amount;
}

export function takeAllFromMachine(m: MachineInstance): Record<string, number> {
  const items = { ...m.bufferOut };
  m.bufferOut = {};
  return items;
}

export function machineStatusText(m: MachineInstance): string {
  const def = getMachineDef(m.type);
  const name = def?.name ?? m.type;
  const total = totalOutput(m);
  const cap = machineCap(m);
  if (m.type === 'cofre') {
    return `${name} · ${total}/${cap}`;
  }
  const pct = Math.round(m.progress * 100);
  if (m.type === 'horno') {
    const oreIn = m.bufferIn.mineral ?? 0;
    const state = m.working ? `fundiendo ${pct}%` : `mineral ${oreIn}/3`;
    return `${name} · ${state} · lingote ${m.bufferOut.lingote ?? 0}/${cap}`;
  }
  const state = m.working ? `extrayendo ${pct}%` : 'lleno';
  return `${name} · ${state} · mineral ${m.bufferOut.mineral ?? 0}/${cap}`;
}

export class MachineSim {
  public machines: MachineInstance[] = [];
  private transferAcc = 0;
  private nextId = 1;
  private onProgress?: (id: string) => void;

  constructor(onProgress?: (id: string) => void) {
    this.onProgress = onProgress;
  }

  public setProgressCallback(cb?: (id: string) => void): void {
    this.onProgress = cb;
  }

  public clear(): void {
    this.machines = [];
    this.transferAcc = 0;
  }

  public advance(seconds: number): void {
    let remaining = seconds;
    let guard = 0;
    while (remaining > 0.0001 && guard < 10000) {
      const dt = Math.min(MACHINE_TICK, remaining);
      this.tick(dt);
      remaining -= dt;
      guard++;
    }
  }

  private tick(dt: number): void {
    for (const m of this.machines) {
      this.tickProduction(m, dt);
    }

    this.transferAcc += dt;
    if (this.transferAcc >= 1.0) {
      this.transferAcc -= 1.0;
      // First furnaces pull ore from adjacent drills; then chests pull outputs
      for (const m of this.machines) {
        if (m.type === 'horno') {
          this.pullInputs(m);
        }
      }
      for (const m of this.machines) {
        if (m.type === 'cofre') {
          this.pullOutputs(m);
        }
      }
    }
  }

  private tickProduction(m: MachineInstance, dt: number): void {
    const def = getMachineDef(m.type);
    if (!def) return;

    if (m.type === 'taladro') {
      if (totalOutput(m) >= machineCap(m)) {
        m.working = false;
        return;
      }
      m.working = true;
      m.progress += dt / Math.max(0.1, def.rate ?? 2.0);
      if (m.progress >= 1.0) {
        m.progress = 0;
        if (def.output) {
          addOut(m, def.output.item, def.output.amount);
        }
      }
      return;
    }

    if (m.type === 'horno') {
      if (m.working) {
        m.progress += dt / Math.max(0.1, def.rate ?? 3.0);
        if (m.progress >= 1.0) {
          if (def.output && addOut(m, def.output.item, def.output.amount) > 0) {
            m.progress = 0;
            m.working = false;
            this.onProgress?.('lingote');
          } else {
            m.progress = 1.0;
          }
        }
        return;
      }
      if (this.consumeInputs(m)) {
        m.progress = 0;
        m.working = true;
      }
    }
  }

  private consumeInputs(m: MachineInstance): boolean {
    const inputs = getMachineDef(m.type)?.input;
    if (!inputs) return false;
    for (const [id, need] of Object.entries(inputs)) {
      if ((m.bufferIn[id] ?? 0) < need) return false;
    }
    for (const [id, need] of Object.entries(inputs)) {
      const left = (m.bufferIn[id] ?? 0) - need;
      if (left <= 0) delete m.bufferIn[id];
      else m.bufferIn[id] = left;
    }
    return true;
  }

  private neighbors(m: MachineInstance): MachineInstance[] {
    return this.machines.filter(
      (other) => other !== m && Math.hypot(other.x - m.x, other.y - m.y) <= MACHINE_ADJACENT
    );
  }

  private pullInputs(m: MachineInstance): void {
    const inputs = getMachineDef(m.type)?.input;
    if (!inputs) return;
    for (const [id, targetAmount] of Object.entries(inputs)) {
      let need = targetAmount - (m.bufferIn[id] ?? 0);
      if (need <= 0) continue;
      for (const other of this.neighbors(m)) {
        if (need <= 0) break;
        const taken = removeOut(other, id, need);
        if (taken > 0) {
          addIn(m, id, taken);
          need -= taken;
        }
      }
    }
  }

  private pullOutputs(chest: MachineInstance): void {
    for (const other of this.neighbors(chest)) {
      if (other.type === 'cofre') continue;
      for (const id of Object.keys(other.bufferOut)) {
        const space = machineCap(chest) - totalOutput(chest);
        if (space <= 0) return;
        const taken = removeOut(other, id, space);
        if (taken > 0) {
          addOut(chest, id, taken);
        }
      }
    }
  }

  public canPlace(type: string, wx: number, wy: number, ctx: PlaceContext, free = false): string {
    if (!MACHINES[type]) return 'Máquina desconocida';
    const snapped = snapMachinePos(wx, wy);
    if (ctx.isWater(snapped.x, snapped.y)) return 'No se puede construir sobre agua';
    if (ctx.hasNearbyResource(snapped.x, snapped.y, 24)) return 'Hay un recurso en el camino';
    for (const m of this.machines) {
      if (Math.hypot(m.x - snapped.x, m.y - snapped.y) < 22) {
        return 'Ya hay una máquina acá';
      }
    }
    const distPlayer = Math.hypot(snapped.x - ctx.playerPos.x, snapped.y - ctx.playerPos.y);
    if (distPlayer > 220) return 'Muy lejos del jugador';
    if (distPlayer < 20) return 'Muy cerca del jugador';
    if (!free) {
      const cost = MACHINES[type].cost;
      if (!ctx.hasItems(cost)) return 'Faltan materiales';
    }
    return '';
  }

  public place(
    type: string,
    wx: number,
    wy: number,
    ctx: PlaceContext,
    free = false
  ): MachineInstance | null {
    const err = this.canPlace(type, wx, wy, ctx, free);
    if (err) return null;
    if (!free) {
      ctx.spendItems(MACHINES[type].cost);
    }
    const snapped = snapMachinePos(wx, wy);
    const m: MachineInstance = {
      id: `m_${this.nextId++}`,
      type,
      x: snapped.x,
      y: snapped.y,
      progress: 0,
      working: false,
      bufferIn: {},
      bufferOut: {},
    };
    this.machines.push(m);
    if (type === 'taladro') {
      this.onProgress?.('taladro');
      ctx.onProgress?.('taladro');
    }
    return m;
  }

  public nearest(wx: number, wy: number, radius = 58): MachineInstance | null {
    let best: MachineInstance | null = null;
    let bestDist = radius;
    for (const m of this.machines) {
      const d = Math.hypot(m.x - wx, m.y - wy);
      if (d < bestDist) {
        best = m;
        bestDist = d;
      }
    }
    return best;
  }

  public serialize(): MachineInstance[] {
    return this.machines.map((m) => ({
      ...m,
      bufferIn: { ...m.bufferIn },
      bufferOut: { ...m.bufferOut },
    }));
  }

  public restore(entries: MachineInstance[]): void {
    this.clear();
    for (const e of entries) {
      if (!MACHINES[e.type]) continue;
      this.machines.push({
        id: e.id || `m_${this.nextId++}`,
        type: e.type,
        x: Number(e.x) || 0,
        y: Number(e.y) || 0,
        progress: Number(e.progress) || 0,
        working: Boolean(e.working),
        bufferIn: { ...(e.bufferIn ?? {}) },
        bufferOut: { ...(e.bufferOut ?? {}) },
      });
    }
  }
}
