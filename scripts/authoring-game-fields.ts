// 값 파일의 숫자 필드가 지도에 다 들었나 — CLI 로 펼쳐 남긴 값 파일 칸마다 지도 줄(같은 이름 data 칸 · 대봄)이나 안옮김 이유를 요구한다. 빌드 타입은 아직 안 펼친 것을 알려 주는 단서로만 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 ⑥)
// 16116 은 심을 때 이동 속도처럼 게임이 쓰는 수치가 지도에 줄도 없어 케이스로 못 갔다(2026-11-29 사용자 「또 추가로 누락되는 게 없는지」 · 「빌드 데이터가 아니라 cli 로 확인한 데이터」)
import { 게임자리 } from './authoring-game.js';
import type { 지도줄 } from './authoring-game-find.js';
import { 값줄들 } from './authoring-game-values.js';
import type { 판기록 } from './authoring-learn-check.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

type 줄 = Pick<지도줄, 'kind' | 'key' | 'name' | 'learned'>;
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';

/** 대봄 안의 값 파일 자리 { 값파일, 칸 } 을 모두 — 조건 · 셈 안까지 */
function 대봄칸들(v: unknown, 들: Set<string>): void {
  if (Array.isArray(v)) for (const x of v) 대봄칸들(x, 들);
  else if (typeof v === 'object' && v !== null) {
    const o = v as Record<string, unknown>;
    if (글인가(o.값파일) && 글인가(o.칸)) 들.add(`${o.값파일}\u0000${o.칸}`);
    for (const x of Object.values(o)) 대봄칸들(x, 들);
  }
}

/**
 * 값 파일(판 기록 꼴 — authoring-learn-check 값파일기록들)의 숫자 칸 가운데 지도에 없는 것 `<종류>.<칸>`.
 * 덮였다 = 그 종류의 값 줄 data 에 같은 이름 칸이 있거나 data.안옮김칸 에 그 칸 이유가 있거나, 어느 줄 대봄이 그 칸을 가리키거나, 값 줄에 data.안옮김(종류 통째)이 있다
 */
export function 필드빠짐(줄들: readonly 줄[], 값파일기록: readonly 판기록[]): string[] {
  const 대본 = new Set<string>();
  // 대봄 맨 위가 { 값파일, 칸 } 이면 값 없는 틀린 꼴이다 — 안쪽 자리(값 · 조건 · 셈)만 센다
  for (const x of 줄들) if (x.learned !== null && x.learned.belief !== 'OVERTURNED') for (const v of Object.values(객체(객체(x.learned.data).대봄))) 대봄칸들(v, 대본);
  return 값파일기록.flatMap((r) => {
    if (r.값파일 === undefined) return [];
    const { 종류, 칸 } = r.값파일;
    const 값줄 = 값줄들(줄들, 종류);
    const 데이터들 = 값줄.map((x) => 객체(x.learned!.data));
    // 종류 통째 안옮김은 그 종류 자기 줄(열쇠 끝이 종류)만 — 다른 줄이 글에 이름을 적었다고 통째로 빠지지 않게
    if (값줄.some((x) => x.key.split(':').at(-1) === 종류 && 글인가(객체(x.learned!.data).안옮김))) return [];
    return Object.entries(칸).flatMap(([k, v]) =>
      typeof v !== 'number' || 대본.has(`${종류}\u0000${k}`) || 데이터들.some((d) => Object.hasOwn(d, k) || 글인가(객체(d.안옮김칸)[k])) ? [] : [`${종류}.${k}`]);
  });
}

// 파이썬이 typetree 타입의 빈칸을 지운다(unsigned int → unsignedint)
const 수타입 = /^(?:int|uint|float|double|long|ulong|short|ushort|byte|sbyte|char|longlong|unsigned(?:int|short|longlong|char)|U?Int(?:8|16|32|64)|SInt(?:8|16|32|64))$/i;

/** 빌드 타입(game-types.txt) 가운데 숫자 필드가 있는데 그 필드 이름이 어느 값 파일 칸 끝에도 없는 것 — 아직 안 펼친 오브젝트를 찾는 단서일 뿐 끝 조건이 아니다(엔진 · 라이브러리 타입도 섞인다) */
export function 안펼친타입(자료: string, 값파일기록: readonly 판기록[]): string[] {
  const 표 = 안전히읽기(자료, 게임자리.종류표, 2_000_000) ?? '';
  const 읽은 = new Set(값파일기록.flatMap((r) => Object.keys(r.값파일?.칸 ?? {}).map((k) => k.split('.').at(-1)!)));
  return 표.split('\n').flatMap((줄) => {
    const [타입, ...칸들] = 줄.trim().split(/\s+/);
    const 수칸 = 칸들.flatMap((c) => {
      const [이름, 꼴] = c.split(':');
      return 이름 !== undefined && 꼴 !== undefined && 수타입.test(꼴) ? [이름] : [];
    });
    return 타입 === undefined || 타입 === '' || 수칸.length === 0 || 수칸.some((c) => 읽은.has(c)) ? [] : [`${타입}(${수칸.slice(0, 6).join(' · ')}${수칸.length > 6 ? ' …' : ''})`];
  });
}
