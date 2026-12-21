// 호환성 세트를 읽고 쓰고, 자동 선택 재료(전체 화면 목록 · 고를 수 있는 케이스 · 최근 소요)를 모은다 (도메인/호환성 §3.13 · 데이터모델 「호환성 표」)

import { 주소틀 } from '../../../../scripts/authoring-crawl-rules.js';
import { 지나는장면첫화면 } from '../../../../scripts/authoring-game-key.js';
import { 게임기록들 } from '../prd/found.js';
import { db } from '../settings/store.js';
import type { 호환성플랫폼 } from './devices.js';
import type { 화면, 후보 } from './select.js';

export interface 세트디바이스 {
  serial: string;
  model: string;
  name: string;
}

export interface 세트 {
  id: number;
  serviceId: number;
  name: string;
  onePerModel: boolean;
  devices: 세트디바이스[];
  addedCases: string[];
  isActive: boolean;
}

export interface 재료 {
  전체: 화면[];
  fallback: boolean;
  /** 키는 결과의 "지나야 했던 화면" 이다 — 화면 파일 주소 그대로(장소 빼고) */
  후보들: (후보 & { 화면수: number; 키: string[] })[];
}

// 장소 열쇠(zone:Town)를 화면 기록 형태로 — 크롤러가 남긴 장소가 없을 때만 쓴다 (데이터모델 "화면 기록 표의 열쇠 형태")
const 장소열쇠 = (key: string) => `game:World/${key}`;
// 크롤러는 장소를 훑기 시작한 장면 아래 둔다(`game:BossRoom/zone:BossArena`) — 구역 이름으로 맞춘다. 미검증 셈(prd/found.ts)과 같다
const 기록구역 = (url: string): string | undefined => /^game:[^/]+\/(zone:[^/]+)$/.exec(url)?.[1];

// 세트 플랫폼에서 도는 케이스 · 소요 기록의 platform 값. Windows 는 패드(windows-ps5 들)를 뺀 windows 하나다 — 호환성은 입력 장치만 다른 실행을 더 하지 않는다
const 케이스플랫폼 = { android: ['android', 'mobile'], windows: ['windows'] } as const satisfies Record<호환성플랫폼, readonly string[]>;

/**
 * 고를 수 있는 케이스는 그 애플리케이션의 활성 케이스 가운데 세트 플랫폼에서 도는 것이다 — Android 는 android · mobile, Windows 는 windows (§3.13 "Windows(PC 게임)").
 * 게임 시나리오(-GS-)는 호환성 점검에 안 쓰니 뺀다 — 저장할 때도 후보 밖이라 UNKNOWN_CASE 400 이다.
 * 멀티 디바이스 케이스(devices 2)도 뺀다 — 호환성은 디바이스 한 대로 돌아 그 케이스가 든 프로시저는 통째로 못 돈다(실행의 멀티 디바이스 줄과 같다).
 * 보류 케이스는 거르지 않는다 — 값을 안 채운 보류 케이스는 main 에 못 들어간다(K13 `check:tests --no-held`)
 */
export async function 재료읽기(serviceId: number, prefix: string, platform: 호환성플랫폼): Promise<재료> {
  const 행 = await 재료행읽기(serviceId, prefix, platform);
  return 재료셈(행, await 찍힌화면읽기(serviceId, platform, 행.케이스.map((r) => r.tc_id)));
}

// 결정 19 의 연결 규칙(보이는 창만 단서) 전에 받은 PC 실행은 숨긴 창에 붙은 그림(EndingUI · SettingPanel)이 화면 키로 남아 있어 찍힌 부분에서 뺀다.
// 운영 실행 21266 이 시작한 때다. 실행 번호로 두면 신규 설치한 서버(번호가 1부터)의 PC 실행이 모두 빠진다.
// CVR-F3-01 서버 배포 전에 PC 호환성 실행이 더 생기면 그 실행이 시작한 때로 수정한다 (§3.13 "지나는 화면")
export const PC찍힌경계 = '2026-12-08T09:14:10.986Z';

/**
 * 케이스마다 찍힌 부분 — 같은 애플리케이션의 호환성 실행 가운데 그 케이스 줄 하나라도 점검이 완료된 가장 최근 실행에서, 점검이 완료된 그 케이스 줄에 연결된 화면 키의 합.
 * "화면 모름" 은 뺀다. 화면 줄 status · 케이스 Pass 여부는 가리지 않는다(찍힌 그림은 실제로 지난 화면이다). 플랫폼은 애플리케이션 종류로 정해져 애플리케이션이 같으면 같다.
 * 앞선실행을 주면 그보다 앞 실행만 본다 — 결과가 자기 그림을 기대한 화면으로 세면 미점검이 생길 수 없다
 */
