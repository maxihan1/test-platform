// 테스트 수정 묶음의 실행 직전 사본 남기기와 고장 내 보기 뒤 · 작성 완료 때 복원 검사
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { 사본과실행, 사본남기기, 사본으로복원 } from './authoring-fix-snapshot.js';

const 폴더들: string[] = [];
const 새폴더 = () => {
  const f = mkdtempSync(join(tmpdir(), 'xfs-'));
  폴더들.push(f);
  return f;
};
afterAll(() => {
  for (const f of 폴더들) rmSync(f, { recursive: true, force: true });
});

const 파일 = 'mda/A.spec.ts';
const 준비 = () => {
  const 트리 = 새폴더();
  const 기록 = 새폴더();
  mkdirSync(join(트리, 'tests', 'mda'), { recursive: true });
  const 길 = (f = 파일) => join(트리, 'tests', f);
  return { 트리, 기록, 길, 쓰기: (내용: string | Buffer, f = 파일) => writeFileSync(길(f), 내용), 읽기: () => readFileSync(길()) };
};

describe('사본과실행', () => {
  it('보통 실행이 실행 직전에 남긴 내용으로, 고장 내 보기는 끝나면 바이트 그대로 복원한다', async () => {
    const { 트리, 기록, 쓰기, 읽기 } = 준비();
    const 고친 = Buffer.from('verify("이름", "B");\r\n\u{1F600}', 'utf8');
    쓰기(고친);
    사본남기기(기록, 트리, [파일]);
    쓰기('verify("이름", "고장");');
    expect(await 사본과실행(기록, 트리, [파일], true, async () => 1)).toBe(1);
    expect(읽기().equals(고친)).toBe(true);
  });

  it('고장 내 보기가 오류로 끝나도 복원한다', async () => {
    const { 트리, 기록, 쓰기, 읽기 } = 준비();
    쓰기('고친');
    사본남기기(기록, 트리, [파일]);
    쓰기('고장');
    await expect(
      사본과실행(기록, 트리, [파일], true, async () => {
        throw new Error('끊김');
      }),
    ).rejects.toThrow('끊김');
    expect(읽기().toString()).toBe('고친');
  });

  it('보통 실행 부름만으로는 사본을 남기지 않는다. 케이스를 실행하지 못한 부름 뒤에는 남긴 내용이 없어 고장 내 보기를 실행하지 않고 거절한다', async () => {
    const { 트리, 기록, 쓰기 } = 준비();
    쓰기('실행하지 못한 수정');
    expect(await 사본과실행(기록, 트리, [파일], false, async () => 4)).toBe(4);
    쓰기('고장');
    const 일 = vi.fn(async () => 0);
    expect(await 사본과실행(기록, 트리, [파일], true, 일)).toBe(2);
    expect(일).not.toHaveBeenCalled();
  });
});

describe('사본남기기 · 사본으로복원', () => {
  it('작성이 완료될 때 마지막 보통 실행 뒤에 변경된 파일만 복원하고 수정 시각을 사본을 남긴 때로 맞춘다', () => {
    const { 트리, 기록, 길, 쓰기, 읽기 } = 준비();
    쓰기('고친');
    쓰기('그대로', 'mda/B.spec.ts');
    사본남기기(기록, 트리, [파일, 'mda/B.spec.ts']);
    const 남긴때 = new Date('2026-12-18T01:00:00Z');
    utimesSync(join(기록, 'fix-snapshot', 파일), 남긴때, 남긴때);
    쓰기('실행하지 않은 수정');
    expect(사본으로복원(기록, 트리)).toEqual([파일]);
    expect(읽기().toString()).toBe('고친');
    expect(statSync(길()).mtimeMs).toBe(남긴때.getTime());
  });

  it('자식이 사본 자리에 둔 링크를 따라가지 않는다. 남길 때 남의 파일을 덮지 않고, 복원할 때 남의 파일을 읽지 않는다', () => {
    const { 트리, 기록, 쓰기, 읽기 } = 준비();
    const 남의것 = join(새폴더(), '비밀.txt');
    writeFileSync(남의것, '남의 것');
    mkdirSync(join(기록, 'fix-snapshot', 'mda'), { recursive: true });
    symlinkSync(남의것, join(기록, 'fix-snapshot', 파일));
    쓰기('고친');
    expect(사본으로복원(기록, 트리)).toEqual([]);
    expect(읽기().toString()).toBe('고친');

    사본남기기(기록, 트리, [파일]);
    expect(readFileSync(남의것, 'utf8')).toBe('남의 것');
    expect(readFileSync(join(기록, 'fix-snapshot', 파일), 'utf8')).toBe('고친');
  });
});
