// 화면 기록을 kept/ 로 내려보낼 때 거르는 규칙 — 옛 서버 기록은 빼고, 같은 프로젝트의 같은 사이트 로그아웃 기록은 빌린 표시를 달아 같이 보낸다 (도메인/작성 §3.6 「화면 기록과 크롤러」 「화면 기록」)

import type { PoolClient } from 'pg';

import type { 화면 } from './screens.js';

/** 주소의 출처(`http://host:port`). 주소가 아니면 null */
export function 출처(주소: string): string | null {
  try {
    const u = new URL(주소);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.origin : null;
  } catch {
    return null;
  }
}

/** 기록 첫 줄 `# <주소>` 의 출처. 앱 · 게임 열쇠(`app:` · `game:`)이거나 첫 줄이 주소가 아니면 null */
export function 기록출처(record: string): string | null {
  const m = /^#\s+(https?:\/\/\S+)/u.exec(record.split('\n', 1)[0] ?? '');
  return m === null ? null : 출처(m[1]!);
}

/** 이 기록은 이 대상 서버의 것이 아니다 — 첫 줄이 다른 출처 주소다(서버 주소를 바꾸기 전 기록). 앱 · 게임 기록은 늘 아니다 */
export const 옛서버기록인가 = (record: string, 지금출처: string | null): boolean => {
  const 그때 = 기록출처(record);
  return 지금출처 !== null && 그때 !== null && 그때 !== 지금출처;
};

/**
 * kept/ 로 내려보낼 화면 — 자기 기록과 같은 프로젝트 다른 서비스의 같은 사이트 기록을 합친다. 옛 서버 기록은 뺀다.
 * 30일 넘은 기록은 내린다 — 크롤러가 「변경」으로 다시 훑고 그 화면에 닿는 케이스를 돌려 본다(안 내리면 「새 화면」이 되어 그 돌려 보기가 빠진다).
 * 다른 서비스 기록은 로그아웃 상태만 받는다 — 로그인 화면에는 그 서비스 테스트 계정의 이름 · 이메일이 들 수 있다. 같은 열쇠는 자기 것이 먼저, 그다음 늦게 훑은 것.
 * 빌린 기록에는 `shared` 를 단다 — 「같음」으로 재사용해도 이 서비스에는 기록이 없어 올리기가 자기 것으로 올린다
 */
export function 보낼화면들(내것: 화면[], 남의것: 화면[], 지금출처: string | null): 화면[] {
  const 고른 = new Map<string, 화면>();
  for (const x of 내것) if (!옛서버기록인가(x.record, 지금출처)) 고른.set(`${x.state} ${x.url}`, x);
  const 빌린것 =
    지금출처 === null
      ? []
      : 남의것.filter((x) => x.state === '로그아웃' && 기록출처(x.record) === 지금출처).sort((a, b) => b.crawledAt.localeCompare(a.crawledAt));
  for (const x of 빌린것) if (!고른.has(`${x.state} ${x.url}`)) 고른.set(`${x.state} ${x.url}`, { ...x, shared: true });
  return [...고른.values()].sort((a, b) => a.state.localeCompare(b.state) || a.url.localeCompare(b.url));
}

const 지울표 = ['screen_record', 'screen_found', 'screen_link'] as const;

/**
 * 그 서비스에서 지금 대상 서버 줄과 안 맞는 낡은 기록을 지운다 — 완전히 못 본 화면을 지우는 「다 봄」과 따로, 크롤 결과와 상관없이 낡았다고 알 수 있는 것만이다.
 * ① 대상 서버 줄이 지워진 서버(env)의 기록 · 찾은 화면 · 화면 연결 ② 이 서버 줄의 기록 가운데 첫 줄 주소가 지금 서버 주소(출처)와 다른 것(서버 주소를 바꾸기 전 기록) 과 그 화면의 연결 · 찾은 화면.
 * 대상 서버 줄이 없는 요청(앱 · 게임 첫 화면 줄이 없는 경우)은 낡았는지 알 수 없어 아무것도 안 한다. 앱 · 게임 열쇠(`app:` · `game:`)는 주소가 아니라 ②에 안 걸린다
 */
export async function 옛기록지우기(손: PoolClient, 서비스: number, env: string): Promise<void> {
  const 줄 = await 손.query<{ base_url: string }>('SELECT base_url FROM service_env WHERE service_id = $1 AND env = $2', [서비스, env]);
  if (줄.rows[0] === undefined) return;
  for (const 표 of 지울표) {
    await 손.query(`DELETE FROM ${표} t WHERE t.service_id = $1 AND NOT EXISTS (SELECT 1 FROM service_env e WHERE e.service_id = t.service_id AND e.env = t.env)`, [서비스]);
  }
  const 지금 = 출처(줄.rows[0].base_url);
  if (지금 === null) return;
  // 출처는 JS URL 로 맞춘다 — SQL 글자 비교는 기본 포트(:80 · :443) · 대문자 호스트를 다른 서버로 봐 지금 서버 기록을 지운다
  const 모두 = await 손.query<{ state: string; url: string; record: string }>('SELECT state, url, record FROM screen_record WHERE service_id = $1 AND env = $2', [서비스, env]);
  const 옛 = 모두.rows.filter((x) => 옛서버기록인가(x.record, 지금));
  if (옛.length === 0) return;
  const 값 = [서비스, env, 옛.map((x) => x.state), 옛.map((x) => x.url)];
  await 손.query(
    `DELETE FROM screen_record r WHERE r.service_id = $1 AND r.env = $2
        AND EXISTS (SELECT 1 FROM unnest($3::text[], $4::text[]) AS o(state, url) WHERE o.state = r.state AND o.url = r.url)`,
    값,
  );
  await 손.query(
    `DELETE FROM screen_link l WHERE l.service_id = $1 AND l.env = $2
        AND EXISTS (SELECT 1 FROM unnest($3::text[], $4::text[]) AS o(state, url) WHERE o.state = l.state AND o.url = l.from_url)`,
    값,
  );
  await 손.query(
    `DELETE FROM screen_found f WHERE f.service_id = $1 AND f.env = $2
        AND EXISTS (SELECT 1 FROM unnest($3::text[], $4::text[]) AS o(state, url) WHERE o.state = f.state AND o.url = f.url)`,
    값,
  );
}
