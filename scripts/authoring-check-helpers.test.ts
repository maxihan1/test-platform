// 도우미 인수인계 검사. 목록을 안 보고 도우미를 손보면 막고, draft 가 남으면 막고, 가이드가 비면 막고, 이름이 겹치거나 본문이 같은 신규 도우미는 짚는다
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 가이드경로, 가이드빠짐, 가이드읽기, 겹친이름, 남은draft, 닮은도우미, 목록안봄, 목록표시, 목록표시남기기 } from './authoring-check-helpers.js';

const 자리들: string[] = [];
const 임시 = () => {
  const d = mkdtempSync(join(tmpdir(), 'check-helpers-'));
  자리들.push(d);
  return d;
};
afterEach(() => {
  for (const d of 자리들.splice(0)) rmSync(d, { recursive: true, force: true });
});

const 도우미 = { 경로: 'tests/cat/helpers/map.helper.ts', 글: 'export async function 맵들어가기() {}' };
const 케이스 = { 경로: 'tests/cat/CAT-TP-001.spec.ts', 글: 'await 맵들어가기(game);' };

describe('목록안봄', () => {
  it('도우미를 손봤는데 그 폴더 목록 표시가 없으면 막고, 그 폴더 목록을 실행하면 지나간다', () => {
    const 자료 = 임시();
    expect(목록안봄([도우미, 케이스], 자료, 'cat')).toEqual([expect.stringContaining('tests/cat/helpers/map.helper.ts:1 이번 작성에서 도우미 목록을 한 번도 안 보고 도우미 파일 1개')]);
    expect(목록표시남기기(자료, 'cgp')).toBeNull();
    expect(목록안봄([도우미], 자료, 'cat')).toHaveLength(1);
    expect(목록표시남기기(자료, 'cat', new Date('2026-12-03T00:00:00Z'))).toBeNull();
    expect(readFileSync(join(자료, 목록표시), 'utf8')).toContain('2026-12-03T00:00:00.000Z cat\n');
    expect(목록안봄([도우미, 케이스], 자료, 'cat')).toEqual([]);
  });

  it('도우미를 안 손봤거나 자료 폴더를 모르면 안 본다', () => {
    expect(목록안봄([케이스], 임시(), 'cat')).toEqual([]);
    expect(목록안봄([도우미], undefined, 'cat')).toEqual([]);
  });

  it('자료 폴더나 표시 파일이 링크면 남기지 않는다', () => {
    const 밖 = 임시();
    const 링크 = join(임시(), '자료');
    symlinkSync(밖, 링크);
    expect(목록표시남기기(링크, 'cat')).toBeNull();
    expect(목록안봄([도우미], 밖, 'cat')).toHaveLength(1);
    const 자료 = 임시();
    symlinkSync(join(밖, 'x.log'), join(자료, 목록표시));
    expect(목록표시남기기(자료, 'cat')).toBe('표시 파일이 링크다');
  });
});

describe('남은draft', () => {
  it('이번 작성이 만든 helpers/draft-*.helper.ts 가 남으면 막는다', () => {
    expect(남은draft([도우미, { 경로: 'tests/cat/helpers/draft-plant.helper.ts', 글: '' }])).toEqual([expect.stringMatching(/^tests\/cat\/helpers\/draft-plant\.helper\.ts:1 보조가 남긴 draft 도우미가 남았다/)]);
    expect(남은draft([도우미])).toEqual([]);
  });
});

describe('겹친이름', () => {
  it('신규 도우미 이름이 이미 있는 이름을 품으면 짚고, 짧은 이름 · 기준에 있던 이름은 안 짚는다', () => {
    const 바뀐 = { 경로: 'tests/cat/helpers/stage.helper.ts', 글: 'export async function 걷기() {}\nexport async function 셋째맵들어가기() {}\nexport async function 보스치기() {}' };
    const 기준 = new Map([[바뀐.경로, 'export async function 보스치기() {}']]);
    expect(겹친이름([바뀐], [도우미, 바뀐, 케이스], 기준)).toEqual(['tests/cat/helpers/stage.helper.ts:2 신규 도우미 셋째맵들어가기 의 이름이 맵들어가기(tests/cat/helpers/map.helper.ts)과 겹친다. 같은 일이면 있는 것을 인자로 넓혀 쓴다']);
  });

  it('둘 다 신규면 긴 이름 쪽에서 한 번만 짚고, 기준 글을 못 읽으면 안 본다', () => {
    const 새파일 = { 경로: 'tests/cat/helpers/draft-a.helper.ts', 글: 'export const 맵들어가기 = async () => {};\nexport const 셋째맵들어가기 = async () => {};' };
    expect(겹친이름([새파일], [새파일], new Map())).toEqual([expect.stringContaining('신규 도우미 셋째맵들어가기')]);
    expect(겹친이름([새파일], [새파일], null)).toEqual([]);
  });
});

