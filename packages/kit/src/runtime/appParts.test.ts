// 앱 공용 부품 검사 — 가짜 driver 로 분기 · 되돌리기 · 낡은 요소 다시 읽기를 본다 (도메인/러너 §5.2 「앱 공용 부품」)
import { describe, expect, it, vi } from 'vitest';

import type { AppDriver } from './app.js';
import { 권한창답하기, 글자들, 두번누르기, 뜰때까지, 먼저뜨는것, 모든창에서, 보이나, 사라질때까지, 움직이는화면에서, 칸에적기, 토스트글, type 앱요소 } from './appParts.js';

const 시스템토스트 = '//android.widget.Toast';

/**
 * 선택자마다 보이는지 · 글을 정해 주는 가짜 폰. waitUntil 은 시간 안에 몇 번 되풀이하다 못 되면 던진다.
 * 시스템 토스트는 UiAutomator2 처럼 글만 읽히고 displayed 를 물으면 stale 오류다. 화면은 지금 화면 멈춤 기다림을 받는다(움직이는 화면에서 토스트가 사라지는 것)
 */
function 가짜폰(화면: (멈춤: number) => Record<string, string | (() => string)>) {
  const 누른 = [] as string[];
  const 설정 = [] as unknown[];
  let 멈춤 = 10_000;
  const 지금 = () => 화면(멈춤);
  const 되풀이 = async (조건: () => Promise<boolean>): Promise<true> => {
    for (let i = 0; i < 5; i++) if (await 조건().catch(() => false)) return true;
    throw new Error('timeout');
  };
  const 요소 = (선택자: string) => ({
    isExisting: async () => 선택자 in 지금(),
    isDisplayed: async () => (선택자.includes('android.widget.Toast') && 선택자 in 지금() ? Promise.reject(new Error('stale element reference')) : 선택자 in 지금()),
    waitForExist: ({ reverse = false }: { reverse?: boolean }) => 되풀이(async () => (선택자 in 지금()) !== reverse),
    waitForDisplayed: ({ reverse = false }: { reverse?: boolean }) => 되풀이(async () => (await 요소(선택자).isDisplayed()) !== reverse),
    getText: async () => {
      const 값 = 지금()[선택자];
      if (값 === undefined) throw new Error('stale element');
      return typeof 값 === 'function' ? 값() : 값;
    },
    click: async () => void 누른.push(선택자),
    $: (안: string) => 요소(`${선택자} ${안}`),
  });
  const driver = {
    $: 요소,
    $$: (선택자: string) => ({ getElements: async () => (선택자 in 지금() ? [요소(선택자)] : []) }),
    waitUntil: async (조건: () => Promise<boolean>) => {
      for (let i = 0; i < 5; i++) if (await 조건()) return true;
      throw new Error('timeout');
    },
    updateSettings: async (값: { waitForIdleTimeout: number }) => {
      멈춤 = 값.waitForIdleTimeout;
      설정.push(값);
    },
  } as unknown as AppDriver;
  return { driver, 누른, 설정 };
}

describe('먼저뜨는것', () => {
  it('보이는 후보의 이름을 돌려주고 아무것도 안 뜨면 undefined 다', async () => {
    const 홈 = 가짜폰(() => ({ 'id=tab_home': '' }));
    expect(await 먼저뜨는것(홈.driver, { 시작: 'id=btn_log_in', 홈: 'id=tab_home' })).toBe('홈');
    expect(await 먼저뜨는것(가짜폰(() => ({})).driver, { 시작: 'id=btn_log_in' })).toBeUndefined();
  });

  it('늦게 뜨는 화면도 기다려 잡는다', async () => {
    let 번 = 0;
    const 폰 = 가짜폰((): Record<string, string> => (++번 > 4 ? { 'id=btn_log_in': '' } : {}));
    expect(await 먼저뜨는것(폰.driver, { 시작: 'id=btn_log_in', 홈: 'id=tab_home' })).toBe('시작');
  });
});

