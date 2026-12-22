// AI 가 낸 구조화 설계 JSON 을 읽고(형식 검사) 정리하고 얼린 파일 글로 바꾸는 순수 함수 — 파일 입출력은 authoring-design-ai-io.ts
//
// 공개 API (이 모듈을 관문 0 · 올리기 판정 · 칸 번호에 잇는 쪽이 쓴다)
//   읽기(원문)                → { 요구, 오류 }              AI 원문 JSON 의 형식 검사
//   정리(요구)                → 요구설계                    같은 설계는 같은 결과로 — 시험 값 맞춤 · 합치기 · 번호 다시 매기기
//   얼린글(설계)              → string                      design.json 한 파일의 바이트(키 차례 고정 · 끝 줄바꿈 하나)
//   얼린설계읽기(원문)        → { 설계, 오류 }              design.json 읽기
//   한도분해(수)              → { 본, 단위 } | null
//   설계검사 · 값단위검사 · 최소기준검사 · 기준물려받기 → authoring-design-ai-check.ts
//   얼린파일경로 · 얼린파일읽기 · 얼린파일쓰기 · 얼리기명령 → authoring-design-ai-io.ts
// 타입 · 거절머리(정본) → authoring-design-ai-types.ts

import { TECHNIQUES, type Technique } from '@platform/kit/types';

import { 두값 } from './authoring-design.js';
import {
  type 거절축, type 결정규칙, type 상태전이, type 설계거절, type 얼린설계, type 얼린요구, type 요구설계, type 커버리지항목, type 항목축, type 한도방향,
  거절머리, 영역금지, 영역형태, 축글자, 축순서,
} from './authoring-design-ai-types.js';

const 접기 = (s: string) => s.replace(/\s+/g, ' ').trim();
const 순서 = new Intl.Collator('en', { numeric: true }).compare;
const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

// 정상 기법은 비워도 된다(동작이 하나뿐인 요구). 경계 축은 늘 경계값 분석이고 오류 추정은 예외 축에만 있다
const 허용기법: Record<항목축, readonly Technique[]> = {
  정상: ['동등 분할', '결정 테이블', '상태 전이'],
  경계: ['경계값 분석'],
  예외: ['동등 분할', '결정 테이블', '상태 전이', '오류 추정'],
};
// 0건 · 1건 경계 항목은 한도 방향이 없다. 「0건이면」처럼 한글이 바로 붙는 글은 값이 아니라 문장이다.
// 0.5초 · 1,000골드 · 0% 는 0건 · 1건이 아니다. 소수점 · 쉼표 · 퍼센트가 붙으면 안 받는다(AFX-F3-01)
export const 영일건 = /^[01](?:\s*(?:건|개|명|회))?(?![\d가-힣A-Za-z.,%])(?!\s*%)/;
// 게임 확률 ② 표를 읽나는 100% · 0% 항목이다. 상한 100% 로 내면 101% 가 생겨서 방향 없이 받는다 (tpx-cases test-design-game.md "확률 규칙 줄")
const 확률끝 = /^(?:0|100)\s*%$/;
// 값이 빈 거절은 그 축 전체다. 오판과 같은 한도(앞 요구사항이 이미 설계)만 축 단위로 뺄 수 있고, 환경 한계는 시험 값마다 적는다.
// 설계 거절 표 줄(authoring-design-check.ts)도 같은 머리 규칙이라 내보낸다
export const 값없이되는머리: ReadonlySet<string> = new Set(['오판', '같은 한도']);
const 값없는거절 = '값이 빈 거절(그 축 전체)은 "오판 —" · "같은 한도 —" 만 쓴다. 시험 값 하나를 빼려면 값에 그 시험 값을 적는다';

// 원문에 쉼표가 있던 수는 쉼표를 넣어 적는다 — 정리를 두 번 해도 한도 수 글이 안 바뀌게
const 쉼표넣기 = (본: string): string => {
  const 자릿수 = 본.split('.')[1]?.length ?? 0;
  return Number(본).toLocaleString('en-US', { minimumFractionDigits: 자릿수, maximumFractionDigits: 자릿수 });
};

