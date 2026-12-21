// 서로 다른 케이스 셋 이상이 같은 첫 오류로 Fail 이면 케이스 탓이 아니라 서버가 고장 났거나 케이스들이 같이 쓰는 함수가 틀린 것이다 — 디바이스 돌려 보기(앱 · 게임)가 그때 멈추는 감지
// 지침(게임 BRM #15744)이 사람 대신 AI 에게 맡기던 판단을 명령이 한다. 고장 난 서버에 맞춰 케이스를 고치며 같은 돌려 보기를 되풀이하는 낭비를 막는다

import { 연결이유들 } from './authoring-fail-why.js';
import { type 오류자리말, 서버오류 } from './authoring-helper-rewrite.js';

/** 같은 첫 오류로 Fail 인 서로 다른 케이스가 이만큼이면 멈춘다 */
export const 같은오류수 = 3;

/** 숫자 · 시각 · id 를 뺀 오류 문장 — 케이스마다 다른 값이 섞여도 같은 오류로 읽히게 */
export function 오류모양(오류: string): string {
  return 오류
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '#')
    .replace(/\b(?=[0-9a-f]*\d)[0-9a-f]{8,}\b/gi, '#')
    .replace(/\d+/g, '#')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 케이스 쪽 결함으로 보이는 첫 오류 — 판정 실패 · 요소를 못 찾음 · 요소 대기 시간 초과. 숫자를 지우면 서로 다른 케이스의 틀린 주소가 한 오류로 묶여
 * 서버가 멀쩡한데 멈추게 하므로 센 대상에서 뺀다. ponytail: 서버가 안 떠 요소 대기가 시간 초과로 끝나는 경우는 이 문장 형태로 못 가른다(서버 오류 글이 따로 찍힌 것만 센다)
 */