describe('권한창답하기', () => {
  it('권한 창이 떠 있으면 답에 맞는 단추를 누른다 — 「앱 사용 중에만 허용」도 허용이다', async () => {
    const 폰 = 가짜폰(() => ({ 'id=com.android.permissioncontroller:id/permission_allow_foreground_only_button': '', 'id=com.android.permissioncontroller:id/permission_deny_button': '' }));
    expect(await 권한창답하기(폰.driver, '허용')).toBe(true);
    expect(await 권한창답하기(폰.driver, '거부')).toBe(true);
    expect(폰.누른).toEqual(['id=com.android.permissioncontroller:id/permission_allow_foreground_only_button', 'id=com.android.permissioncontroller:id/permission_deny_button']);
  });

  it('안 뜨면 누르지 않고 false 다 — 데이터를 남긴 연결은 이미 답한 창이 안 뜬다', async () => {
    const 폰 = 가짜폰(() => ({}));
    expect(await 권한창답하기(폰.driver, '허용')).toBe(false);
    expect(폰.누른).toEqual([]);
  });
});

describe('토스트글', () => {
  it('상자가 글 없는 틀이면 그 안 글 칸을, 글이 있으면 상자의 글을 읽는다', async () => {
    expect(await 토스트글(가짜폰(() => ({ 'id=toast': '','id=toast android.widget.TextView': '저장했습니다' })).driver, 'id=toast')).toBe('저장했습니다');
    expect(await 토스트글(가짜폰(() => ({ '//android.widget.Toast': '복사됨' })).driver, '//android.widget.Toast')).toBe('복사됨');
  });

  // UiAutomator2 는 시스템 토스트를 화면 구조에 가짜 노드로 넣어 그 안에서 자식을 찾으면 오류다 — 글은 노드 자신에 있다 (MDA 작성 #16183 PROFEDIT-009)
  it('시스템 토스트는 안에서 자식을 찾으면 던져도 상자 자신의 글을 읽는다', async () => {
    const 폰 = 가짜폰(() => ({ '//android.widget.Toast': '미디어 캐시 지워짐' }));
    const 원래 = 폰.driver.$.bind(폰.driver);
    (폰.driver as unknown as { $: unknown }).$ = (선택자: string) => ({
      ...원래(선택자),
      $: () => ({ isExisting: () => Promise.reject(new Error('StaleObjectException')), getText: () => Promise.reject(new Error('StaleObjectException')) }),
    });
    expect(await 토스트글(폰.driver, '//android.widget.Toast')).toBe('미디어 캐시 지워짐');
  });

  it('읽는 사이 사라져 던지면 다시 읽고, 끝내 못 읽으면 빈 글이다', async () => {
    let 번 = 0;
    const 깜빡 = 가짜폰(() => ({
      'id=toast': () => {
        if (++번 < 3) throw new Error('stale element');
        return '담았습니다';
      },
    }));
    expect(await 토스트글(깜빡.driver, 'id=toast')).toBe('담았습니다');
    expect(await 토스트글(가짜폰(() => ({})).driver, 'id=toast')).toBe('');
  });
});

