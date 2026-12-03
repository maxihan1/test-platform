// 서로 다른 케이스 셋 이상이 같은 첫 오류로 Fail 이면 케이스 탓이 아니라 서버가 고장 난 것일 수 있다 — 디바이스 돌려 보기(앱 · 게임)가 그때 멈추는 감지
// 지침(게임 BRM #15744)이 사람 대신 AI 에게 맡기던 판단을 명령이 한다. 고장 난 서버에 맞춰 케이스를 고치며 같은 돌려 보기를 되풀이하는 낭비를 막는다

/** 같은 첫 오류로 Fail 인 서로 다른 케이스가 이만큼이면 멈춘다 */
export const 같은오류수 = 3;

/** 숫자 · 시각 · id 를 걷어 낸 오류 문장 — 케이스마다 다른 값이 섞여도 같은 오류로 읽히게 */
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

/** 멈출 때 찍는 안내 — 서버 상태를 먼저 보게 한다. 케이스 · 도우미 · 화면 객체는 서버를 확인하기 전에 고치지 않는다 */
export function 같은오류말(묶음: { 오류: string; 케이스들: readonly string[] }, 갈래: '앱' | '게임'): string {
  const 확인 = 갈래 === '앱' ? '앱은 `npm run -s authoring:run -- 앱서버`' : '게임은 가이드의 서버 상태 주소를 부르고 tpx-cases references/game.md 의 "같은 첫 오류로 서로 다른 케이스 셋이 실패하면" 절 순서대로 본다';
  return [
    `서로 다른 케이스 ${묶음.케이스들.length}건이 같은 첫 오류로 Fail — 케이스를 수정하기 전에 서버 상태부터 확인한다(${확인}). 서버가 고장이면 케이스 · 도우미 · 화면 객체를 수정하지 않고 멈춘다`,
    `첫 오류: ${묶음.오류}`,
    ...묶음.케이스들.slice(0, 10).map((이름) => `- ${이름}`),
    ...(묶음.케이스들.length > 10 ? [`- 외 ${묶음.케이스들.length - 10}건`] : []),
  ].join('\n');
}
