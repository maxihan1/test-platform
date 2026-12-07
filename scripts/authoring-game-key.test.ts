// 게임 화면 파일 열쇠의 무늬(`:n` · `game:*`)가 찾은 화면을 덮는지 본다 (도메인/작성 §3.6 「세는 방식」)

import { describe, expect, it } from 'vitest';

import { 틀닿나, 틀덮나, 틀케이스 } from './authoring-crawl-rules.js';
import { 여는주소들 } from '../apps/admin/src/catalog/screenMap.js';
import { 닿는찾은화면, 빈창인가, 장면뿌리들, 지나는장면첫화면 } from './authoring-game-key.js';

describe('게임 화면 열쇠 무늬 — 케이스 주소가 표시한 자리만 넓게 본다', () => {
  it('이름 안 :n 은 그 자리 숫자 아무거나와 맞는다 — 던전마다 바뀌는 번호', () => {
    const 파일 = new Set(['game:BossRoom/PlayerAvatar:n/AvatarGraphics:n/fx_TankAttack1(Clone)']);
    expect(틀닿나('game:BossRoom/PlayerAvatar69/AvatarGraphics69/fx_TankAttack1(Clone)', 파일)).toBe(true);
    expect(틀닿나('game:BossRoom/PlayerAvatar7/AvatarGraphics37/fx_TankAttack1(Clone)', 파일)).toBe(true);
    expect(틀닿나('game:BossRoom/PlayerAvatar/AvatarGraphics69/fx_TankAttack1(Clone)', 파일)).toBe(false);
    expect(틀닿나('game:CharSelect/PlayerAvatar69/AvatarGraphics69/fx_TankAttack1(Clone)', 파일)).toBe(false);
    expect(틀닿나('game:BossRoom/PlayerAvatar69/AvatarGraphics69/fx_TankSkill1(Clone)', 파일)).toBe(false);
  });

  it('장면 자리 * 는 어느 장면의 같은 경로든 덮는다 — 장면이 바뀌어도 같은 Showcase HUD 창', () => {
    const 파일 = new Set(['game:*/Showcase HUD/Window 상점']);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 상점', 파일)).toBe(true);
    expect(틀닿나('game:CharSelect/Showcase HUD/Window 상점', 파일)).toBe(true);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 상점/Panel 상점', 파일)).toBe(false);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 가방', 파일)).toBe(false);
  });

  it('표시가 없으면 지금처럼 글자가 같아야 한다 — Window 1 이 Window 2 를 덮지 않고 장면도 같아야 한다', () => {
    expect(틀닿나('game:CharSelect/Showcase HUD/Window 2', new Set(['game:CharSelect/Showcase HUD/Window 1']))).toBe(false);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 상점', new Set(['game:CharSelect/Showcase HUD/Window 상점']))).toBe(false);
    expect(틀닿나('game:CharSelect/Showcase HUD/Window 상점', new Set(['game:CharSelect/Showcase HUD/Window 상점']))).toBe(true);
  });

  it('장면 첫 화면 · 장소 · 뒤에 글자가 붙은 :n 은 무늬로 읽지 않는다', () => {
    expect(틀닿나('game:BossRoom', new Set(['game:*']))).toBe(false);
    expect(틀닿나('game:World/zone:Town', new Set(['game:*/zone:Town']))).toBe(false);
    expect(틀닿나('game:World/zone:3', new Set(['game:World/zone:n']))).toBe(false);
    expect(틀닿나('game:World/Gate:north', new Set(['game:World/Gate:north']))).toBe(true);
    expect(틀닿나('game:World/Gate:5orth', new Set(['game:World/Gate:north']))).toBe(false);
    expect(틀닿나('game:nightmare/Canvas', new Set(['game:nightmare/Canvas']))).toBe(true);
    expect(틀닿나('game:nx/Canvas', new Set(['game:n/Canvas']))).toBe(false);
    expect(틀닿나('game:Lobby/Rank1위', new Set(['game:Lobby/Rank:n위']))).toBe(false);
    expect(틀닿나('game:Lobby/Rank:n위', new Set(['game:Lobby/Rank:n위']))).toBe(true);
  });

  it('장면 자리가 * 인 화면 파일의 요소 주소도 * 로 이어 어느 장면이든 덮는다 — 그 창 안 요소라서', () => {
    const 글 = [
      'export class 상점창 {',
      "  static readonly 주소 = 'game:*/Showcase HUD/Window 상점';",
      "  static readonly 사기 = '/Showcase HUD/Window 상점/Panel 상점/Button 사기';",
      '}',
    ].join('\n');
    const 여는 = 여는주소들(글);
    expect(여는).toEqual(['game:*/Showcase HUD/Window 상점/Panel 상점/Button 사기']);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 상점/Panel 상점/Button 사기', new Set(여는))).toBe(true);
    expect(틀닿나('game:BossRoom/Showcase HUD/Window 상점/Panel 상점/Button 팔기', new Set(여는))).toBe(false);
  });

  it('창 안 요소를 읽으면 그 창도 확인한 것이다(틀덮나) — 장면 첫 화면 · 장면 바로 아래 뿌리 · 장소는 빼고 무늬와 같이 돈다', () => {
    const 파일 = new Set([
      'game:CharSelect/CharacterSelectCanvas/ClassInfoBox/HideAllTheseWhenNoClass/CurrentClass (TMP)',
      'game:*/Showcase HUD/Window 상점/Panel 상점/Button 사기',
      'game:BossRoom/PlayerAvatar:n/AvatarGraphics:n/fx_TankAttack1(Clone)',
    ]);
    expect(틀덮나('game:CharSelect/CharacterSelectCanvas/ClassInfoBox/HideAllTheseWhenNoClass', 파일)).toBe(true);
    expect(틀덮나('game:CharSelect/CharacterSelectCanvas/ClassInfoBox', 파일)).toBe(true);
    expect(틀덮나('game:CharSelect/CharacterSelectCanvas', 파일)).toBe(false);
    expect(틀덮나('game:CharSelect', 파일)).toBe(false);
    expect(틀덮나('game:CharSelect/CharacterSelectCanvas/ClassInfo', 파일)).toBe(false);
    expect(틀덮나('game:BossRoom/CharacterSelectCanvas/ClassInfoBox', 파일)).toBe(false);
    expect(틀덮나('game:BossRoom/Showcase HUD/Window 상점/Panel 상점', 파일)).toBe(true);
    expect(틀덮나('game:Lobby/Showcase HUD/Window 상점', 파일)).toBe(true);
    expect(틀덮나('game:Lobby/Showcase HUD', 파일)).toBe(false);
    expect(틀덮나('game:BossRoom/PlayerAvatar69/AvatarGraphics69', 파일)).toBe(true);
    expect(틀덮나('game:BossRoom/PlayerAvatar69', 파일)).toBe(false);
    expect(틀덮나('game:BossRoom/zone:BossArena', new Set(['game:BossRoom/zone:BossArena/Gate']))).toBe(false);
    expect(틀덮나('game:Lobby/Canvas/Timezone', new Set(['game:Lobby/Canvas/Timezone/Label']))).toBe(true);
  });

  it('같은 화면을 찾는 곳(틀닿나 · 틀케이스)은 위 창으로 넓히지 않는다 — 위 창이 바뀌어도 그 안 케이스 전부가 바뀐 화면 케이스가 되지 않게', () => {
    const 파일 = new Set(['game:CharSelect/CharacterSelectCanvas/Tooltip/Text (TMP)']);
    expect(틀닿나('game:CharSelect/CharacterSelectCanvas/Tooltip', 파일)).toBe(false);
    expect(틀덮나('game:CharSelect/CharacterSelectCanvas/Tooltip', 파일)).toBe(true);
    const 지도 = new Map([['game:CharSelect/CharacterSelectCanvas/Tooltip/Text (TMP)', ['BRP-FN-011']]]);
    expect(틀케이스('game:CharSelect/CharacterSelectCanvas/Tooltip', 지도)).toBeUndefined();
  });

  it('닿는찾은화면 — 호환성이 게임 여는 주소 대신 셀 찾은 화면(같음 · 무늬 · 조상 창)', () => {
    const 찾은 = new Set(['game:BossRoom/Showcase HUD/Window 상점', 'game:CharSelect/CharacterSelectCanvas/Tooltip', 'game:CharSelect']);
    expect(닿는찾은화면('game:*/Showcase HUD/Window 상점/Panel 상점/Button 사기', 찾은)).toEqual(['game:BossRoom/Showcase HUD/Window 상점']);
    expect(닿는찾은화면('game:CharSelect/CharacterSelectCanvas/Tooltip/Text (TMP)', 찾은)).toEqual(['game:CharSelect/CharacterSelectCanvas/Tooltip']);
    expect(닿는찾은화면('game:CharSelect/Other/Text', 찾은)).toEqual([]);
  });

  it('앱 열쇠는 무늬를 안 탄다 — 게임 무늬 틀이 있어도 글자가 같아야 한다', () => {
    expect(틀닿나('app:.Main/홈', new Set(['game:*/홈', 'app:.Main/설정']))).toBe(false);
  });

  it('닿는찾은화면 — 무늬 틀이 닿는 찾은 화면을 낸다', () => {
    const 찾은 = new Set(['game:BossRoom/Showcase HUD/Window 상점', 'game:BossRoom/PlayerAvatar69/AvatarGraphics69']);
    expect(닿는찾은화면('game:*/Showcase HUD/Window 상점', 찾은)).toEqual(['game:BossRoom/Showcase HUD/Window 상점']);
    expect(닿는찾은화면('game:BossRoom/PlayerAvatar:n/AvatarGraphics:n', 찾은)).toEqual(['game:BossRoom/PlayerAvatar69/AvatarGraphics69']);
    expect(닿는찾은화면('game:*/Showcase HUD/Window 가방', 찾은)).toEqual([]);
  });

  it('틀케이스 — 무늬가 덮는 화면 파일 틀의 케이스도 모은다', () => {
    const 지도 = new Map([
      ['game:*/Showcase HUD/Window 상점', ['BRM-FN-010']],
      ['game:BossRoom/Showcase HUD/Window 상점', ['BRM-FN-011']],
      ['game:BossRoom/PlayerAvatar:n/AvatarGraphics:n/fx_TankAttack1(Clone)', ['BRM-FN-020']],
    ]);
    expect(틀케이스('game:BossRoom/Showcase HUD/Window 상점', 지도)).toEqual(['BRM-FN-010', 'BRM-FN-011']);
    expect(틀케이스('game:CharSelect/Showcase HUD/Window 상점', 지도)).toEqual(['BRM-FN-010']);
    expect(틀케이스('game:BossRoom/PlayerAvatar69/AvatarGraphics69/fx_TankAttack1(Clone)', 지도)).toEqual(['BRM-FN-020']);
    expect(틀케이스('game:BossRoom/Showcase HUD/Window 가방', 지도)).toBeUndefined();
  });
});