// UiAutomator2 는 시스템 토스트를 가짜 노드로 넣어 글만 읽히고, 토스트 글을 알림 뒤 3.5초만 들고 있다 (MDA 작성 #16248 TP-218 · 020)
describe('시스템 토스트 읽기', () => {
  it('displayed 를 묻지 않고 있는지만 본다. 물으면 stale 오류라 떠 있어도 못 봤다', async () => {
    const 뜬폰 = () => 가짜폰(() => ({ [시스템토스트]: '이 링크는 앱에서 지원하지 않습니다.' })).driver;
    expect(await 보이나(뜬폰(), 시스템토스트)).toBe(true);
    expect(await 먼저뜨는것(뜬폰(), { 창: 'id=android:id/message', 토스트: 시스템토스트 })).toBe('토스트');
    expect(await 뜰때까지(뜬폰(), 시스템토스트)).toBe(true);
    expect(await 사라질때까지(뜬폰(), 시스템토스트)).toBe(false);
    expect(await 사라질때까지(가짜폰(() => ({})).driver, 시스템토스트)).toBe(true);
  });

  it('움직이는 화면에서도 읽게 읽는 동안만 화면 idle 대기를 끈다. 기다리는 사이 토스트가 사라진다', async () => {
    const 움직이는폰 = () => 가짜폰((멈춤): Record<string, string> => (멈춤 === 0 ? { [시스템토스트]: '미디어 캐시 지워짐' } : {}));
    const 폰 = 움직이는폰();
    expect(await 토스트글(폰.driver, 시스템토스트)).toBe('미디어 캐시 지워짐');
    expect(폰.설정).toEqual([{ waitForIdleTimeout: 0 }, { waitForIdleTimeout: 10_000 }]);
    expect(await 글자들(움직이는폰().driver, 시스템토스트)).toEqual(['미디어 캐시 지워짐']);
    expect(await 보이나(움직이는폰().driver, 시스템토스트)).toBe(true);
    expect(await 먼저뜨는것(움직이는폰().driver, { 창: 'id=android:id/message', 토스트: 시스템토스트 })).toBe('토스트');
    expect(await 뜰때까지(움직이는폰().driver, 시스템토스트)).toBe(true);
  });

  it('앱이 그린 토스트 · 화면 요소(id) · 토스트 아래 자식 주소는 지금처럼 displayed 를 보고 화면 idle 대기를 건드리지 않는다', async () => {
    const 폰 = 가짜폰(() => ({ 'id=snackbar_text': '저장했습니다' }));
    expect(await 토스트글(폰.driver, 'id=snackbar_text')).toBe('저장했습니다');
    expect(await 먼저뜨는것(폰.driver, { 스낵바: 'id=snackbar_text' })).toBe('스낵바');
    expect(await 보이나(폰.driver, 'id=snackbar_text')).toBe(true);
    expect(await 글자들(폰.driver, 'id=snackbar_text')).toEqual(['저장했습니다']);
    expect(await 보이나(폰.driver, `${시스템토스트}/android.widget.TextView`)).toBe(false);
    expect(폰.설정).toEqual([]);
    expect(await 보이나(폰.driver, `${시스템토스트}[@text="저장했습니다"]`)).toBe(false);
    expect(폰.설정).toEqual([{ waitForIdleTimeout: 0 }, { waitForIdleTimeout: 10_000 }]);
  });

  it('idle 대기 설정이 던져도(연결 끊김) 기다리는 부품은 던지지 않고 못 본 것으로 돌려준다', async () => {
    const 폰 = 가짜폰(() => ({ [시스템토스트]: '복사됨' }));
    (폰.driver as unknown as { updateSettings: () => Promise<void> }).updateSettings = () => Promise.reject(new Error('연결이 끊겼다'));
    expect(await 뜰때까지(폰.driver, 시스템토스트)).toBe(false);
    expect(await 사라질때까지(폰.driver, 시스템토스트)).toBe(false);
    expect(await 먼저뜨는것(폰.driver, { 토스트: 시스템토스트 })).toBeUndefined();
    expect(await 토스트글(폰.driver, 시스템토스트)).toBe('');
  });
});

describe('움직이는화면에서', () => {
  it('구간 동안만 낮추고 끝나면 기본값으로 되돌린다 — 던져도 되돌린다', async () => {
    const 폰 = 가짜폰(() => ({}));
    expect(await 움직이는화면에서(폰.driver, async () => '값')).toBe('값');
    await expect(움직이는화면에서(폰.driver, async () => Promise.reject(new Error('본문 실패')), 0)).rejects.toThrow('본문 실패');
    expect(폰.설정).toEqual([{ waitForIdleTimeout: 1000 }, { waitForIdleTimeout: 10_000 }, { waitForIdleTimeout: 0 }, { waitForIdleTimeout: 10_000 }]);
  });

  it('겹쳐 쓰면 안쪽이 끝날 때 바깥 구간의 값으로 돌아간다', async () => {
    const 폰 = 가짜폰(() => ({}));
    await 움직이는화면에서(폰.driver, () => 움직이는화면에서(폰.driver, async () => undefined, 0), 2000);
    expect(폰.설정).toEqual([{ waitForIdleTimeout: 2000 }, { waitForIdleTimeout: 0 }, { waitForIdleTimeout: 2000 }, { waitForIdleTimeout: 10_000 }]);
  });

  it('되돌리기가 실패해도 본문의 실패 까닭을 덮지 않는다', async () => {
    const 폰 = 가짜폰(() => ({}));
    let 번 = 0;
    (폰.driver as unknown as { updateSettings: () => Promise<void> }).updateSettings = async () => {
      if (++번 > 1) throw new Error('연결이 끊겼다');
    };
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(움직이는화면에서(폰.driver, async () => Promise.reject(new Error('본문 실패')))).rejects.toThrow('본문 실패');
    expect(알림).toHaveBeenCalledWith('[kit] 화면 멈춤 기다림을 되돌리지 못했다: 연결이 끊겼다');
    알림.mockRestore();
  });
});