describe('닮은도우미', () => {
  const 탭몸 = [
    '(driver: AppDriver, 최대 = 6): Promise<void> {',
    '  const 탭 = new 하단탭(driver);',
    '  for (let 번 = 0; 번 < 최대; 번 += 1) {',
    "    if (번 === 0 ? await 보이나(driver, 탭.주소('홈')) : await 탭.보이나('홈', 1_500)) return;",
    '    if ((await driver.getCurrentPackage()) === 꾸러미) await driver.back();',
    '    else await driver.activateApp(꾸러미);',
    '  }',
    "  if (!(await 탭.보이나('홈', 5_000))) throw new Error('하단 탭이 안 보인다');",
    '}',
  ].join('\n');
  const 다른몸 = [
    '(driver: AppDriver): Promise<string[]> {',
    '  const 프로필 = new 프로필화면(driver);',
    '  if (!(await 프로필.떴나(10_000))) return [];',
    "  const 배지들 = await driver.$$('id=badge');",
    '  const 글자들: string[] = [];',
    '  for (const 배지 of 배지들) 글자들.push(await 배지.getText());',
    "  return 글자들.filter((x) => x !== '');",
    '}',
  ].join('\n');
  const 짧은몸 = '(driver: AppDriver): Promise<void> {\n  await driver.back();\n}';
  const 있던 = { 경로: 'tests/mda/helpers/profile.helper.ts', 글: `export async function 탭화면으로${탭몸}\n` };
  const 뒤 = '과 100% 같다. 같은 일이면 있는 것을 쓰고, 글자 · 숫자만 다르면 있는 것을 인자로 넓혀 쓴다';

  it('신규 도우미 본문이 있는 도우미와 80% 이상 같으면 짝 이름 · 위치 · 비율을 짚고, 글자 · 숫자만 달라도 같은 본문으로 본다', () => {
    const 알림몸 = 탭몸.replaceAll("'홈'", "'알림'").replace('1_500', '2_000');
    const 바뀐 = { 경로: 'tests/mda/helpers/timeline.helper.ts', 글: `export async function 홈으로() {}\nexport async function 탭줄로돌아가기${탭몸}\nexport async function 알림탭으로${알림몸}\n` };
    const 기준 = new Map([[바뀐.경로, 'export async function 홈으로() {}\n']]);
    expect(닮은도우미([바뀐], [있던, 바뀐, 케이스], 기준)).toEqual([
      `tests/mda/helpers/timeline.helper.ts:2 신규 도우미 탭줄로돌아가기 의 본문이 탭화면으로(tests/mda/helpers/profile.helper.ts:1)${뒤}`,
      `tests/mda/helpers/timeline.helper.ts:11 신규 도우미 알림탭으로 의 본문이 탭화면으로(tests/mda/helpers/profile.helper.ts:1)${뒤}`,
    ]);
  });

  it('내보내지 않은 함수를 다른 도우미 파일에 그대로 옮겨도 짚는다', () => {
    const 있던속 = { 경로: 'tests/mda/helpers/mastodon-api.helper.ts', 글: `async function 부르기${탭몸}\n` };
    const 새파일 = { 경로: 'tests/mda/helpers/prep-api.helper.ts', 글: `async function 부르기${탭몸}\n` };
    expect(닮은도우미([새파일], [있던속, 새파일], new Map())).toEqual([`tests/mda/helpers/prep-api.helper.ts:1 신규 도우미 부르기 의 본문이 부르기(tests/mda/helpers/mastodon-api.helper.ts:1)${뒤}`]);
  });

  it('본문이 다르거나 토큰이 40개 미만인 함수, 기준에 있던 함수는 안 짚는다', () => {
    const 있던짧은 = { 경로: 'tests/mda/helpers/nav.helper.ts', 글: `export async function 뒤로${짧은몸}\n` };
    const 바뀐 = { 경로: 'tests/mda/helpers/timeline.helper.ts', 글: `export async function 탭줄로돌아가기${탭몸}\nexport async function 배지글자들${다른몸}\nexport async function 뒤로가기${짧은몸}\n` };
    const 기준 = new Map([[바뀐.경로, `export async function 탭줄로돌아가기${탭몸}\n`]]);
    expect(닮은도우미([바뀐], [있던, 있던짧은, 바뀐], 기준)).toEqual([]);
  });

  it('둘 다 신규면 뒤에 나온 함수에서 한 번만 짚고, 기준 글을 못 읽으면 안 본다', () => {
    const 화살표 = 탭몸.replace('): Promise<void> {', '): Promise<void> => {');
    const 새파일 = { 경로: 'tests/mda/helpers/tab.helper.ts', 글: `export const 탭으로 = async ${화살표};\nexport async function 탭줄로${탭몸}\n` };
    expect(닮은도우미([새파일], [새파일], new Map())).toEqual([`tests/mda/helpers/tab.helper.ts:10 신규 도우미 탭줄로 의 본문이 탭으로(tests/mda/helpers/tab.helper.ts:1)${뒤}`]);
    expect(닮은도우미([새파일], [새파일], null)).toEqual([]);
  });
});