/** 한도 수 글(「8자」 · 「50,000원」 · 「2」)을 숫자 부분과 단위로 가른다 — 두값 계산이 이 둘을 받는다 */
export function 한도분해(수: string): { 본: string; 단위: string } | null {
  const m = /^(\d[\d,]*(?:\.\d+)?)\s*(.*)$/.exec(수.trim());
  return m === null ? null : { 본: m[1] ?? '', 단위: m[2] ?? '' };
}

function 글목록(v: unknown, 이름: string, 오류: string[], 앞: string): string[] | undefined {
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v) || v.some((x) => typeof x !== 'string' || 접기(x) === '')) {
    오류.push(`${앞} — ${이름} 은 빈 글이 아닌 글 목록이다`);
    return undefined;
  }
  return (v as string[]).map(접기);
}

function 항목읽기(원: unknown, 요구번호: string, 오류: string[]): 커버리지항목 | null {
  const 틀림 = (번호: string, 이유: string): null => {
    오류.push(`${요구번호} ${번호} — ${이유}`);
    return null;
  };
  if (!객체인가(원)) {
    틀림('?', '항목이 객체가 아니다');
    return null;
  }
  const 번호 = typeof 원['번호'] === 'string' ? 접기(원['번호']) : '';
  const 축 = 원['축'];
  const 값 = typeof 원['값'] === 'string' ? 접기(원['값']) : '';
  if (!축순서.includes(축 as 항목축)) return 틀림(번호 || '?', '축은 정상 · 경계 · 예외 중 하나다');
  const 항축 = 축 as 항목축;
  if (!new RegExp(`^${축글자[항축]}[1-9]\\d*$`).test(번호)) return 틀림(번호 || '?', `번호는 ${축글자[항축]}1 형태다(정상 N · 경계 B · 예외 E)`);
  if (값 === '') return 틀림(번호, '값이 비었다');
  const 기법원 = 원['기법'];
  const 기법 = (기법원 === undefined || 기법원 === null || 기법원 === '' ? undefined : 기법원) as Technique | undefined;
  if (기법 !== undefined && !(TECHNIQUES as readonly unknown[]).includes(기법)) return 틀림(번호, `기법은 ${TECHNIQUES.join(' · ')} 가운데 하나다`);
  const 맞은기법 = 기법 ?? (항축 === '경계' ? '경계값 분석' : undefined);
  if (맞은기법 === undefined ? 항축 !== '정상' : !허용기법[항축].includes(맞은기법)) {
    return 틀림(번호, `${항축} 항목의 기법은 ${항축 === '정상' ? '없음 · ' : ''}${허용기법[항축].join(' · ')} 가운데 하나다`);
  }
  const 항목: 커버리지항목 = { 번호, 축: 항축, ...(맞은기법 === undefined ? {} : { 기법: 맞은기법 }), 값 };
  const 방향 = 원['한도방향'];
  const 대상 = typeof 원['한도대상'] === 'string' ? 접기(원['한도대상']) : '';
  const 수 = typeof 원['한도수'] === 'string' ? 접기(원['한도수']) : '';
  if (방향 !== undefined && 방향 !== null) {
    if (항축 !== '경계') return 틀림(번호, '한도는 경계 항목에만 쓴다');
    if (방향 !== '상한' && 방향 !== '하한') return 틀림(번호, '한도 방향은 상한 · 하한 중 하나다');
    if (대상 === '' || 한도분해(수) === null) return 틀림(번호, '한도 방향이 있으면 한도 대상과 한도 수(숫자로 시작)가 있어야 한다');
    // 상한 100% 는 101% 를 만든다. 없는 확률이라 케이스를 쓸 수 없다(하한 0% 는 두값이 음수를 버려 0% 만 남는다)
    const 분해 = 한도분해(수);
    if (방향 === '상한' && 분해?.단위.trim() === '%' && Number(분해.본.replace(/,/g, '')) === 100) return 틀림(번호, '확률 0% · 100% 는 한도 방향 없이 값에 "0%" · "100%" 로 적는다');
    항목.한도대상 = 대상;
    항목.한도방향 = 방향 as 한도방향;
    항목.한도수 = 수;
  } else if (항축 === '경계' && !영일건.test(값) && !확률끝.test(값)) {
    // ⑥ 경계값 분석 항목은 한도 방향 필수 — 방향이 없어도 되는 것은 0건 · 1건과 확률 0% · 100% 뿐이다
    return 틀림(번호, '경계값 분석 항목은 한도 방향(상한 · 하한)과 한도 대상 · 한도 수가 필요하다(0건 · 1건 항목과 확률 0% · 100% 항목만 없어도 된다)');
  }
  const 어김 = 글목록(원['어긴조건'], '어긴 조건', 오류, `${요구번호} ${번호}`);
  if (어김 !== undefined) {
    if (항축 !== '예외' || (맞은기법 !== '동등 분할' && 맞은기법 !== '상태 전이')) return 틀림(번호, '어긴 조건은 동등 분할 · 상태 전이의 예외 항목에만 쓴다');
    항목.어긴조건 = 어김;
  }
  return 항목;
}