describe('모든창에서', () => {
  it('구간 동안만 다른 창까지 읽고 완료되면 원래대로 둔다. 던져도 같다', async () => {
    const 폰 = 가짜폰(() => ({}));
    expect(await 모든창에서(폰.driver, async () => '값')).toBe('값');
    await expect(모든창에서(폰.driver, async () => Promise.reject(new Error('본문 실패')))).rejects.toThrow('본문 실패');
    expect(폰.설정).toEqual([{ enableMultiWindows: true }, { enableMultiWindows: false }, { enableMultiWindows: true }, { enableMultiWindows: false }]);
  });

  it('원래대로 두기가 실패해도 본문의 실패 이유를 덮지 않는다', async () => {
    const 폰 = 가짜폰(() => ({}));
    let 번 = 0;
    (폰.driver as unknown as { updateSettings: () => Promise<void> }).updateSettings = async () => {
      if (++번 > 1) throw new Error('연결이 끊겼다');
    };
    const 알림 = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(모든창에서(폰.driver, async () => Promise.reject(new Error('본문 실패')))).rejects.toThrow('본문 실패');
    expect(알림).toHaveBeenCalledOnce();
    알림.mockRestore();
  });
});

describe('칸에적기 · 두번누르기', () => {
  it('비우고 적는다 — 빈 글이면 비우기만 한다', async () => {
    const 칸 = { clearValue: vi.fn(), addValue: vi.fn() };
    await 칸에적기(칸 as unknown as 앱요소, '홍길동');
    await 칸에적기(칸 as unknown as 앱요소, '');
    expect(칸.clearValue).toHaveBeenCalledTimes(2);
    expect(칸.addValue.mock.calls).toEqual([['홍길동']]);
  });

  it('2,000자 넘는 글은 나누지 않고 한 번에 바꿔 넣는다 — 나눠 이어 붙이면 A32 가 조각마다 앞 글을 없애 10,000자가 2,000자로 남았다(MDA 작성 #16262 TP-014)', async () => {
    const 칸 = { elementId: '칸1', clearValue: vi.fn(), addValue: vi.fn(), executeScript: vi.fn() };
    const 글 = `${'가'.repeat(9_999)}😀`;
    await 칸에적기(칸 as unknown as 앱요소, 글);
    expect(칸.clearValue).toHaveBeenCalledTimes(1);
    expect(칸.addValue).not.toHaveBeenCalled();
    expect(칸.executeScript.mock.calls).toEqual([['mobile: replaceElementValue', [{ elementId: '칸1', text: 글 }]]]);
  });

  it('한 요청에 못 싣는 글은 넣지 않고 던진다 — 폰의 UiAutomator2 가 요청을 64KB 까지만 받는다', async () => {
    const 칸 = { elementId: '칸1', clearValue: vi.fn(), addValue: vi.fn(), executeScript: vi.fn() };
    await expect(칸에적기(칸 as unknown as 앱요소, '가'.repeat(20_001))).rejects.toThrow('한 번에 넣을 수 있는 글');
    expect(칸.executeScript).not.toHaveBeenCalled();
  });

  it('하나라도 눌렸으면 넘어가고 둘 다 실패했을 때만 던진다', async () => {
    const 한번만 = { click: vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('화면이 넘어갔다')) };
    await expect(두번누르기(한번만 as unknown as 앱요소)).resolves.toBeUndefined();
    const 둘다 = { click: vi.fn().mockRejectedValue(new Error('요소 없음')) };
    await expect(두번누르기(둘다 as unknown as 앱요소)).rejects.toThrow('요소 없음');
  });
});
