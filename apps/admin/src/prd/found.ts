// 「PRD 에 없는 화면」 셈 — 찾은 화면 가운데 지도로 닿지 않는 틀 (도메인/작성 §3.6 「★ 결정 목록」 ③ 미검증 화면)

import { 주소틀, 틀덮나 } from '../../../../scripts/authoring-crawl-rules.js';
import { 빈창인가, 장면뿌리들 } from '../../../../scripts/authoring-game-key.js';
import { db } from '../settings/store.js';

/**
 * 게임 창 기록 본문으로 가르는 것. 화면이 아닌 빈 창과 장면 첫 화면(`game:<장면>`)의 뿌리 오브젝트다 (작성-결정 §3.6 "세는 방식").
 * ponytail: 부를 때마다 게임 창 기록 본문을 다 읽는다(창 수백 건 · 건당 수 KB). 느려지면 저장할 때 빈 창 · 뿌리를 칸으로 남긴다.
 * 같은 열쇠의 기록이 대상 서버 · 상태마다 있으면 하나라도 본문이 있을 때 화면이다. 장면 첫 화면 · 장소(`zone:`)는 빈 창으로 안 본다
 */
export async function 게임기록들(서비스: number): Promise<{ 빈창: Set<string>; 장면뿌리: Map<string, Set<string>> }> {
  const r = await (await db()).query<{ url: string; record: string }>(`SELECT url, record FROM screen_record WHERE service_id = $1 AND url LIKE 'game:%'`, [서비스]);
  const 빈것 = new Set<string>();
  const 찬것 = new Set<string>();
  const 장면뿌리 = new Map<string, Set<string>>();
  for (const x of r.rows) {
    if (!x.url.includes('/')) 장면뿌리.set(x.url, new Set([...(장면뿌리.get(x.url) ?? []), ...장면뿌리들(x.record)]));
    else if (!/\/zone:/.test(x.url)) (빈창인가(x.record) ? 빈것 : 찬것).add(x.url);
  }
  return { 빈창: new Set([...빈것].filter((u) => !찬것.has(u))), 장면뿌리 };
}

export interface 없는화면 {
  state: string;
  url: string;
  name: string;
}

export interface 찾은화면셈 {
  uncoveredScreens: 없는화면[];
  /** 결정 목록에서 [제외]한 화면 — 셈에서 빼고 되돌리기 목록에 보인다. 이름은 찾은 화면에 남아 있을 때만 (§3.6 「제외한 화면」) */
  skippedScreens: { url: string; name: string }[];
  /** 찾은 화면 기록이 하나라도 있나 — 없으면 uncoveredScreens 가 비어도 「다 덮음」이 아니라 「기록 없음」이다 */
  recorded: boolean;
}

/**
 * 그 애플리케이션의 활성 케이스 → 지도 ② 화면 주소 · 여는 주소를 크롤러 같은 틀로 바꾼 것에 닿지 않는 찾은 화면(`틀닿나` — 인자 없는 주소는 인자 붙은 틀도 덮는다).
 * 요구 번호는 안 본다 — 「테스트가 확인하지 않은 화면」이라 요구 없는 케이스가 들르는 화면도 확인한 화면이다(예전에는 현재 버전 → 지도 ① 로 셌다 · 작성 §3.6 「세는 방식」).
 * 상태(로그아웃 · 로그인:<역할>)는 안 가른다 — 화면 파일은 상태를 모른다
 */