const 케이스쪽오류 = /^(?:검증 실패|못 읽음):|\b(?:locator|element|still not (?:displayed|existing)|waitFor\w*|no such element|NoSuchElement|toHave\w+|toBe\w+|toContain\w+)\b|Timeout \d+ms exceeded|expect\(|요소를? (?:못|찾)/i;

/**
 * 같은 첫 오류로 Fail 인 서로 다른 파일(프로시저)이 `같은오류수` 개 이상인 묶음 가운데 가장 큰 것. 없으면 null.
 * 오류 글이 없는 Fail(`오류 글 없음`)은 같은 오류인지 알 수 없고, 케이스 쪽 결함으로 보이는 오류는 서버 고장의 증거가 아니라 뺀다.
 * 이름은 케이스 하나를 가리키는 말(파일 또는 `파일 tcId`)이고 같은 파일의 케이스 여럿은 하나로 센다 — 한 프로시저가 앞 케이스 하나에 막힌 것일 수 있다
 */
export function 같은첫오류(줄들: readonly (readonly [이름: string, 오류: string | null])[]): { 오류: string; 케이스들: string[] } | null {
  const 묶음 = new Map<string, { 오류: string; 케이스들: Set<string>; 파일들: Set<string> }>();
  for (const [이름, 오류] of 줄들) {
    if (오류 === null || 오류 === '' || 오류 === '오류 글 없음' || 케이스쪽오류.test(오류)) continue;
    const 모양 = 오류모양(오류);
    const 칸 = 묶음.get(모양) ?? { 오류, 케이스들: new Set<string>(), 파일들: new Set<string>() };
    칸.케이스들.add(이름);
    칸.파일들.add(이름.split(' ')[0]!);
    묶음.set(모양, 칸);
  }
  const 가장큰 = [...묶음.values()].sort((a, b) => b.파일들.size - a.파일들.size)[0];
  return 가장큰 !== undefined && 가장큰.파일들.size >= 같은오류수 ? { 오류: 가장큰.오류, 케이스들: [...가장큰.케이스들] } : null;
}

/**
 * 멈출 때 찍는 안내 — 서버 오류이거나 어디서 났는지 모르면(시간 초과) 서버 상태부터, 아니면 케이스들이 같이 쓰는 함수부터 보게 한다.
 * BRMO 는 창 객체 함수 하나가 케이스 10건을 막았는데 안내는 서버부터 보라고만 했다(#16830).
 * `자리들` 은 케이스마다 오류가 난 tests/ 코드다(못 찾은 것은 뺀다). 묶음의 모든 케이스가 한 함수에서 났을 때만 그 이름을 댄다
 */
export function 같은오류말(묶음: { 오류: string; 케이스들: readonly string[] }, 갈래: '앱' | '게임', 자리들: readonly 오류자리말[] = []): string {
  const 확인 = 상태확인(갈래);
  const 함수들 = new Set(자리들.map((x) => `${x.파일} ${x.함수 ?? ''}`));
  const 한곳 = 함수들.size === 1 && 자리들.length === 묶음.케이스들.length && 자리들[0]!.함수 !== undefined ? ` ${자리들[0]!.함수}(${자리들[0]!.파일}:${자리들[0]!.줄})` : '';
  const 할일 = 서버오류(묶음.오류) || 자리들.length === 0
    ? `케이스를 수정하기 전에 서버 상태부터 확인한다(${확인}). 서버가 고장이면 케이스 · 도우미 · 화면 객체를 수정하지 않고 멈춘다`
    : `케이스마다 따로 수정하지 않는다. 케이스들이 같이 쓰는 함수${한곳}부터 보고 한 곳을 수정한다. 함수가 맞으면 서버 상태를 본다(${확인})`;
  return [`서로 다른 케이스 ${묶음.케이스들.length}건이 같은 첫 오류로 Fail — ${할일}`, `첫 오류: ${묶음.오류}`, ...케이스목록(묶음.케이스들)].join('\n');
}

export const 상태확인 = (갈래: '앱' | '게임') =>
  갈래 === '앱' ? '앱은 `npm run -s authoring:run -- 앱서버`' : '게임은 가이드의 서버 상태 주소를 부르고 tpx-cases references/game.md 의 "같은 첫 오류로 서로 다른 케이스 셋이 실패하면" 절 순서대로 본다';

const 케이스목록 = (케이스들: readonly string[]) => [...케이스들.slice(0, 10).map((이름) => `- ${이름}`), ...(케이스들.length > 10 ? [`- 외 ${케이스들.length - 10}건`] : [])];

/**
 * 오류 글은 달라도 이유가 연결 끊김(앱) · 게임 꺼짐(게임)인 Fail 이 서로 다른 파일 `같은오류수` 개 이상이면 그 케이스들. 없으면 null.
 * socket hang up · ECONNREFUSED · 세션 끊김은 오류 글이 달라 같은 첫 오류로 안 묶인다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다")
 */
export function 같은연결이유(줄들: readonly (readonly [이름: string, 이유: string | undefined])[]): { 이유: string; 케이스들: string[] } | null {
  const 들 = 줄들.filter(([, 이유]) => 이유 !== undefined && 연결이유들.has(이유));
  return new Set(들.map(([이름]) => 이름.split(' ')[0])).size >= 같은오류수 ? { 이유: 들[0]![1]!, 케이스들: 들.map(([이름]) => 이름) } : null;
}

/** 연결 이유로 멈출 때 찍는 안내 — 케이스 탓이 아니라 서버 · 디바이스 상태다 */
export function 연결이유말(묶음: { 이유: string; 케이스들: readonly string[] }, 갈래: '앱' | '게임'): string {
  const 할일 = `케이스 탓이 아니라 케이스 · 도우미 · 화면 객체를 수정하지 않는다. 서버와 디바이스 상태부터 확인하고(${상태확인(갈래)}), 고장이면 그대로 중단한다`;
  return [`서로 다른 케이스 ${묶음.케이스들.length}건이 같은 이유(${묶음.이유})로 Fail. ${할일}`, ...케이스목록(묶음.케이스들)].join('\n');
}