export async function 찍힌화면읽기(serviceId: number, platform: 호환성플랫폼, tcIds: readonly string[], 앞선실행?: number): Promise<Map<string, string[]>> {
  if (tcIds.length === 0) return new Map();
  const r = await (await db()).query<{ tc_id: string; keys: string[] }>(
    `WITH latest AS (
       SELECT c.tc_id, max(c.run_id) AS run_id FROM compat_run_case c JOIN test_run t ON t.run_id = c.run_id
        WHERE t.service_id = $1 AND t.kind = 'COMPAT' AND c.tc_id = ANY($2::text[]) AND c.check_state = 'done' AND ($3::timestamptz IS NULL OR t.started_at > $3) AND ($4::bigint IS NULL OR c.run_id < $4)
        GROUP BY c.tc_id
     )
     SELECT c.tc_id, array_agg(DISTINCT s.screen_key ORDER BY s.screen_key) AS keys
       FROM latest l JOIN compat_run_case c ON c.run_id = l.run_id AND c.tc_id = l.tc_id AND c.check_state = 'done'
       JOIN compat_screen s ON s.case_run_id = c.id
      WHERE s.screen_key NOT LIKE 'unknown:%'
      GROUP BY c.tc_id`,
    [serviceId, tcIds, platform === 'windows' ? PC찍힌경계 : null, 앞선실행 ?? null],
  );
  return new Map(r.rows.map((x) => [x.tc_id, x.keys]));
}

/** 자동 선택 재료의 DB 행. 계산은 재료셈이 한다 — 운영 실행을 fixture 로 재현하려고 나눴다 */
export interface 재료행 {
  기록: { url: string; name: string }[];
  빈창: ReadonlySet<string>;
  장면뿌리: ReadonlyMap<string, ReadonlySet<string>>;
  장소: { key: string; name: string }[];
  케이스: { tc_id: string; name: string; proc_id: string | null; proc_name: string | null; proc_seq: number | null }[];
  화면줄: { tc_id: string; screen_url: string | null; name: string | null; open_urls: string[] }[];
  장소줄: { tc_id: string; key: string }[];
}

export async function 재료행읽기(serviceId: number, prefix: string, platform: 호환성플랫폼): Promise<재료행> {
  const pool = await db();
  const [모든기록, 장소, 케이스, { 빈창, 장면뿌리 }] = await Promise.all([
    // 대상 서버 · 상태를 가리지 않고 같은 틀로 모은다. 이름은 빈 것보다 있는 것
    pool.query<{ url: string; name: string }>(
      `SELECT url, max(name) AS name FROM (
         SELECT url, name FROM screen_found WHERE service_id = $1
         UNION ALL SELECT url, name FROM screen_record WHERE service_id = $1
       ) t GROUP BY url ORDER BY url COLLATE "C"`,
      [serviceId],
    ),
    // 배운 것만 있는 구역은 뺀다 — 기획서에 없는 장소가 미커버로 뜬다
    pool.query<{ key: string; name: string }>(
      `SELECT key, name FROM game_element WHERE service_id = $1 AND kind = 'WORLD' AND key LIKE 'zone:%' AND (learned IS NULL OR value IS NOT NULL OR req_ids <> '{}') ORDER BY key COLLATE "C"`,
      [serviceId],
    ),
    pool.query<{ tc_id: string; name: string; proc_id: string | null; proc_name: string | null; proc_seq: number | null }>(
      `SELECT tc_id, name, proc_id, proc_name, proc_seq FROM test_case c
        WHERE is_active AND split_part(tc_id, '-', 1) = $1 AND tc_id !~ '^[^-]+-GS-([A-Z][A-Z0-9]{1,7}-)?[0-9]{3}$' AND platforms ?| $2::text[]
          AND NOT EXISTS (SELECT 1 FROM test_case m WHERE m.is_active AND m.devices IS NOT NULL AND (m.tc_id = c.tc_id OR m.proc_id = c.proc_id))
        ORDER BY tc_id COLLATE "C"`,
      [prefix, 케이스플랫폼[platform]],
    ),
    게임기록들(serviceId),
  ]);
  const 번호들 = 케이스.rows.map((r) => r.tc_id);
  const [화면줄, 장소줄] = await Promise.all([
    pool.query<{ tc_id: string; screen_url: string | null; name: string | null; open_urls: string[] }>(
      'SELECT tc_id, screen_url, name, open_urls FROM case_screen WHERE tc_id = ANY($1::text[]) ORDER BY tc_id, file',
      [번호들],
    ),
    pool.query<{ tc_id: string; key: string }>(
      `SELECT tc_id, key FROM game_element_case WHERE service_id = $1 AND key LIKE 'zone:%' AND tc_id = ANY($2::text[])`,
      [serviceId, 번호들],
    ),
  ]);
  return { 기록: 모든기록.rows, 빈창, 장면뿌리, 장소: 장소.rows, 케이스: 케이스.rows, 화면줄: 화면줄.rows, 장소줄: 장소줄.rows };
}