function 거절읽기(원: unknown, 요구번호: string, 오류: string[]): 설계거절 | null {
  const 틀림 = (이유: string): null => {
    오류.push(`${요구번호} 거절 — ${이유}`);
    return null;
  };
  if (!객체인가(원)) return 틀림('거절이 객체가 아니다');
  const [축, 값, 이유] = [원['축'], typeof 원['값'] === 'string' ? 접기(원['값']) : '', typeof 원['이유'] === 'string' ? 접기(원['이유']) : ''];
  if (축 !== '경계' && 축 !== '예외') return 틀림('축은 경계 · 예외 중 하나다');
  const 머리 = 거절머리.find((h) => new RegExp(`^${h} —\\s*\\S`).test(이유));
  if (머리 === undefined) return 틀림(`이유 「${이유}」 는 「${거절머리.join(' · ')}」 가운데 하나로 시작하고 「<머리> — <이유>」 형태다`);
  if (값 === '' && !값없이되는머리.has(머리)) return 틀림(값없는거절);
  return { 축: 축 as 거절축, 값, 이유 };
}

/** AI 원문 → 요구 목록. 모양 · 번호 · 기법 · 한도 · 어긴 조건 하나(③) · 결정 테이블 조건 둘 이상(⑤) · 0건에 1건(④)을 여기서 본다. 오류가 하나라도 있으면 쓰지 않는다 */
export function 읽기(원문: unknown): { 요구: 요구설계[]; 오류: string[] } {
  const 오류: string[] = [];
  const 빈목록 = (글: string): never[] => {
    오류.push(글);
    return [];
  };
  const 목록 = 객체인가(원문) ? 원문['요구'] : undefined;
  if (!Array.isArray(목록)) return { 요구: [], 오류: ['최상위는 {"요구": [...]} 형태다'] };
  const 요구들: 요구설계[] = [];
  const 본 = new Set<string>();
  for (const 원 of 목록) {
    if (!객체인가(원) || typeof 원['번호'] !== 'string' || 접기(원['번호']) === '') {
      오류.push('요구에 번호가 없다');
      continue;
    }
    const 번호 = 접기(원['번호']);
    if (본.has(번호)) 오류.push(`${번호} — 요구 번호가 겹친다`);
    본.add(번호);
    const 영역 = typeof 원['영역'] === 'string' && 원['영역'] !== '' ? 원['영역'] : undefined;
    if (영역 !== undefined && (!영역형태.test(영역) || (영역금지 as readonly string[]).includes(영역))) 오류.push(`${번호} — 영역 「${영역}」 은 영문 대문자 · 숫자 2~8자이고 ${영역금지.join(' · ')} 는 못 쓴다`);
    const 항목: 커버리지항목[] = [];
    const 번호들 = new Set<string>();
    for (const 항 of Array.isArray(원['항목']) ? 원['항목'] : (오류.push(`${번호} — 항목 목록이 없다`), [])) {
      const 읽은 = 항목읽기(항, 번호, 오류);
      if (읽은 === null) continue;
      if (번호들.has(읽은.번호)) 오류.push(`${번호} ${읽은.번호} — 항목 번호가 요구 안에서 겹친다`);
      번호들.add(읽은.번호);
      항목.push(읽은);
    }
    const 거절 = (Array.isArray(원['거절']) ? 원['거절'] : []).flatMap((x) => 거절읽기(x, 번호, 오류) ?? []);
    const 조건 = 글목록(원['조건'], '조건', 오류, 번호);
    const 상태 = 글목록(원['상태'], '상태', 오류, 번호);
    const 규칙 = (Array.isArray(원['규칙']) ? 원['규칙'] : []).flatMap((r): 결정규칙[] => {
      const 값 = 객체인가(r) ? 글목록(r['값'], '규칙 값', 오류, 번호) : undefined;
      const 결과 = 객체인가(r) && typeof r['결과'] === 'string' ? 접기(r['결과']) : '';
      if (값 === undefined || 결과 === '') return 빈목록(`${번호} — 규칙은 {값: 조건마다 하나, 결과} 형태다`);
      return [{ 값, 결과 }];
    });
    const 전이 = (Array.isArray(원['전이']) ? 원['전이'] : []).flatMap((t): 상태전이[] => {
      const [출발, 도착] = 글칸들(t, ['출발', '도착']);
      if (출발 === '' || 도착 === '' || !객체인가(t) || typeof t['허용'] !== 'boolean') return 빈목록(`${번호} — 전이는 {출발, 도착, 허용(true · false)} 형태다`);
      return [{ 출발, 도착, 허용: t['허용'] }];
    });
    // ⑤ 결정 테이블은 조건이 둘 이상일 때만 — 조건 하나짜리는 동등 분할이다.
    // 조건 목록을 아예 안 실었으면 기법을 바꾸라고 안내하지 않는다 — 조건 둘짜리 표를 동등 분할로 바꾸게 이끈다(AFX-F3-01)
    // 결정 테이블을 안 쓰는 요구사항의 빈 조건 목록은 그냥 둔다
    const 결정쓰임 = 규칙.length > 0 || 항목.some((h) => h.기법 === '결정 테이블');
    if ((조건?.length ?? 0) === 0 && 결정쓰임) {
      오류.push(`${번호} — 결정 테이블 항목을 쓰면 조건 목록("조건": ["동의", "인증"] 처럼 둘 이상)을 같이 싣는다`);
    } else if (조건?.length === 1) {
      오류.push(`${번호} — 결정 테이블은 조건이 둘 이상일 때만 쓴다(조건 하나짜리는 동등 분할이다)`);
    }
    for (const r of 규칙) if (r.값.length !== (조건?.length ?? 0)) 오류.push(`${번호} — 규칙 값은 조건 수(${String(조건?.length ?? 0)})만큼 있어야 한다`);
    if (항목.some((h) => h.기법 === '상태 전이') && ((상태?.length ?? 0) < 2 || 전이.length === 0)) 오류.push(`${번호} — 상태 전이 항목이 있으면 상태 목록(둘 이상)과 전이 목록을 같이 싣는다`);
    for (const t of 전이) if (!상태?.includes(t.출발) || !상태.includes(t.도착)) 오류.push(`${번호} — 전이 「${t.출발} → ${t.도착}」 의 상태가 상태 목록에 없다`);
    요구들.push({ 번호, ...(영역 === undefined ? {} : { 영역 }), 항목, ...(조건 === undefined ? {} : { 조건 }), ...(규칙.length > 0 ? { 규칙 } : {}), ...(상태 === undefined ? {} : { 상태 }), ...(전이.length > 0 ? { 전이 } : {}), 거절 });
  }
  return { 요구: 요구들, 오류 };
}

