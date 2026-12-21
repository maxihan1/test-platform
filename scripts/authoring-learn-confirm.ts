// 게임 지도 「확인」 줄의 대봄 — 판 기록 · 값 파일로 값을 대조하고 본 횟수를 센다. 정적 줄은 값 파일 한 번이 둘 · 동작 줄은 조건이 다른 두 판 · 돌려준 값만으로는 확인 못 줌 · 곳마다 판 기록 가르기 (도메인/작성 §3.6 「지도 확인 기준」 · 도메인/게임 §3.10 「지도 검증」)
// authoring-learn-check 가 300줄을 넘어 떼어 냈다(AIM-F6-01)
import { 요소종류 } from '../apps/admin/src/prd/gameKinds.js';
import { type 값자리, type 판기록, 값찾기, 같나, 랜덤형태, 수로 } from './authoring-learn-check.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 수인가 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 자리형태 = (v: unknown): v is { 주소: string; 칸?: string } => 글인가(객체(v).주소) && (객체(v).칸 === undefined || 글인가(객체(v).칸));

/** 정해진 값을 기계가 한 번 정확히 읽은 값 파일은 두 번 본 것으로 센다 — 고정 문턱(2)은 채우고 랜덤 문턱(10)은 못 채운다. 「두 번 본다」는 동작을 볼 때의 규칙이다(2026-11-29 사용자).
 * 정적 줄에만 쓴다 — 동작 줄(RULE · CALC …)에서는 값 파일도 한 번이다(2026-11-30 사용자 「고정 값만 한 번 유지」 · 작성-앱-배우기.md §3.6 「지도 확인 기준」 1 · 2) */
const 값파일무게 = 2;
const 무게 = (들: readonly 판기록[], 정적: boolean): number => 들.reduce((n, r) => n + (r.값파일 !== undefined && 정적 ? 값파일무게 : 1), 0);

/** 정적 줄의 기본 종류 — 값 파일 · 데이터 표에 박힌 수치를 옮긴 줄. 게임이 만든 종류(식물 · 악마 같은 대상 표)도 정적으로 본다. 나머지 기본 종류는 동작 줄이다 */
const 정적기본종류: ReadonlySet<string> = new Set(['DATA', 'WORLD']);
export const 정적종류인가 = (종류: string): boolean => 정적기본종류.has(종류) || !Object.hasOwn(요소종류, 종류);

/** 대봄을 보는 법 — 줄 종류(정적인가) · 랜덤(같은 조건을 되풀이한 판이 표본이다) · 곳(대봄.곳 이 있으면 그 곳에서 한 판 기록만 고른다 — 곳가르기) */
export interface 볼법 { 종류: string; 랜덤?: boolean; 곳?: (r: 판기록, 곳: string) => boolean }

type 곳줄 = { key: string; kind: string; learned: { data?: unknown; shape?: string } | null };
/**
 * 판 기록이 그 곳(STAGE 열쇠)에서 한 판인가 — 계획(TRIAL)으로 한 판은 계획의 data.곳, 계획 없이 부른 판은 그 곳 장면(data.장면)을 불렀나.
 * 맵마다 웨이브 수 · 적이 달라 판 기록 전부에 「늘」을 대면 둘째 맵부터의 규칙은 첫째 맵 판에 걸려 확인이 될 수 없었다(2026-11-30 CGP 맵 2~10 규칙 0줄)
 */
export function 곳가르기(줄들: readonly 곳줄[]): (r: 판기록, 곳: string) => boolean {
  const 칸들 = new Map(줄들.filter((x) => x.learned !== null).map((x) => [x.key, 객체(x.learned!.data)]));
  // 배우기 계획은 data.곳 을 안 적어도 된다(게임플레이만 요구) — 곳이 없는 계획 · 계획 없이 부른 판은 그 곳 장면을 불렀나로 가른다
  return (r, 곳) => {
    const 계획곳 = r.값기록 === undefined ? undefined : 칸들.get(r.값기록.계획)?.곳;
    if (글인가(계획곳)) return 계획곳 === 곳;
    const 장면 = 칸들.get(곳)?.장면;
    return 글인가(장면) && (r.장면들 ?? []).includes(장면);
  };
}
/** 지도 줄 하나의 볼법 — 곳은 지도마다 한 번 지은 곳가르기 */
export const 줄볼법 = (줄: Pick<곳줄, 'kind' | 'learned'>, 곳: 볼법['곳']): 볼법 => ({ 종류: 줄.kind, 랜덤: 랜덤형태.has(줄.learned?.shape ?? ''), ...(곳 === undefined ? {} : { 곳 }) });