/**
 * 케이스가 지나는 화면 = 화면 파일 부분 ∪ 찍힌 부분 (§3.13 "지나는 화면" · 결정 18). 자동 선택 · 커버리지 · 결과가 모두 이 값을 쓴다.
 * 틀은 전체 화면 목록과 맞추는 값이라 장소와 `*` 화면 파일이 지나는 장면 첫 화면이 더 든다. 키는 결과의 지나야 했던 화면이라 화면 파일 주소 그대로다.
 * 크롤 키로 넓히면 이번 실행 그림(`*` 키)과 키가 달라 결과에 늘 미점검으로 남는다(§3.13 "비교 키는 화면 파일 주소다")
 */
export function 재료셈(행: 재료행, 찍힌: ReadonlyMap<string, readonly string[]> = new Map()): 재료 {
  // 글자도 버튼도 없는 게임 창은 화면이 아니다. 미검증 화면 집계(prd/found.ts)와 같다
  const 기록 = 행.기록.filter((r) => !행.빈창.has(r.url));
  const 크롤열쇠 = new Set(기록.map((r) => r.url));
  const 키모음 = new Map(행.케이스.map((r) => [r.tc_id, new Set(찍힌.get(r.tc_id))]));
  const 넓힌 = new Map(행.케이스.map((r) => [r.tc_id, new Set<string>()]));
  const 케이스화면이름 = new Map<string, string>();
  for (const r of 행.화면줄) {
    const 키 = 키모음.get(r.tc_id);
    if (키 === undefined) continue;
    for (const 주소 of [r.screen_url, ...r.open_urls]) {
      const 틀 = 주소 === null ? null : 주소틀(주소);
      // 게임 여는 주소는 장면 + 요소 주소라 요소가 든 창을 실제로 열었는지 모른다. 세지 않는다(실행 21266 가이드 Chapter01~07)
      if (틀 === null || (주소 !== r.screen_url && 틀.startsWith('game:'))) continue;
      키.add(틀);
      if (주소 === r.screen_url && r.name !== null && !케이스화면이름.has(틀)) 케이스화면이름.set(틀, r.name);
      // 장면 안 창을 지나면 그 장면 첫 화면도 지난다. 호환성만 이렇게 센다(미검증 화면 집계는 글자 하나로 장면 전체를 커버하지 않는다)
      if (틀.startsWith('game:')) for (const k of 지나는장면첫화면(틀, 크롤열쇠, 행.장면뿌리)) (틀.startsWith('game:*/') ? 넓힌.get(r.tc_id) : 키)?.add(k);
    }
  }
  const 틀모음 = new Map([...키모음].map(([t, s]) => [t, new Set([...s, ...(넓힌.get(t) ?? [])])]));
  // 화면 개수는 장소를 넣기 전에 센다 — 장소는 찍히는 화면이 아니다(찍힌 화면은 창 줄에 든다)
  const 화면수 = new Map([...틀모음].map(([t, s]) => [t, s.size]));
  const 구역기록 = new Map<string, string[]>();
  for (const r of 기록) {
    const 구역 = 기록구역(r.url);
    if (구역 !== undefined) 구역기록.set(구역, [...(구역기록.get(구역) ?? []), r.url]);
  }
  for (const r of 행.장소줄) for (const k of 구역기록.get(r.key) ?? [장소열쇠(r.key)]) 틀모음.get(r.tc_id)?.add(k);

  // 크롤 화면 기록이 없으면 케이스가 아는 화면으로 대신한다 — 미커버 화면은 0 이 된다. 장소는 그대로 더한다
  const fallback = 기록.length === 0;
  const 화면들: 화면[] = fallback
    ? [...new Set([...틀모음.values()].flatMap((s) => [...s]).filter((k) => !k.startsWith('game:World/zone:')))].sort().map((key) => ({ key, name: 케이스화면이름.get(key) ?? key }))
    : 기록.map((r) => ({ key: r.url, name: r.name }));
  const 있는열쇠 = new Set(화면들.map((u) => u.key));
  const 장소들 = 행.장소.filter((r) => !구역기록.has(r.key)).map((r) => ({ key: 장소열쇠(r.key), name: r.name })).filter((u) => !있는열쇠.has(u.key));

  return {
    전체: [...화면들, ...장소들],
    fallback,
    후보들: 행.케이스.map((r) => ({
      tcId: r.tc_id,
      name: r.name,
      틀: [...(틀모음.get(r.tc_id) ?? [])],
      화면수: 화면수.get(r.tc_id) ?? 0,
      키: [...(키모음.get(r.tc_id) ?? [])],
      찍힌: [...(찍힌.get(r.tc_id) ?? [])],
      ...(r.proc_id !== null && { proc: { id: r.proc_id, name: r.proc_name ?? '', seq: r.proc_seq ?? 0 } }),
    })),
  };
}