describe('도우미 가이드', () => {
  const 가이드 = ['# CAT 도우미 가이드', '', '## 맵들어가기', '- 언제: 준비', '- 어디서: [메인 메뉴]', '- 완료: 맵 n 장면, 로딩이 걷힌 뒤. 못 들어가면 던진다', ''].join('\n');

  it('테스트 폴더마다 docs/cases/<폴더 대문자>.helpers.md 를 읽는다', () => {
    expect(가이드경로('cat')).toBe(join('docs', 'cases', 'CAT.helpers.md'));
    expect(가이드읽기(가이드).get('맵들어가기')).toEqual({ 언제: '준비', 어디서: '[메인 메뉴]', 완료: '맵 n 장면, 로딩이 걷힌 뒤. 못 들어가면 던진다' });
  });

  it('손본 helpers 함수가 가이드에 없거나 칸이 비면 막고, 상수 · draft 는 안 바란다', () => {
    const 손본 = { 경로: 'tests/cat/helpers/map.helper.ts', 글: 'export async function 맵들어가기() {}\nexport const 보스찾기 = async () => {};\nexport const 보스이름 = /boss/;' };
    const 반쯤 = `${가이드}\n## 보스찾기\n- 언제: 단계\n`;
    expect(가이드빠짐([손본], [손본], 반쯤, 'docs/cases/CAT.helpers.md')).toEqual(['tests/cat/helpers/map.helper.ts:2 도우미 보스찾기 의 가이드 칸(어디서 · 완료)이 비었다. docs/cases/CAT.helpers.md 에 "## 보스찾기" 아래 언제 · 어디서 · 완료를 적는다']);
    expect(가이드빠짐([손본], [손본], null, 'docs/cases/CAT.helpers.md')).toHaveLength(2);
    expect(가이드빠짐([{ 경로: 'tests/cat/helpers/draft-x.helper.ts', 글: 'export async function x() {}' }], [], null, 'docs/cases/CAT.helpers.md')).toEqual([]);
  });

  it('이름 형식이 아닌 제목 아래 칸은 앞 항목을 덮지 않는다', () => {
    const 글 = `${가이드}\n## \`보스찾기\`\n- 언제: 단계\n`;
    expect(가이드읽기(글).get('맵들어가기')?.언제).toBe('준비');
    expect(가이드읽기(글).has('보스찾기')).toBe(false);
  });

  it('오버로드는 한 번만 바라고, 감싼 함수 · draft 이름이 가이드에 있어도 사라진 이름으로 막지 않는다', () => {
    const 오버로드 = { 경로: 'tests/cat/helpers/map.helper.ts', 글: 'export function 맵들어가기(): void;\nexport function 맵들어가기(n: number): void;\nexport function 맵들어가기(n?: number) { void n; }' };
    expect(가이드빠짐([오버로드], [오버로드], null, 'docs/cases/CAT.helpers.md')).toHaveLength(1);
    const 감싼 = { 경로: 'tests/cat/helpers/retry.helper.ts', 글: 'export const 다시맵들어가기 = 재시도(async () => {});' };
    const 초안 = { 경로: 'tests/cat/helpers/draft-a.helper.ts', 글: 'export async function 심기() {}' };
    const 넓은가이드 = `${가이드}\n## 다시맵들어가기\n- 언제: 준비\n- 어디서: x\n- 완료: y\n\n## 심기\n- 언제: 단계\n- 어디서: x\n- 완료: y\n`;
    expect(가이드빠짐([도우미], [도우미, 감싼, 초안], 넓은가이드, 'docs/cases/CAT.helpers.md')).toEqual([]);
  });

  it('가이드에만 있고 코드에서 사라진 이름은 막고, 도우미도 가이드도 안 건드리면 안 본다', () => {
    const 옛가이드 = `${가이드}\n## 지운함수\n- 언제: 준비\n- 어디서: x\n- 완료: y\n`;
    expect(가이드빠짐([도우미], [도우미], 옛가이드, 'docs/cases/CAT.helpers.md')).toEqual(['docs/cases/CAT.helpers.md:1 가이드의 지운함수 은 helpers · components 에 없는 이름이다. 코드에서 지웠으면 가이드에서도 지운다']);
    expect(가이드빠짐([케이스], [도우미], 옛가이드, 'docs/cases/CAT.helpers.md')).toEqual([]);
    expect(가이드빠짐([], [도우미], 옛가이드, 'docs/cases/CAT.helpers.md', true)).toHaveLength(1);
  });
});