function 글칸들(v: unknown, 키들: string[]): string[] {
  return 키들.map((k) => (객체인가(v) && typeof v[k] === 'string' ? 접기(v[k]) : ''));
}

type 정렬값 = (string | number)[];
function 비교(a: 정렬값, b: 정렬값): number {
  for (let i = 0; i < a.length; i++) {
    const [x, y] = [a[i] ?? '', b[i] ?? ''];
    if (x === y) continue;
    return typeof x === 'number' && typeof y === 'number' ? x - y : x < y ? -1 : 1;
  }
  return 0;
}
const 유일정렬 = <T>(목록: T[], 키: (x: T) => 정렬값): T[] => {
  const 본 = new Map(목록.map((x) => [JSON.stringify(키(x)), x]));
  return [...본.values()].sort((a, b) => 비교(키(a), 키(b)));
};

/** 같은 설계는 같은 결과로 — 경계값 분석은 한도 방향과 수로 시험 값을 다시 맞추고(하한 N−1 · N, 상한 N · N+1), 같은 항목을 합치고, 값을 적은 거절이 가리키는 항목을 빼고, 값을 정렬하고, 번호를 축별로 다시 매긴다 */
export function 정리(요구: 요구설계): 요구설계 {
  type 임시 = Omit<커버리지항목, '번호'> & { 순번: number };
  const 모음: 임시[] = [];
  const 한도들 = new Map<string, { 대상: string; 방향: 한도방향; 본: string; 단위: string; 쉼표: boolean }>();
  for (const { 번호: _번호, ...항 } of 요구.항목) {
    const 분해 = 항.한도방향 === undefined ? null : 한도분해(항.한도수 ?? '');
    if (항.한도방향 === undefined || 분해 === null) {
      모음.push({ ...항, 값: 접기(항.값), 순번: 0 });
      continue;
    }
    const 본 = 분해.본.replace(/,/g, '');
    const 열쇠 = [항.한도대상 ?? '', 항.한도방향, 본, 분해.단위].join('|');
    const 앞 = 한도들.get(열쇠);
    한도들.set(열쇠, { 대상: 접기(항.한도대상 ?? ''), 방향: 항.한도방향, 본, 단위: 분해.단위, 쉼표: (앞?.쉼표 ?? false) || /\d,\d/.test(분해.본) });
  }
  for (const h of 한도들.values()) {
    두값(h.본, h.방향 === '하한', h.쉼표, h.단위).forEach((값, 순번) =>
      모음.push({ 축: '경계', 기법: '경계값 분석', 값, 한도대상: h.대상, 한도방향: h.방향, 한도수: `${h.쉼표 ? 쉼표넣기(h.본) : h.본}${h.단위}`, 순번 }));
  }
  const 합침 = new Map<string, 임시>();
  for (const h of 모음) {
    const 어김 = h.어긴조건 === undefined ? undefined : [...new Set(h.어긴조건.map(접기))].sort();
    const 열쇠 = [h.축, h.기법 ?? '', h.값, h.한도대상 ?? '', h.한도방향 ?? '', h.한도수 ?? ''].join('\u0000');
    const 앞 = 합침.get(열쇠);
    const 합친 = 앞?.어긴조건 === undefined && 어김 === undefined ? undefined : [...new Set([...(앞?.어긴조건 ?? []), ...(어김 ?? [])])].sort();
    합침.set(열쇠, { ...h, ...(합친 === undefined ? {} : { 어긴조건: 합친 }) });
  }
  const 수 = (h: 임시) => Number((한도분해(h.한도수 ?? '')?.본 ?? '-1').replace(/,/g, ''));
  // 거절은 항목 단위다. 값을 적은 거절은 같은 축 · 같은 값의 항목을 뺀다. 상한 20초에서 21초만 환경 한계로 빼면 20초 항목은 남는다(AFX-F3-01 D5).
  // ponytail: 한도 대상은 안 본다. 한 요구에 두 한도가 같은 시험 값을 만들면 둘 다 빠진다. 드물어서 거절에 한도대상을 더하는 것은 실제로 나올 때 한다
  const 뺀값 = new Set(요구.거절.filter((r) => 접기(r.값) !== '').map((r) => `${r.축}\u0000${접기(r.값)}`));
  const 정렬 = [...합침.values()].filter((h) => !뺀값.has(`${h.축}\u0000${h.값}`)).sort((a, b) =>
    비교([축순서.indexOf(a.축), a.한도대상 ?? '', 수(a), a.한도방향 ?? '', a.순번, a.기법 ?? '', a.값], [축순서.indexOf(b.축), b.한도대상 ?? '', 수(b), b.한도방향 ?? '', b.순번, b.기법 ?? '', b.값]));
  const 차례: Record<항목축, number> = { 정상: 0, 경계: 0, 예외: 0 };
  const 항목 = 정렬.map(({ 순번: _순번, ...h }): 커버리지항목 => ({
    번호: `${축글자[h.축]}${String(++차례[h.축])}`, 축: h.축, ...(h.기법 === undefined ? {} : { 기법: h.기법 }), 값: h.값,
    ...(h.한도대상 === undefined ? {} : { 한도대상: h.한도대상, 한도방향: h.한도방향, 한도수: h.한도수 }), ...(h.어긴조건 === undefined ? {} : { 어긴조건: h.어긴조건 }),
  }));
  // 조건은 이름 차례로 세우고 규칙 값도 같은 차례로 옮긴다 — 열 순서를 다르게 적어도 같은 설계다
  const 조건차례 = (요구.조건 ?? []).map((c, i) => [c, i] as const).sort((a, b) => 비교([a[0]], [b[0]]));
  const 규칙 = 유일정렬(
    (요구.규칙 ?? []).map((r) => ({ 값: 조건차례.map(([, i]) => 접기(r.값[i] ?? '')), 결과: 접기(r.결과) })),
    (r) => [...r.값, r.결과],
  );
  const 상태 = [...new Set((요구.상태 ?? []).map(접기))].sort();
  const 전이 = 유일정렬((요구.전이 ?? []).map((t) => ({ 출발: 접기(t.출발), 도착: 접기(t.도착), 허용: t.허용 })), (t) => [t.출발, t.도착, t.허용 ? 1 : 0]);
  const 거절 = 유일정렬(요구.거절.map((r) => ({ 축: r.축, 값: 접기(r.값), 이유: 접기(r.이유) })), (r) => [r.축, r.값, r.이유]);
  return {
    번호: 요구.번호, ...(요구.영역 === undefined ? {} : { 영역: 요구.영역 }), 항목,
    ...(조건차례.length > 0 ? { 조건: 조건차례.map(([c]) => 접기(c)) } : {}), ...(규칙.length > 0 ? { 규칙 } : {}),
    ...(상태.length > 0 ? { 상태 } : {}), ...(전이.length > 0 ? { 전이 } : {}), 거절,
  };
}