/** 다른 계획(TRIAL)으로 해 본 판 수 — 같은 계획을 다시 한 판은 하나로 센다. 계획 없이 부른 판 · 값 파일은 조건을 몰라 안 센다 */
const 계획수 = (들: readonly 판기록[]): number => new Set(들.flatMap((r) => (r.값기록 === undefined ? [] : [r.값기록.계획]))).size;
/** 같은 조건을 몇 번 다시 봐도 한 번이다 — 동작 줄(정적 · 랜덤 아님)만 */
const 조건따짐 = (법: 볼법): boolean => !정적종류인가(법.종류) && 법.랜덤 !== true;

const 자리읽기 = (v: unknown): 값자리 | null => (글인가(객체(v).값파일) && 글인가(객체(v).칸) ? { 값파일: 객체(v).값파일 as string, 칸: 객체(v).칸 as string } : 글인가(객체(v).돌려준) ? { 돌려준: 객체(v).돌려준 as string } : 자리형태(v) ? { 주소: v.주소, ...(v.칸 === undefined ? {} : { 칸: v.칸 }) } : null);
const 자리글 = (z: 값자리): string => ('값파일' in z ? `값 파일 ${z.값파일} ${z.칸}` : '돌려준' in z ? `돌려준 ${z.돌려준}` : `${z.주소}${z.칸 === undefined ? '' : ` ${z.칸}`}`);
type 기대값 = string | number | { 아님: string | number };
const 기대값인가 = (v: unknown): v is 기대값 => typeof v === 'string' || 수인가(v) || (객체(v).아님 !== undefined && (typeof 객체(v).아님 === 'string' || 수인가(객체(v).아님)));
const 맞나 = (본: unknown, 적은: 기대값): boolean => (typeof 적은 === 'object' ? !같나(본, 적은.아님) : 같나(본, 적은));
const 값글 = (v: 기대값): string => (typeof v === 'object' ? `${JSON.stringify(v.아님)} 아님` : JSON.stringify(v));

const 대봄형태 = 'data.대봄 은 { 값: <자리>, 조건?: <자리>, 기대: [{ 조건값?, 값 }] } 이나 { 셈: { 항: [<자리>…], 합: <자리> } } 이나 { 값파일: "<종류>" }(줄 data 의 칸을 값 파일 칸과 통째로) 이다(자리는 { 주소, 칸? } · { 돌려준: "<점 경로 · 배열은 식물들.0.이름>" } · { 값파일: "<종류>", 칸: "<컴포넌트.칸>" }, 값에 { 아님: x } 도 된다 · 곳: "<STAGE 열쇠>" 를 더하면 그 곳에서 한 판만 대조한다)';

/** 대봄 { 값파일: <종류> } — 대상 표 줄은 칸이 열댓 개라 칸마다 대봄을 달 수 없다. 줄 data 에 값 파일과 같은 이름으로 적은 칸을 다 대조한다 */
const 통째인가 = (대: Record<string, unknown>): boolean => 글인가(대.값파일) && 대.칸 === undefined && 대.값 === undefined && 대.셈 === undefined;
const 같은값 = (본: unknown, 적은: unknown): boolean => (typeof 적은 === 'number' || typeof 적은 === 'string' ? 같나(본, 적은) : JSON.stringify(본) === JSON.stringify(적은));
function 통째검사(data: Record<string, unknown>, 종류: string, 기록들: readonly 판기록[]): string[] {
  const 칸 = 기록들.find((r) => r.값파일?.종류 === 종류)?.값파일?.칸;
  if (칸 === undefined) return [`값 파일 ${종류} 가 없다 — 그 오브젝트를 펼쳐(authoring-game-props) 남긴 뒤 적는다`];
  const 겹친 = Object.keys(data).filter((k) => k !== '대봄' && Object.hasOwn(칸, k));
  if (겹친.length === 0) return [`data 에 값 파일 ${종류} 의 칸을 같은 이름으로 적는다(예: ${Object.keys(칸).slice(0, 3).join(' · ')})`];
  return 겹친.filter((k) => !같은값(칸[k], data[k])).map((k) => `값 파일 ${종류} 의 ${k} 가 ${JSON.stringify(칸[k])} 인데 ${JSON.stringify(data[k])} 로 적었다`);
}

