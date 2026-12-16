// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

import type { SettingsServiceRow } from './api.js';
import { 서비스 } from './Settings.fixture.js';
import { 설정메뉴 } from './SettingsMenu.js';
import type { 프로젝트줄 } from './settingsView.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const 이름들 = ['데모', '데모마켓', '마켓', '게임', '코디세이', 'Mastodon', 'Boss Room', 'Cats Go!'];
const 프로젝트들: 프로젝트줄[] = 이름들.map((name, i) => ({ id: i + 1, name, 앱수: 1 }));
const 앱들: SettingsServiceRow[] = 이름들.map((name, i) => ({ ...서비스, id: i + 1, projectId: i + 1, prefix: `ZM${String(i)}`, name: `${name} 웹` }));
앱들[5] = { ...앱들[5]!, prefix: 'MDA', name: 'Mastodon Android 앱' };

function 그리기(프로젝트 = 프로젝트들, 고른 = 'MDA') {
  return render(<설정메뉴 프로젝트들={프로젝트} 서비스들={앱들} 고른={고른} 고른프로젝트={undefined} 지금프로젝트={6} 계정수={3} 대기수={0} />);
}

const 프로젝트이름들 = () => [...document.querySelectorAll('.set-nav > a[href^="#/settings/project-"]:not(.set-nav-add) .set-nav-name')].map((el) => el.textContent);

describe('설정 메뉴 › 프로젝트가 많을 때', () => {
  it('8개 이상이면 검색 칸이 서고, 프로젝트 · 애플리케이션 이름 · 접두사로 좁히며 맞은 프로젝트를 펼친다', () => {
    그리기();
    const 칸 = screen.getByRole('searchbox', { name: '프로젝트 · 애플리케이션 검색' });
    expect(프로젝트이름들()).toHaveLength(8);

    fireEvent.change(칸, { target: { value: '마켓' } });
    expect(프로젝트이름들()).toEqual(['데모마켓', '마켓']);
    expect(screen.getByText('데모마켓 웹')).toBeTruthy();

    fireEvent.change(칸, { target: { value: 'mda' } });
    expect(프로젝트이름들()).toEqual(['Mastodon']);

    fireEvent.change(칸, { target: { value: '없는 이름' } });
    expect(프로젝트이름들()).toEqual([]);
    expect(screen.getByText('맞는 프로젝트가 없습니다')).toBeTruthy();
  });

  it('8개 아래면 검색 칸이 없다', () => {
    그리기(프로젝트들.slice(0, 7));
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});

describe('설정 메뉴 › 휴대폰', () => {
  it('지금 선택한 것의 이름을 단 단추 하나로 접히고, 누르면 펼쳐지고 하나를 누르면 다시 접힌다', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    그리기();
    expect(screen.queryByRole('navigation', { name: '설정 메뉴' })).toBeNull();
    const 단추 = screen.getByRole('button', { name: /설정 메뉴.*Mastodon Android 앱/ });
    expect(단추.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(단추);
    expect(screen.getByRole('navigation', { name: '설정 메뉴' })).toBeTruthy();

    fireEvent.click(screen.getByRole('link', { name: /계정/ }));
    expect(screen.queryByRole('navigation', { name: '설정 메뉴' })).toBeNull();
  });
});
