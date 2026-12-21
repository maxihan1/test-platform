// 배운 조작 도우미 이어 쓰기 — 남기기 · 없는 것만 가져오기 · 링크와 비밀번호 거르기 (도메인/게임 §3.10 「게임 배우기」)
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 도우미가져오기, 도우미남기기, 도우미넘기기, 도우미잇기, type 도우미자리 } from './authoring-learn-helpers.js';

let 뿌리 = '';
beforeEach(() => void (뿌리 = mkdtempSync(join(tmpdir(), 'learn-helpers-'))));
afterEach(() => rmSync(뿌리, { recursive: true, force: true }));

const 자리 = (번호: number): 도우미자리 => ({ 바탕: 뿌리, 접두사: 'CGP', 트리: join(뿌리, `author-${번호}`, 'tree'), 폴더: 'cgp' });
const 도우미폴더 = (o: 도우미자리): string => join(o.트리, 'tests', 'cgp', 'helpers');
const 새트리 = (번호: number, 파일: Record<string, string> = {}): 도우미자리 => {
  const o = 자리(번호);
  mkdirSync(join(o.트리, 'tests'), { recursive: true });
  for (const [이름, 글] of Object.entries(파일)) {
    mkdirSync(도우미폴더(o), { recursive: true });
    writeFileSync(join(도우미폴더(o), 이름), 글);
  }
  return o;
};

