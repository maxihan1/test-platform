// fun QA 싱크 — 시뮬 · 게임 데이터를 운영 DB 표 여섯(funqa_*)에 쓴다. montecarlo.ts --db 와 처음 한 번 옮겨 넣는 import-db.ts 가 같이 쓴다
// 표 · 칸은 docs/spec/공통/4-데이터모델.md "fun QA 시뮬 · 게임 데이터 표" 가 정본이다. 연결은 DATABASE_URL(이 맥에서는 SSH 터널)
import { createHash } from 'node:crypto';
import type { ClientBase } from 'pg';

/** 키 순서까지 정렬한 JSON 글 — 같은 작전 · 모델을 다른 스크립트가 키 순서만 달리 써도 같은 해시가 나오게 한다 */
function 정렬글(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(정렬글).join(',')}]`;
  if (v !== null && typeof v === 'object') return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${정렬글((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

export const 해시 = (v: unknown): string => createHash('sha256').update(정렬글(v)).digest('hex');

/** 애플리케이션 접두사 · 빌드 번호로 app_build 줄 하나 — 대상 서버 · 플랫폼이 달라 둘 이상이면 멈춘다(어느 빌드인지 짐작하지 않는다) */
export async function 빌드찾기(c: ClientBase, 접두사: string, 빌드번호: string): Promise<{ serviceId: number; buildId: number }> {
  const r = await c.query<{ service_id: string; id: string }>('SELECT b.service_id, b.id FROM app_build b JOIN service s ON s.id = b.service_id WHERE s.prefix = $1 AND b.build_no = $2', [접두사, 빌드번호]);
  if (r.rows.length !== 1) throw new Error(`${접두사} 빌드 ${빌드번호} 가 app_build 에 ${r.rows.length}줄입니다(1줄이어야 합니다)`);
  return { serviceId: Number(r.rows[0]!.service_id), buildId: Number(r.rows[0]!.id) };
}

/** 빌드 번호 사본으로 찾는다 — 서버가 오래된 app_build 행을 정리해도 몬테카를로는 계속 실행된다 */
export async function 빌드데이터번호(c: ClientBase, 접두사: string, 빌드번호: string): Promise<{ serviceId: number; buildDataId: number }> {
  const r = await c.query<{ service_id: string; id: string }>('SELECT d.service_id, d.id FROM funqa_build_data d JOIN service s ON s.id = d.service_id WHERE s.prefix = $1 AND d.build_no = $2', [접두사, 빌드번호]);
  if (r.rows.length === 0) throw new Error(`${접두사} 빌드 ${빌드번호} 의 빌드 데이터가 없습니다 — 먼저 import-db.ts 로 넣어 주세요`);
  return { serviceId: Number(r.rows[0]!.service_id), buildDataId: Number(r.rows[0]!.id) };
}

/** 빌드 데이터는 빌드마다 한 줄 — 다시 넣으면 새 값으로 덮는다(빌드에서 다시 뽑았을 때) */
export async function 빌드데이터넣기(c: ClientBase, serviceId: number, buildId: number, 빌드번호: string, 값: object, calc: Record<string, unknown>): Promise<number> {
  const r = await c.query<{ id: string }>(
    `INSERT INTO funqa_build_data (service_id, build_id, build_no, build_values, calc) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (service_id, build_no) DO UPDATE SET build_id = EXCLUDED.build_id, build_values = EXCLUDED.build_values, calc = EXCLUDED.calc RETURNING id`,
    [serviceId, buildId, 빌드번호, JSON.stringify(값), JSON.stringify(calc)],
  );
  return Number(r.rows[0]!.id);
}

export interface 맵모델 { map: string; scene: string; name: string; source: 'build' | 'hand'; model: object; grid: object }

/** 같은 모델 · 격자는 한 줄 — 있으면 그 번호. DO UPDATE 는 RETURNING 으로 기존 번호를 받으려는 것이고 값은 그대로다 */
export async function 맵모델넣기(c: ClientBase, serviceId: number, buildDataId: number, m: 맵모델): Promise<number> {
  const r = await c.query<{ id: string }>(
    `INSERT INTO funqa_map_model (service_id, build_data_id, map, scene, name, source, model, grid, hash) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (build_data_id, hash) DO UPDATE SET hash = EXCLUDED.hash RETURNING id`,
    [serviceId, buildDataId, m.map, m.scene, m.name, m.source, JSON.stringify(m.model), JSON.stringify(m.grid), 해시({ model: m.model, grid: m.grid })],
  );
  return Number(r.rows[0]!.id);
}

export async function 작전넣기(c: ClientBase, serviceId: number, 이름: string, 작전: object): Promise<number> {
  const r = await c.query<{ id: string }>(
    `INSERT INTO funqa_plan (service_id, name, plan, hash) VALUES ($1, $2, $3, $4)
     ON CONFLICT (service_id, hash) DO UPDATE SET hash = EXCLUDED.hash RETURNING id`,
    [serviceId, 이름, JSON.stringify(작전), 해시(작전)],
  );
  return Number(r.rows[0]!.id);
}

export interface 실제기록 { kind: 'play' | 'measure'; file: string; scene: string | null; startedAt: Date | null; data: object }

/** 같은 빌드의 같은 파일은 한 줄 — 이미 있으면 건너뛰고 false */
export async function 실제기록넣기(c: ClientBase, serviceId: number, buildId: number, 빌드번호: string, x: 실제기록): Promise<boolean> {
  const r = await c.query(
    `INSERT INTO funqa_real_play (service_id, build_id, build_no, kind, file, scene, started_at, data) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (service_id, build_no, file) DO NOTHING`,
    [serviceId, buildId, 빌드번호, x.kind, x.file, x.scene, x.startedAt, JSON.stringify(x.data)],
  );
  return r.rowCount === 1;
}

/** 손 표본 파일 이름들 → funqa_real_play 번호(같은 순서). 없거나 여러 빌드에 같은 이름이 있으면 멈춘다 — 표본 출처를 짐작하지 않는다 */
export async function 실제기록번호들(c: ClientBase, serviceId: number, 파일들: readonly string[]): Promise<number[]> {
  const r = await c.query<{ id: string; file: string }>('SELECT id, file FROM funqa_real_play WHERE service_id = $1 AND file = ANY($2)', [serviceId, [...파일들]]);
  const 번호 = new Map<string, number[]>();
  for (const x of r.rows) 번호.set(x.file, [...(번호.get(x.file) ?? []), Number(x.id)]);
  const 틀림 = 파일들.filter((f) => 번호.get(f)?.length !== 1);
  if (틀림.length > 0) throw new Error(`손 표본 실제 기록이 DB 에 없거나 여러 빌드에 있습니다 — import-db.ts 로 넣었는지 보세요: ${틀림.join(' · ')}`);
  return 파일들.map((f) => 번호.get(f)![0]!);
}

export interface 묶음 { serviceId: number; command: string; gitCommit: string | null; engineVersion: number; handPlayIds: number[] }

export async function 묶음넣기(c: ClientBase, b: 묶음): Promise<number> {
  const r = await c.query<{ id: string }>(
    'INSERT INTO funqa_sim_batch (service_id, command, git_commit, engine_version, hand_play_ids) VALUES ($1, $2, $3, $4, $5) RETURNING id',
    [b.serviceId, b.command, b.gitCommit, b.engineVersion, b.handPlayIds],
  );
  return Number(r.rows[0]!.id);
}

/** 몬테카를로 회차 한 줄의 값 — 재현 칸(real_play_id · end_diff · sync · actions)은 NULL 이라 넣지 않는다 */
export interface 회차줄 { mapModelId: number; planId: number; team: string[]; hand: object; seed: number; win: boolean; lostWave: string | null; lostAt: number | null; waveHp: number[] }

const 회차칸 = ['service_id', 'batch_id', 'map_model_id', 'plan_id', 'kind', 'team', 'hand', 'seed', 'win', 'lost_wave', 'lost_at', 'wave_hp'] as const;

/** 회차 여러 줄을 한 INSERT 로 — 칸 12 × 줄 수가 Postgres 매개변수 한도(65535)를 넘지 않게 나눠 부른다 */
export function 회차넣기글(serviceId: number, batchId: number, 줄들: readonly 회차줄[]): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  const 행 = 줄들.map((x) => {
    const 시작 = values.length;
    values.push(serviceId, batchId, x.mapModelId, x.planId, 'montecarlo', x.team, JSON.stringify(x.hand), x.seed, x.win, x.lostWave, x.lostAt, x.waveHp);
    return `(${회차칸.map((_, i) => `$${시작 + i + 1}`).join(', ')})`;
  });
  return { text: `INSERT INTO funqa_sim_round (${회차칸.join(', ')}) VALUES ${행.join(', ')}`, values };
}

export async function 회차넣기(c: ClientBase, serviceId: number, batchId: number, 줄들: readonly 회차줄[], 한번에 = 2000): Promise<void> {
  for (let i = 0; i < 줄들.length; i += 한번에) {
    const q = 회차넣기글(serviceId, batchId, 줄들.slice(i, i + 한번에));
    await c.query(q.text, q.values);
  }
}