/** 케이스마다 세트 플랫폼(Android 는 mobile · android, Windows 는 windows)에서 돈 최근 통과 소요 평균(최근 5건). 기록이 없는 케이스는 빠진다 — PC 소요는 폰보다 훨씬 짧아 섞지 않는다 */
export async function 최근소요(tcIds: readonly string[], platform: 호환성플랫폼): Promise<Map<string, number>> {
  if (tcIds.length === 0) return new Map();
  const r = await (await db()).query<{ tc_id: string; avg: string }>(
    `SELECT tc_id, avg(duration_ms) AS avg FROM (
       SELECT tc_id, duration_ms, row_number() OVER (PARTITION BY tc_id ORDER BY started_at DESC) AS n
         FROM run_item WHERE tc_id = ANY($1::text[]) AND platform = ANY($2::text[]) AND status = 'PASS' AND duration_ms > 0
     ) t WHERE n <= 5 GROUP BY tc_id`,
    [tcIds, 케이스플랫폼[platform]],
  );
  return new Map(r.rows.map((x) => [x.tc_id, Number(x.avg)]));
}

interface 세트행 {
  id: string;
  service_id: string;
  name: string;
  one_per_model: boolean;
  devices: 세트디바이스[];
  added_cases: string[];
  is_active: boolean;
}

const 세트로 = (r: 세트행): 세트 => ({
  id: Number(r.id),
  serviceId: Number(r.service_id),
  name: r.name,
  onePerModel: r.one_per_model,
  devices: r.devices,
  addedCases: r.added_cases,
  isActive: r.is_active,
});

const 칸들 = 'id, service_id, name, one_per_model, devices, added_cases, is_active';

export async function 세트목록(serviceId: number): Promise<세트[]> {
  const r = await (await db()).query<세트행>(`SELECT ${칸들} FROM compat_set WHERE service_id = $1 AND is_active ORDER BY id`, [serviceId]);
  return r.rows.map(세트로);
}

/** 치운 세트도 돌려준다 — 404 를 낼지는 부르는 쪽이 정한다 */
export async function 세트하나(id: number): Promise<세트 | null> {
  const r = await (await db()).query<세트행>(`SELECT ${칸들} FROM compat_set WHERE id = $1`, [id]);
  return r.rows[0] === undefined ? null : 세트로(r.rows[0]);
}

export interface 세트몸 {
  name: string;
  onePerModel: boolean;
  devices: 세트디바이스[];
  addedCases: string[];
}

export async function 세트만들기(serviceId: number, 몸: 세트몸, 누가: string): Promise<number> {
  const r = await (await db()).query<{ id: string }>(
    `INSERT INTO compat_set (service_id, name, one_per_model, devices, added_cases, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
    [serviceId, 몸.name, 몸.onePerModel, JSON.stringify(몸.devices), 몸.addedCases, 누가],
  );
  return Number(r.rows[0]?.id);
}

/** 치운 세트는 안 고친다 — 고쳤으면 true */
export async function 세트고치기(id: number, 몸: 세트몸): Promise<boolean> {
  const r = await (await db()).query(
    `UPDATE compat_set SET name = $2, one_per_model = $3, devices = $4, added_cases = $5, updated_at = now() WHERE id = $1 AND is_active`,
    [id, 몸.name, 몸.onePerModel, JSON.stringify(몸.devices), 몸.addedCases],
  );
  return r.rowCount === 1;
}

/** 지우지 않고 치운다 — 지난 실행이 그 세트를 가리킨다. 치웠으면 true */
export async function 세트치우기(id: number): Promise<boolean> {
  const r = await (await db()).query('UPDATE compat_set SET is_active = false, updated_at = now() WHERE id = $1 AND is_active', [id]);
  return r.rowCount === 1;
}