describe('조작 도우미 이어 쓰기', () => {
  it('앞 작성의 도우미를 다음 작성의 새 트리에 가져온다 — 트리에 있는 것은 안 덮는다', () => {
    const 앞 = 새트리(1, { 'stage.helper.ts': '앞 판', 'menu.helper.ts': '앞 메뉴', 'note.txt': 'ㄱ' });
    expect(도우미남기기(앞, [])).toEqual(['menu.helper.ts', 'stage.helper.ts']);
    const 뒤 = 새트리(2, { 'menu.helper.ts': 'main 메뉴' });
    expect(도우미가져오기(뒤, null)).toEqual(['stage.helper.ts']);
    expect(readFileSync(join(도우미폴더(뒤), 'stage.helper.ts'), 'utf8')).toBe('앞 판');
    expect(readFileSync(join(도우미폴더(뒤), 'menu.helper.ts'), 'utf8')).toBe('main 메뉴');
    expect(existsSync(join(도우미폴더(뒤), 'note.txt'))).toBe(false);
    // 도우미 폴더가 없는 새 트리에는 만들어 준다 · 다른 애플리케이션 것은 안 가져온다
    expect(도우미가져오기(새트리(3), null)).toEqual(['menu.helper.ts', 'stage.helper.ts']);
    expect(도우미가져오기({ ...새트리(4), 접두사: 'ARG' }, null)).toEqual([]);
  });

  it('더 나아진 것으로 바꿔 남긴다', () => {
    도우미남기기(새트리(1, { 'stage.helper.ts': '옛것' }), []);
    도우미남기기(새트리(2, { 'stage.helper.ts': '새것' }), []);
    expect(도우미가져오기(새트리(3), null)).toEqual(['stage.helper.ts']);
    expect(readFileSync(join(도우미폴더(자리(3)), 'stage.helper.ts'), 'utf8')).toBe('새것');
  });

  it('AI 가 지운 것은 다음에 되살리지 않고, 임시 도우미(draft-)는 남기지 않는다', () => {
    도우미남기기(새트리(1, { 'stage.helper.ts': 'ㄱ', 'try1.helper.ts': 'ㄱ' }), []);
    expect(도우미남기기(새트리(2, { 'stage.helper.ts': 'ㄱ', 'draft-x.helper.ts': 'ㄱ' }), [])).toEqual(['stage.helper.ts']);
    expect(도우미가져오기(새트리(3), null)).toEqual(['stage.helper.ts']);
  });

  it('이번 작성이 가져오지 못한 도우미는 끝에 남길 때 지우지 않고, 트리에 있다가 AI 가 지운 것만 지운다', () => {
    도우미남기기(새트리(1, { 'hud.helper.ts': "import { 창 } from '../pages/hud.page.js';\n", 'pos.helper.ts': 'ㄱ', 'menu.helper.ts': 'ㄴ' }), []);
    const 저장 = join(뿌리, 'game-helpers', 'CGP');
    const 뒤 = 새트리(2);
    const 받음 = 도우미잇기(2, 뒤, null, true);
    expect(받음).toEqual({ 가져온: ['menu.helper.ts', 'pos.helper.ts'], 지킬: new Set(['hud.helper.ts']) });
    rmSync(join(도우미폴더(뒤), 'pos.helper.ts'));
    도우미넘기기(뒤, [], 받음?.지킬);
    expect(readdirSync(저장).sort()).toEqual(['hud.helper.ts', 'menu.helper.ts']);
    // 이어받은 폴더는 가져오지 않고, 트리에 없는 저장본만 지킨다
    const 이어 = 새트리(3, { 'menu.helper.ts': 'ㄴ' });
    const 이어받음 = 도우미잇기(3, 이어, null, false);
    expect(이어받음).toEqual({ 가져온: [], 지킬: new Set(['hud.helper.ts']) });
    // 지키던 이름도 트리에 한 번 나타난 뒤 지우면 저장본에서 지운다
    writeFileSync(join(도우미폴더(이어), 'hud.helper.ts'), '새 hud');
    도우미넘기기(이어, [], 이어받음?.지킬);
    rmSync(join(도우미폴더(이어), 'hud.helper.ts'));
    도우미넘기기(이어, [], 이어받음?.지킬);
    expect(readdirSync(저장)).toEqual(['menu.helper.ts']);
  });

  it('가져다 쓰는 파일이 새 트리에 없는 도우미는 가져오지 않는다 — 그것을 쓰던 도우미도', () => {
    도우미남기기(새트리(1, {
      'hud.helper.ts': "import { 창 } from '../pages/hud.page.js';\n",
      'play.helper.ts': "import { 읽기 } from './hud.helper.js';\n",
      'walk.helper.ts': "import type { GameDriver } from '@platform/kit';\nimport { 위치 } from './pos.helper.js';\n",
      'pos.helper.ts': 'ㄱ',
    }), []);
    expect(도우미가져오기(새트리(2), null)).toEqual(['pos.helper.ts', 'walk.helper.ts']);
    const 있는 = 새트리(3);
    mkdirSync(join(있는.트리, 'tests', 'cgp', 'pages'), { recursive: true });
    writeFileSync(join(있는.트리, 'tests', 'cgp', 'pages', 'hud.page.ts'), 'ㄱ');
    expect(도우미가져오기(있는, null)).toEqual(['hud.helper.ts', 'play.helper.ts', 'pos.helper.ts', 'walk.helper.ts']);
  });

  it('비밀번호가 든 파일 · 링크는 남기지 않고, 링크로 바꾼 폴더에는 쓰지 않는다', () => {
    const 앞 = 새트리(1, { 'a.helper.ts': 'pw-secret-1', 'b.helper.ts': 'ㄱ' });
    writeFileSync(join(뿌리, '밖'), '밖');
    symlinkSync(join(뿌리, '밖'), join(도우미폴더(앞), 'c.helper.ts'));
    expect(도우미남기기(앞, ['pw-secret-1'])).toEqual(['b.helper.ts']);
    const 뒤 = 새트리(2);
    mkdirSync(join(뿌리, '남의것'));
    symlinkSync(join(뿌리, '남의것'), join(뒤.트리, 'tests', 'cgp'));
    expect(도우미가져오기(뒤, null)).toEqual([]);
    expect(existsSync(join(뿌리, '남의것', 'helpers'))).toBe(false);
    expect(도우미남기기(뒤, [])).toEqual([]);
  });
});
