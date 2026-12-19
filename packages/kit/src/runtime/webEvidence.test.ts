// 웹 Fail 기록 검사. 작성 중 실행일 때만 처음 Fail 한 단계의 화면 글을 사진 옆에 한 번 두고, 실패해도 던지지 않는지 본다 (도메인/작성-에이전트 "Fail 기록")
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Page } from '@playwright/test';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const 폴더 = vi.hoisted(() => ({ 값: null as string | null }));
vi.mock('./artifacts.js', () => ({ 로컬실행폴더: () => 폴더.값 }));

const { WEB_SCREEN_FILE, 웹화면글을한번 } = await import('./webEvidence.js');

const 화면 = (글: () => Promise<string>, 주소 = 'https://mastodon.test/settings', 비밀번호들: string[] = []) => {
  const 읽기 = vi.fn(글);
  const page = { isClosed: () => false, url: () => 주소, locator: (선택자: string) => (선택자 === 'body' ? { ariaSnapshot: 읽기 } : { evaluateAll: async () => 비밀번호들 }) } as unknown as Page;
  return { page, 읽기 };
};

beforeEach(async () => {
  폴더.값 = await mkdtemp(join(tmpdir(), 'web-evidence-'));
});

describe('웹화면글을한번', () => {
  it('비밀번호 칸 값과 이름에 password 가 든 칸의 값은 절차 기록처럼 가린 뒤 남긴다. 접근성 트리는 비밀번호 칸 값도 싣는다', async () => {
    const { page } = 화면(async () => '- textbox "비밀번호": hunter2\n- textbox "Password": s3cret\n- textbox "이메일": qa@mastodon.test', undefined, ['hunter2', '']);
    await 웹화면글을한번(page)();
    expect(await readFile(join(폴더.값!, WEB_SCREEN_FILE), 'utf8')).toBe('- textbox "비밀번호": ********\n- textbox "Password": "********"\n- textbox "이메일": qa@mastodon.test');
  });

  it('가림은 줄마다 거쳐서 이름에 session · cookie 가 든 요소의 자식 줄을 그대로 둔다', async () => {
    const 트리 = '- dialog "Session expired":\n  - text: 다시 로그인하세요\n- button "Cookie 설정":\n  - text: 자세히 보기';
    const { page } = 화면(async () => 트리);
    await 웹화면글을한번(page)();
    expect(await readFile(join(폴더.값!, WEB_SCREEN_FILE), 'utf8')).toBe(트리);
  });

  it('작성 중 실행이면 처음 부를 때 접근성 트리를 그대로 남기고, 같은 테스트에서 다시 불러도 덮지 않는다', async () => {
    const 글들 = ['- heading "프로필 설정" [level=1]\n- alert: 저장했습니다', '- heading "홈" [level=1]'];
    const { page, 읽기 } = 화면(async () => 글들.shift()!);
    const 남기기 = 웹화면글을한번(page);
    await 남기기();
    await 남기기();
    expect(await readFile(join(폴더.값!, WEB_SCREEN_FILE), 'utf8')).toBe('- heading "프로필 설정" [level=1]\n- alert: 저장했습니다');
    expect(읽기).toHaveBeenCalledTimes(1);
    expect(읽기).toHaveBeenCalledWith({ timeout: 5_000 });
  });

  it('테스트 실행기를 거친 실행이거나 화면을 연 적이 없으면 남기지 않고, 연 적 없던 탭은 다음 Fail 에서 남긴다', async () => {
    const 실행기 = 화면(async () => '- main');
    폴더.값 = null;
    await 웹화면글을한번(실행기.page)();
    expect(실행기.읽기).not.toHaveBeenCalled();

    폴더.값 = await mkdtemp(join(tmpdir(), 'web-evidence-'));
    let 주소 = 'about:blank';
    const 읽기 = vi.fn(async () => '- main: 글');
    const page = { isClosed: () => false, url: () => 주소, locator: (선택자: string) => (선택자 === 'body' ? { ariaSnapshot: 읽기 } : { evaluateAll: async () => [] }) } as unknown as Page;
    const 남기기 = 웹화면글을한번(page);
    await 남기기();
    expect(await readdir(폴더.값)).toEqual([]);
    주소 = 'https://mastodon.test/home';
    await 남기기();
    expect(await readFile(join(폴더.값, WEB_SCREEN_FILE), 'utf8')).toBe('- main: 글');
  });

  it('5초 안에 못 읽으면 파일 없이 알리기만 하고 던지지 않는다', async () => {
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { page } = 화면(async () => {
      throw new Error('Timeout 5000ms exceeded');
    });
    await expect(웹화면글을한번(page)()).resolves.toBeUndefined();
    expect(await readdir(폴더.값!)).toEqual([]);
    expect(알림).toHaveBeenCalledWith(expect.stringContaining('web-screen.txt 을 남기지 못했다: Timeout 5000ms exceeded'));
    알림.mockRestore();
  });
});
