// fun QA 싱크 — 지금까지 파일로만 있던 빌드 데이터 · 맵 모델 · 실제 기록 · 작전을 운영 DB(funqa_*)에 처음 한 번 옮겨 넣는다(FQS-F2-05)
// 몬테카를로 결과(montecarlo-1p · multi JSON)는 집계만 있어 옮기지 않는다 — 같은 씨앗으로 montecarlo.ts --db 를 다시 실행하면 회차까지 들어간다.
// 다시 실행해도 된다: 같은 파일 · 같은 작전 · 같은 모델은 한 줄로 남고 빌드 데이터는 새 값으로 덮는다
// 실행: DATABASE_URL=… npx tsx scripts/funqa-sync/import-db.ts --build 2.1.3-sdk0.20 [--service CAT] [--from ~/.claude/plans/funqa-sync95]
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';
import { 장면격자 } from '../../tests/cat/helpers/grid.helper.js';
import { 맵들 } from './build-stages.js';
import { type 실제기록, 맵모델넣기, 빌드데이터넣기, 빌드찾기, 실제기록넣기, 작전넣기 } from './db.js';

const 읽기 = (p: string): Record<string, unknown> => JSON.parse(readFileSync(p, 'utf8')) as Record<string, unknown>;
const 목록 = (폴더: string, 무늬: RegExp): string[] => readdirSync(폴더).filter((f) => 무늬.test(f)).sort().map((f) => join(폴더, f));

/** 실제 기록 파일 한 개를 표 한 줄 값으로 — 장면은 기록의 맵, 없으면 손 표본 파일이 붙여 둔 장면, 그래도 없으면 NULL(짐작하지 않는다) */
export function 실제기록값(파일: string, kind: 실제기록['kind'], data: Record<string, unknown>, 표본장면: ReadonlyMap<string, string>): 실제기록 {
  const file = basename(파일);
  const 맵 = data['맵'] as { 장면?: string } | undefined;
  const 시작 = data['시작'];
  return { kind, file, scene: 맵?.장면 ?? 표본장면.get(file) ?? null, startedAt: typeof 시작 === 'number' ? new Date(시작) : null, data };
}

async function 실행(): Promise<void> {
  const { values: v } = parseArgs({ options: { build: { type: 'string' }, service: { type: 'string', default: 'CAT' }, from: { type: 'string', default: join(homedir(), '.claude/plans/funqa-sync95') } } });
  if (v.build === undefined) throw new Error('--build <빌드 번호> 가 필요합니다 — 빌드 데이터를 뽑은 빌드');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL 이 필요합니다');
  const 자료 = join(dirname(fileURLToPath(import.meta.url)), 'data');
  const 원본 = v.from;
  const 표본장면 = new Map((읽기(join(자료, 'hand-samples.json'))['판들'] as { 파일: string; 장면: string }[]).map((p) => [p.파일, p.장면]));

  const c = new Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  try {
    await c.query('BEGIN');
    const { serviceId, buildId } = await 빌드찾기(c, v.service, v.build);
    // 1. 빌드 데이터 — 빌드에서 뽑은 값 전체 + 맵 계산 재료(calc 10개 · 심기 금지 충돌체 · 쉬는 시간 · 적 종류)
    const calc: Record<string, unknown> = {};
    for (const p of 목록(join(자료, 'stages/calc'), /\.json$/)) calc[`calc/${basename(p)}`] = 읽기(p);
    for (const f of ['plant-blocking.json', 'break-times.json', 'monster-types.json']) calc[f] = 읽기(join(자료, 'stages', f));
    const buildDataId = await 빌드데이터넣기(c, serviceId, buildId, v.build, 읽기(join(원본, 'data/build.json')), calc);
    // 2. 맵 모델 — 빌드에서 만든 맵 10개 + 손으로 수정한 1스테이지 모델(실제 플레이가 이것을 썼다 · 맵 정보가 없으면 real.ts 처럼 1스테이지)
    let 모델수 = 0;
    for (const [파일, 장면] of 맵들) {
      await 맵모델넣기(c, serviceId, buildDataId, { map: 파일, scene: 장면, name: `${파일}_lumi`, source: 'build', model: 읽기(join(자료, `stages/${파일}_lumi.json`)), grid: 장면격자[장면]! });
      모델수 += 1;
    }
    const 손모델 = 읽기(join(자료, 'rules_code2_lumi.json'));
    const 손맵 = 맵들.find(([, 장면]) => 장면 === ((손모델['모델'] as { 맵?: { 장면: string } }).맵?.장면 ?? 'BossRoom3'))!;
    await 맵모델넣기(c, serviceId, buildDataId, { map: 손맵[0], scene: 손맵[1], name: 'rules_code2_lumi', source: 'hand', model: 손모델, grid: 장면격자[손맵[1]]! });
    모델수 += 1;
    // 3. 실제 기록 — 플레이(fast/real-out*) · 측정(measure/out · fast/melee-out*). 파일에 빌드 번호가 없어 --build 로 준 빌드로 적는다(명세 공통/4 같은 절)
    const 기록들: [string, 실제기록['kind']][] = [
      ...목록(join(원본, 'fast'), /^real-out.*\.json$/).map((p): [string, 실제기록['kind']] => [p, 'play']),
      ...목록(join(원본, 'measure/out'), /\.json$/).map((p): [string, 실제기록['kind']] => [p, 'measure']),
      ...목록(join(원본, 'fast'), /^melee-out.*\.json$/).map((p): [string, 실제기록['kind']] => [p, 'measure']),
    ];
    let 새기록 = 0;
    for (const [p, kind] of 기록들) if (await 실제기록넣기(c, serviceId, buildId, v.build, 실제기록값(p, kind, 읽기(p), 표본장면))) 새기록 += 1;
    // 4. 작전 — 저장소 data/ 와 원본 data/ 의 best_*.json. 같은 작전은 한 줄
    const 작전들 = [...목록(자료, /^best_.*\.json$/), ...목록(join(원본, 'data'), /^best.*\.json$/)];
    const 작전번호 = new Set<number>();
    for (const p of 작전들) 작전번호.add(await 작전넣기(c, serviceId, basename(p, '.json'), 읽기(p)));
    await c.query('COMMIT');
    console.log(`빌드 데이터 ${buildDataId} · 맵 모델 ${모델수}건 · 실제 기록 ${기록들.length}건 중 신규 ${새기록}건 · 작전 파일 ${작전들.length}건 → ${작전번호.size}줄`);
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    await c.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await 실행();