/** 대봄이 읽는 자리 전부 — 돌려준 자리만 단 줄을 가른다 */
const 대봄자리들 = (대: Record<string, unknown>): (값자리 | null)[] => (대.셈 !== undefined ? [...(Array.isArray(객체(대.셈).항) ? (객체(대.셈).항 as unknown[]) : []), 객체(대.셈).합] : [대.값, ...(대.조건 === undefined ? [] : [대.조건])]).map(자리읽기);
/** 대봄.곳 이 있으면 그 곳에서 한 판 기록과 값 파일만 — 틀리면 이유 글 */
function 곳기록(대: Record<string, unknown>, 기록들: readonly 판기록[], 법: 볼법): readonly 판기록[] | string {
  if (대.곳 === undefined) return 기록들;
  if (!글인가(대.곳)) return 'data.대봄.곳 에는 그 판을 한 곳(STAGE 줄 열쇠)을 적는다';
  if (법.곳 === undefined) return '대봄.곳 을 가를 지도가 없다';
  return 기록들.filter((r) => r.값파일 !== undefined || 법.곳!(r, 대.곳 as string));
}
const 조건모자람 = (n: number): string => `동작 줄은 다른 계획(TRIAL)으로 해 본 판 둘 이상에서 봐야 한다 — 같은 계획을 다시 한 판은 한 번으로 센다(지금 계획 ${n}개). 조건을 바꾼 계획으로 한 번 더 해 보거나 조건 형태({ 값, 조건, 기대 })로 적는다`;

/**
 * 「확인」 줄 검사 — 줄이 고른 판이 아니라 자료 폴더의 판 기록 전부(대봄.곳 이 있으면 그 곳 판)에서 값을 직접 읽는다. 걸리는 이유들(빈 목록이면 통과).
 * 조건을 적으면 조건값마다 기록이 있어야 하고 값이 갈려야 한다 · 조건이 없으면 「늘 이 값」 · 셈은 항마다 0 아닌 판이 있어야 한다.
 * 동작 줄(정적 · 랜덤 아님)은 늘 · 셈도 다른 계획 둘이어야 하고 값 파일 통째를 못 쓴다. 돌려준 자리만으로는 확인을 못 준다(작성-앱-배우기.md §3.6 「지도 확인 기준」 2 · 3)
 */