export async function 찾은화면셈(서비스: number): Promise<찾은화면셈> {
  const pool = await db();
  const [찾음, 틀들, 뺌, 장소, { 빈창 }] = await Promise.all([
    // 대상 서버는 합친다 — 화면 파일은 서버를 모른다. 이름은 빈 것보다 있는 것 (PRD-F9-29)
    pool.query<{ state: string; url: string; name: string }>(
      `SELECT state, url, max(name) AS name FROM screen_found WHERE service_id = $1
        GROUP BY state, url ORDER BY state COLLATE "C", url COLLATE "C"`,
      [서비스],
    ),
    // 지도 ② 에는 서비스 칸이 없어 tcId 접두사로 가른다(`XPD-` — 접두사 뒤 하이픈까지라 `XPDB-` 는 안 걸린다)
    pool.query<{ screen_url: string }>(
      `SELECT DISTINCT u.url AS screen_url
         FROM service s
         JOIN case_screen cs ON cs.tc_id LIKE s.prefix || '-%'
         JOIN test_case t ON t.tc_id = cs.tc_id AND t.is_active
         CROSS JOIN LATERAL unnest(cs.open_urls || cs.screen_url) AS u(url)
        WHERE s.id = $1 AND u.url IS NOT NULL`,
      [서비스],
    ),
    pool.query<{ skip_screens: string[] }>('SELECT skip_screens FROM service WHERE id = $1', [서비스]),
    // 게임 장소 — 케이스는 순간이동 도우미로 가고 도우미는 지도 ② 에 안 넣는다. 들르는 장소는 케이스 선언 elements 에 있다 (작성 §3.6 「세는 방식」)
    pool.query<{ zone: string }>(
      `SELECT DISTINCT e AS zone
         FROM service s
         JOIN test_case t ON t.tc_id LIKE s.prefix || '-%' AND t.is_active
         CROSS JOIN LATERAL unnest(t.elements) AS e
        WHERE s.id = $1 AND e LIKE 'zone:%'`,
      [서비스],
    ),
    게임기록들(서비스),
  ]);
  const 뺀것 = 뺌.rows[0]?.skip_screens ?? [];
  const 이름 = new Map(찾음.rows.map((x) => [x.url, x.name]));
  const 닿는틀 = new Set(틀들.rows.map((x) => 주소틀(x.screen_url)).filter((x): x is string => x !== null));
  const 들른장소 = new Set(장소.rows.map((x) => x.zone));
  // 장면은 안 따진다 — 같은 구역이 훑기 시작한 장면마다 다른 줄로 찍힌다
  const 장소덮음 = (url: string) => 들른장소.has(/^game:[^/]+\/(zone:[^/]+)$/.exec(url)?.[1] ?? '');
  return {
    uncoveredScreens: 찾음.rows.filter((x) => !빈창.has(x.url) && !틀덮나(x.url, 닿는틀) && !장소덮음(x.url) && !뺀것.includes(x.url)),
    skippedScreens: 뺀것.map((url) => ({ url, name: 이름.get(url) ?? '' })),
    recorded: 찾음.rows.length > 0,
  };
}

/** 제외 목록 상한 — 한 애플리케이션의 찾은 화면보다 넉넉하다. 넘으면 사람이 무엇을 뺐는지 못 본다 */
export const 제외화면상한 = 500;

/**
 * [제외] · [되돌리기] — 결정 목록 「테스트가 확인하지 않은 화면」(§3.6 「제외한 화면」). 빼는 것은 찾은 화면에 있는 틀만,
 * 되돌리기는 목록에 있으면 뺀다. 같은 틀을 두 번 빼도 한 줄이다
 */
export async function 화면제외바꾸기(서비스: number, url: string, skip: boolean): Promise<'OK' | 'BAD_SCREEN' | 'TOO_MANY'> {
  const pool = await db();
  if (!skip) {
    await pool.query('UPDATE service SET skip_screens = array_remove(skip_screens, $2) WHERE id = $1', [서비스, url]);
    return 'OK';
  }
  const 있나 = await pool.query('SELECT 1 FROM screen_found WHERE service_id = $1 AND url = $2 LIMIT 1', [서비스, url]);
  if (있나.rowCount === 0) return 'BAD_SCREEN';
  const r = await pool.query(
    `UPDATE service SET skip_screens = CASE WHEN $2 = ANY(skip_screens) THEN skip_screens ELSE array_append(skip_screens, $2) END
      WHERE id = $1 AND ($2 = ANY(skip_screens) OR cardinality(skip_screens) < $3)`,
    [서비스, url, 제외화면상한],
  );
  return r.rowCount === 0 ? 'TOO_MANY' : 'OK';
}