/** 얼린 파일 한 개의 글 — 요구 번호 차례로 세우고 키 차례를 고정해 같은 설계면 같은 바이트가 나온다 */
export function 얼린글(설계: 얼린설계): string {
  const 줄 = 설계.요구.map((r): 얼린요구 => {
    const { 번호, ...나머지 } = 정리(r);
    return { 번호, 지문: r.지문, ...나머지 };
  });
  return `${JSON.stringify({ 요구: 줄.sort((a, b) => 순서(a.번호, b.번호)) }, null, 2)}\n`;
}

/** design.json 읽기 — 형식은 AI 원문과 같고 요구마다 지문이 더 있다. 못 읽으면 오류 */
export function 얼린설계읽기(원문: unknown): { 설계: 얼린설계; 오류: string[] } {
  const { 요구, 오류 } = 읽기(원문);
  const 원 = 요구원본들(원문);
  return {
    설계: { 요구: 요구.map((r) => ({ ...r, 지문: String(원.find((x) => x['번호'] === r.번호)?.['지문'] ?? '') })) },
    오류: [...오류, ...요구.filter((r) => !원.some((x) => x['번호'] === r.번호 && typeof x['지문'] === 'string' && x['지문'] !== '')).map((r) => `${r.번호} — 지문이 없다`)],
  };
}
const 요구원본들 = (원문: unknown): Record<string, unknown>[] => (객체인가(원문) && Array.isArray(원문['요구']) ? 원문['요구'].filter(객체인가) : []);

export { 순서 as 요구번호순서 };
