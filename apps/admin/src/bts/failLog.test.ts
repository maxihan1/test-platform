// 실패 등록이 이슈에 싣는 logcat 오류 줄 선택 (도메인/BTS "버그 바퀴")

import { describe, expect, it } from 'vitest';

import { logcat오류줄, 폰로그상한 } from './failLog.js';

const 줄 = (pid: number, 수준: string, 태그: string, 글: string): string => `11-04 10:00:01.000  ${String(pid)}  ${String(pid)} ${수준} ${태그}: ${글}`;
const 앱시작 = '11-04 10:00:00.100  1459  1568 I ActivityManager: Start proc 4321:com.demo.app/u0a352 for next-top-activity {com.demo.app/.Main}';

describe('logcat 오류 줄', () => {
  it('앱이 뜬 줄로 앱 PID 를 찾아 그 PID 의 E · F 줄과 시스템이 앱을 두고 남긴 ANR · 크래시 줄만 고른다 — 남의 앱 오류 · 앱의 I · W 줄 · 화면 합성 줄은 뺀다', () => {
    const 글 = [
      앱시작,
      '11-04 10:00:00.200  1459  1568 I ActivityManager: Start proc 4400:com.demo.app:push/u0a352 for service {com.demo.app/.Push}',
      줄(3110, 'E', 'adbd', 'failed to connect'),
      줄(4321, 'W', 'DemoApp', '느리다'),
      줄(4321, 'E', 'DemoApp', '주문 저장 실패'),
      줄(4400, 'E', 'Push', '토큰 없음'),
      줄(1120, 'E', 'SurfaceFlinger', 'alpha changed - Surface(name=com.demo.app/.Main)'),
      줄(1459, 'E', 'ActivityManager', 'ANR in com.demo.app'),
      줄(9000, 'F', 'DEBUG', 'pid: 4321, name: demo  >>> com.demo.app <<<'),
    ].join('\n');
    expect(logcat오류줄(글)).toEqual({
      줄: [
        줄(4321, 'E', 'DemoApp', '주문 저장 실패'),
        줄(4400, 'E', 'Push', '토큰 없음'),
        줄(1459, 'E', 'ActivityManager', 'ANR in com.demo.app'),
        줄(9000, 'F', 'DEBUG', 'pid: 4321, name: demo  >>> com.demo.app <<<'),
      ],
      더: 0,
    });
  });

  it('FATAL 이 있으면 거기서부터, 없으면 끝에서부터 상한까지 싣고 못 실은 수를 센다', () => {
    const 앞 = Array.from({ length: 5 }, (_, i) => 줄(4321, 'E', 'DemoApp', `앞 오류 ${String(i)}`));
    const 죽음 = [줄(4321, 'E', 'AndroidRuntime', 'FATAL EXCEPTION: main'), ...Array.from({ length: 12 }, (_, i) => 줄(4321, 'E', 'AndroidRuntime', `\tat a.b${String(i)}`))];
    const 죽음결과 = logcat오류줄([앱시작, ...앞, ...죽음].join('\n'));
    expect(죽음결과.줄[0]).toContain('FATAL EXCEPTION: main');
    expect(죽음결과.줄).toHaveLength(폰로그상한);
    expect(죽음결과.더).toBe(앞.length + 죽음.length - 폰로그상한);

    const 많음 = Array.from({ length: 15 }, (_, i) => 줄(4321, 'E', 'DemoApp', `오류 ${String(i)}`));
    expect(logcat오류줄([앱시작, ...많음].join('\n'))).toEqual({ 줄: 많음.slice(-폰로그상한), 더: 5 });
  });

  it('앱이 뜬 줄이 없으면 누구 것이든 F 수준 · FATAL 줄만 고른다 — 줄은 자르지 않는다(가린 뒤에 본문이 자른다)', () => {
    const 긴줄 = 줄(88, 'E', 'AndroidRuntime', `FATAL EXCEPTION: ${'x'.repeat(600)}`);
    const 결과 = logcat오류줄([줄(3110, 'E', 'adbd', 'failed'), 줄(77, 'F', 'libc', 'Fatal signal 11'), 긴줄].join('\n'));
    expect(결과).toEqual({ 줄: [긴줄], 더: 1 });
  });

  it('Android 9 까지의 「for activity」 도 앱으로 보고, 패키지 이름이 앞부분만 같은 남의 앱 줄은 잡지 않는다', () => {
    const 글 = [
      '11-04 10:00:00.100  1459  1568 I ActivityManager: Start proc 4321:com.demo.app/u0a352 for activity com.demo.app/.Main',
      줄(4321, 'E', 'DemoApp', '주문 저장 실패'),
      줄(1459, 'E', 'ActivityManager', 'ANR in com.demo.app.ops'),
      줄(1459, 'E', 'ActivityManager', 'ANR in com.demo.app'),
    ].join('\n');
    expect(logcat오류줄(글).줄).toEqual([줄(4321, 'E', 'DemoApp', '주문 저장 실패'), 줄(1459, 'E', 'ActivityManager', 'ANR in com.demo.app')]);
  });
});