export function 대봄검사(data: unknown, 모든기록: readonly 판기록[], 법: 볼법): string[] {
  const 대 = 객체(객체(data).대봄);
  if (Object.keys(대).length === 0) return [`확인은 판 기록으로 대 볼 수 있어야 한다 — ${대봄형태}`];
  const 기록들 = 곳기록(대, 모든기록, 법);
  if (typeof 기록들 === 'string') return [기록들];
  if (통째인가(대)) return 정적종류인가(법.종류) ? 통째검사(객체(data), 대.값파일 as string, 기록들) : [`값 파일 통째는 정적 줄(${[...정적기본종류].join(' · ')} · 게임이 만든 종류)만 쓴다 — 동작 줄은 판 기록 자리로 조건을 바꾼 두 판을 댄다`];
  const 자리들 = 대봄자리들(대);
  if (자리들.length > 0 && 자리들.every((z) => z !== null && '돌려준' in z)) return ['돌려준 값만으로는 확인을 못 준다 — 2초 기록 · 끝 화면 글 · 값 파일 자리를 같이 대야 사람이 판 기록으로 따라간다'];
  if (대.셈 !== undefined) {
    const 셈 = 객체(대.셈);
    const 항 = Array.isArray(셈.항) ? 셈.항.map(자리읽기) : [];
    const 합 = 자리읽기(셈.합);
    if (항.length < 2 || 항.some((x) => x === null) || 합 === null) return [대봄형태];
    const 판들 = 기록들.flatMap((r) => {
      const 수들 = 항.map((z) => 수로(값찾기(r, z!)));
      const 합수 = 수로(값찾기(r, 합));
      return 수들.every((n) => n !== null) && 합수 !== null ? [{ 기록: r, 수들: 수들 as number[], 합수 }] : [];
    });
    if (판들.length === 0) return [`셈의 항 · 합이 다 든 판 기록이 없다(${자리글(합)})`];
    const 걸림 = [
      ...판들.filter((p) => p.수들.reduce((a, b) => a + b, 0) !== p.합수).map((p) => `${p.기록.이름} 에서 항의 합 ${p.수들.join('+')} 이 ${p.합수} 와 다르다`),
      ...항.flatMap((z, i) => (판들.some((p) => p.수들[i] !== 0) ? [] : [`항 ${자리글(z!)} 이 0 아닌 판이 없다 — 더해진 적이 없는 항이다`])),
    ];
    const n = 계획수(판들.map((p) => p.기록));
    return 걸림.length === 0 && 조건따짐(법) && n < 2 ? [조건모자람(n)] : 걸림;
  }
  const 값 = 자리읽기(대.값);
  const 조건 = 대.조건 === undefined ? null : 자리읽기(대.조건);
  const 기대들 = Array.isArray(대.기대) ? 대.기대.map(객체) : [];
  if (값 === null || (대.조건 !== undefined && 조건 === null) || 기대들.length === 0 || 기대들.some((g) => !기대값인가(g.값) || (조건 !== null && !(typeof g.조건값 === 'string' || 수인가(g.조건값))))) return [대봄형태];
  if (조건 === null) {
    if (기대들.length !== 1) return ['조건이 없으면 기대는 하나다(늘 이 값)'];
    const 든 = 기록들.filter((r) => 값찾기(r, 값) !== undefined);
    if (무게(든, 정적종류인가(법.종류)) < 2) return [`${자리글(값)} 값이 든 판 기록이 ${든.length}개다 — 판 기록 둘${정적종류인가(법.종류) ? '이나 값 파일 하나가' : '이'} 있어야 「늘」이라 한다`];
    const 걸림 = 든.filter((r) => !맞나(값찾기(r, 값), 기대들[0]!.값 as 기대값)).map((r) => `${r.이름} 에서 ${자리글(값)} 이 ${JSON.stringify(값찾기(r, 값))} 이다(적은 것 ${값글(기대들[0]!.값 as 기대값)})`);
    return 걸림.length === 0 && 조건따짐(법) && 계획수(든) < 2 ? [조건모자람(계획수(든))] : 걸림;
  }
  if (기대들.length < 2) return ['조건을 적으면 조건값을 둘 이상 적는다 — 다른 조건에서 값이 달라야 그 조건이 이유다'];
  const 걸림: string[] = [];
  for (const g of 기대들) {
    const 든 = 기록들.filter((r) => 값찾기(r, 값) !== undefined && 값찾기(r, 조건) !== undefined && 같나(값찾기(r, 조건), g.조건값 as string | number));
    if (든.length === 0) 걸림.push(`${자리글(조건)} 이 ${JSON.stringify(g.조건값)} 인 판 기록이 없다 — 그 조건으로 해 보기 전에는 덜 봄이다`);
    for (const r of 든) if (!맞나(값찾기(r, 값), g.값 as 기대값)) 걸림.push(`${r.이름} 에서 ${자리글(조건)} ${JSON.stringify(g.조건값)} 인데 ${자리글(값)} 이 ${JSON.stringify(값찾기(r, 값))} 이다(적은 것 ${값글(g.값 as 기대값)})`);
  }
  const 값들 = 기대들.map((g) => JSON.stringify(g.값));
  if (기대들.every((g) => typeof g.값 !== 'object') && new Set(값들).size === 1) 걸림.push('조건이 달라도 적은 값이 같다 — 그 조건은 이유가 아니다');
  return 걸림;
}

/** 확인 줄이 값을 대조한 대상. 값 파일 통째, 값 자리, 조건 자리 차례로 처음 나온 값 파일 종류다. 값 파일이 없으면 null 이다(요구사항 하나 = 대상 하나 검사가 쓴다. 셈은 항이 여럿이라 안 본다) */
export function 대봄대상(data: unknown): string | null {
  const 대 = 객체(객체(data).대봄);
  if (통째인가(대)) return 대.값파일 as string;
  const 자리 = [자리읽기(대.값), 자리읽기(대.조건)].find((z) => z !== null && '값파일' in z);
  return 자리 !== undefined && 자리 !== null && '값파일' in 자리 ? 자리.값파일 : null;
}

