// 게임 작성 AI 가 단계마다 디바이스를 할당하는 명령 — 작성에 쓸 디바이스를 선택했으면 그 가운데 빈 것을 차례로 할당해 본다 (작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기" · AFX-F10-01 3-2)
// 게임은 단계마다 할당 · 반납한다. 시작 때 정한 한 대를 단계 사이에 다른 실행이 가져가면 그 단계 할당이 거절돼 선택한 다른 디바이스가 비어 있어도 못 썼다
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

import { 고른폰들 } from './authoring-phone-farm.js';

type 할당환경 = { AUTHORING_DEVICES?: string | undefined; PLATFORM_DEVICE_UDID?: string | undefined };

/**
 * control-cli hold 에 줄 --udid 순서. undefined 는 --udid 없이(VISION 이 빈 폰을 고른다 · PC 는 조건 할당).
 * 에이전트가 PLATFORM_DEVICE_UDID 를 줬으면(작성 컨테이너를 다시 켜기 전의 에이전트) 그 값만 쓴다 — control-cli 의 open · release 가 held 기록보다 그 값을 먼저 읽어서, 다른 디바이스를 할당하면 release 가 남의 할당을 반납한다
 */
export function 할당차례(env: 할당환경, pc: boolean): (string | undefined)[] {
  const 고른 = pc || env.PLATFORM_DEVICE_UDID ? [] : 고른폰들(env.AUTHORING_DEVICES);
  return 고른.length === 0 ? [undefined] : 고른;
}

/** 할당한다 — 0 이면 할당했다. 거절은 control-cli 가 이유를 찍는다. 할당 기록이 있는지는 지침대로 AI 가 먼저 본다(control-cli hold 와 같다) */
export function 게임할당(env: 할당환경, 인자: readonly string[], 부르기: (인자: string[]) => number): number {
  // --udid · --minutes 를 조용히 버리면 AI 가 고른 것과 다른 디바이스 · 시간으로 할당한다
  if (인자.some((x) => x !== '--pc')) {
    console.error('이 명령은 --pc 만 받는다 — 디바이스를 정해 할당할 때는 `npx control-cli hold --udid <번호> --minutes 30` 을 부른다');
    return 2;
  }
  const pc = 인자.includes('--pc');
  const 차례 = 할당차례(env, pc);
  let 코드 = 1;
  for (const 폰 of 차례) {
    코드 = 부르기(['hold', '--minutes', '30', ...(pc ? ['--pc'] : []), ...(폰 === undefined ? [] : ['--udid', 폰])]);
    if (코드 === 0) return 0;
  }
  if (차례.length > 1) console.error(`선택한 디바이스 ${차례.length}대 모두 할당하지 못했다 — 위 거절 이유를 본다`);
  return 코드;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(게임할당(process.env, process.argv.slice(2), (인자) => spawnSync('npx', ['control-cli', ...인자], { stdio: 'inherit' }).status ?? 1));
}