describe('게임 창 기록 본문 — 화면이 아닌 창 · 장면 첫 화면의 뿌리', () => {
  const 빈창 = ['# /MainMenu UI Canvas/GuideBook/TabFocus02', '# 연 곳: /MainMenu UI Canvas/GuideBook 의 Tab02', '', '## 정리', '- 탭 강조 그림이다'].join('\n');
  const 장면 = [
    '# scene:BossRoom3',
    '- BossRoomHudCanvas [주소=BossRoomHudCanvas]',
    '  - Text Score "0" [주소=Score]',
    '- Button Pause [주소=/Systems/Pause]',
    '- Showcase HUD [주소=/Showcase HUD[0]]',
  ].join('\n');

  it('빈창인가 — 정리 앞 본문에 글자 · 버튼 줄이 하나도 없으면 화면이 아니다', () => {
    expect(빈창인가(빈창)).toBe(true);
    expect(빈창인가('# /Lobby\n')).toBe(true);
    expect(빈창인가('# /GuideBook/Chapter02\n- Text Title "기본 조작" [주소=Title]\n')).toBe(false);
    expect(빈창인가('# /Old\n  - Button Close\n')).toBe(false);
  });

  it('장면뿌리들 — 맨 앞 줄의 이름 주소와 경로 주소의 첫 마디(순번은 뗀다)', () => {
    expect([...장면뿌리들(장면)].sort()).toEqual(['BossRoomHudCanvas', 'Showcase HUD', 'Systems']);
    expect([...장면뿌리들('# scene:Old\n- BossRoomHudCanvas\n')]).toEqual([]);
  });

  it('지나는장면첫화면 — 장면이 적힌 틀은 그 장면, * 틀은 장면 첫 화면 기록에 같은 뿌리가 있는 장면', () => {
    const 찾은 = new Set(['game:BossRoom3', 'game:BossRoom1_2', 'game:MainMenu', 'game:MainMenu/MainMenu UI Canvas/GuideBook']);
    const 뿌리 = new Map([
      ['game:BossRoom3', new Set(['BossRoomHudCanvas'])],
      ['game:BossRoom1_2', new Set(['BossRoomHudCanvas'])],
      ['game:MainMenu', new Set(['MainMenu UI Canvas'])],
    ]);
    expect(지나는장면첫화면('game:*/BossRoomHudCanvas/PauseRootPanel', 찾은, 뿌리)).toEqual(['game:BossRoom3', 'game:BossRoom1_2']);
    expect(지나는장면첫화면('game:MainMenu/MainMenu UI Canvas/GuideBook', 찾은, 뿌리)).toEqual(['game:MainMenu']);
    expect(지나는장면첫화면('game:*/Other', 찾은, 뿌리)).toEqual([]);
    expect(지나는장면첫화면('game:Tutorial/Canvas', 찾은, 뿌리)).toEqual([]);
    expect(지나는장면첫화면('game:MainMenu', 찾은, 뿌리)).toEqual([]);
    expect(지나는장면첫화면('game:MainMenu/zone:Town', 찾은, 뿌리)).toEqual([]);
    expect(지나는장면첫화면('game:*/zone:Town', 찾은, new Map([['game:BossRoom3', new Set(['zone:Town'])]]))).toEqual([]);
    expect(지나는장면첫화면('game:*/BossRoomHudCanvas:n/Score', 찾은, new Map([['game:BossRoom3', new Set(['BossRoomHudCanvas12'])]]))).toEqual(['game:BossRoom3']);
  });

  it('PC 에서 온 \\r\\n 기록 · 줄 끝 빈칸도 같은 본문이다', () => {
    expect([...장면뿌리들('# scene:Stage1\r\n- HudCanvas [주소=HudCanvas]  \r\n')]).toEqual(['HudCanvas']);
    expect(빈창인가('# /WindZone\r\n# 연 곳: scene:Stage1 의 Start\r\n')).toBe(true);
  });
});