/** 확인 줄 대봄이 적은 고정 값 · 조건값 — 요구 문장에 그대로 있어야 한다(지도 → 요구 비교). 값 파일 통째는 data 에 옮긴 칸의 수(통째검사가 값 파일과 맞춘 것). 셈 · 「아님」은 안 낸다 */
export function 대봄적은값(data: unknown): (string | number)[] {
  const 대 = 객체(객체(data).대봄);
  // ponytail: 통째는 data 의 수를 다 칸으로 본다 — 수로 된 다른 메모 칸이 생기면 값 파일 칸 이름으로 거른다
  if (통째인가(대)) return Object.entries(객체(data)).flatMap(([k, v]) => (k !== '대봄' && 수인가(v) ? [v] : []));
  if (대.셈 !== undefined || !Array.isArray(대.기대)) return [];
  return (대.기대 as unknown[]).flatMap((g) => [객체(g).값, 객체(g).조건값]).filter((v): v is string | number => 수인가(v) || 글인가(v));
}

/** 대봄 한 번 보기 — 걸린 이유들이나 맞춘 판 기록과 본 횟수. 가르기가 검사를 두 번 돌리지 않게 한 손으로 준다 */
export function 대봄결과(data: unknown, 모든기록: readonly 판기록[], 법: 볼법): { 걸림: string[] } | { 들: 판기록[]; 판수: number } {
  // 치트를 켜고 한 판은 PRD 근거가 아니다(가르기 「치트로 봄」)
  const 치트뺌 = 모든기록.filter((r) => r.치트 !== true);
  const 걸림 = 대봄검사(data, 치트뺌, 법);
  if (걸림.length > 0) return { 걸림 };
  const 들 = 맞춘판(data, 치트뺌, 법);
  return { 들, 판수: 본횟수(data, 들, 법) };
}

/** 대봄이 맞으면 대조한 판 기록(치트 판 빼고), 안 맞거나 대봄이 없으면 null */
export function 대본기록들(data: unknown, 모든기록: readonly 판기록[], 법: 볼법): 판기록[] | null {
  const r = 대봄결과(data, 모든기록, 법);
  return '걸림' in r ? null : r.들;
}

/** 검사를 지난 대봄이 읽은 판 — 자리 형태는 맞다 */
function 맞춘판(data: unknown, 치트뺌: readonly 판기록[], 법: 볼법): 판기록[] {
  // 검사를 지났으니 자리 형태는 맞다
  const 대 = 객체(객체(data).대봄);
  const 기록들 = 곳기록(대, 치트뺌, 법) as readonly 판기록[];
  if (통째인가(대)) return 기록들.filter((r) => r.값파일?.종류 === 대.값파일);
  if (대.셈 !== undefined) {
    const 자리들 = [...(객체(대.셈).항 as unknown[]), 객체(대.셈).합].map((z) => 자리읽기(z)!);
    return 기록들.filter((r) => 자리들.every((z) => 수로(값찾기(r, z)) !== null));
  }
  const 값 = 자리읽기(대.값)!;
  const 조건 = 대.조건 === undefined ? null : 자리읽기(대.조건)!;
  const 조건값들 = (대.기대 as unknown[]).map((g) => 객체(g).조건값 as string | number);
  return 기록들.filter((r) => 값찾기(r, 값) !== undefined && (조건 === null || (값찾기(r, 조건) !== undefined && 조건값들.some((c) => 같나(값찾기(r, 조건), c)))));
}

/**
 * 대봄이 판 기록 전부에서 맞으면 본 횟수, 안 맞거나 대봄이 없으면 null. 본 횟수(seen)를 AI 가 손으로 세지 않아도 PRD 문턱을 이 수로 채운다(authoring-learn-prd 가르기 · 2026-11-29 사용자).
 * 정적 줄 · 랜덤 줄은 대조한 판 수(정적 줄의 값 파일은 둘), 동작 줄은 다른 조건 수다 — 조건 형태는 본 조건값 수, 늘 · 셈은 다른 계획 수(같은 조건을 다시 본 것은 한 번)
 */
export function 대봄판수(data: unknown, 모든기록: readonly 판기록[], 법: 볼법): number | null {
  const r = 대봄결과(data, 모든기록, 법);
  return '걸림' in r ? null : r.판수;
}

function 본횟수(data: unknown, 들: readonly 판기록[], 법: 볼법): number {
  if (!조건따짐(법)) return 무게(들, 정적종류인가(법.종류));
  const 대 = 객체(객체(data).대봄);
  if (대.조건 === undefined) return 계획수(들);
  const 조건 = 자리읽기(대.조건)!;
  return (대.기대 as unknown[]).filter((g) => 들.some((r) => 같나(값찾기(r, 조건), 객체(g).조건값 as string | number))).length;
}
