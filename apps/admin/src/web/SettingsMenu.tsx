// 설정 안의 왼쪽 메뉴. 프로젝트 · 애플리케이션 · 사람 · 성능 에이전트. 프로젝트가 많으면 검색 칸, 휴대폰은 단추 하나로 접힌다 (도메인/인증 §8.8)

import { Fragment, useState } from 'react';

import type { SettingsServiceRow } from './api.js';
import { use말 } from './i18n.js';
import { use휴대폰 } from './phone.js';
import type { 프로젝트줄 } from './settingsView.js';

/** 설정 안의 메뉴. 주소를 바꾸는 링크다. 새로고침 · 뒤로 가기가 고른 것을 지킨다 */
export function 설정메뉴({
  프로젝트들,
  서비스들,
  고른,
  고른프로젝트,
  지금프로젝트,
  계정수,
  대기수,
}: {
  프로젝트들: 프로젝트줄[];
  서비스들: SettingsServiceRow[];
  고른: string;
  /** 프로젝트 화면을 보고 있으면 그 번호. 프로젝트 탭(기본 정보 · 연결 · API 서버)이 어느 것이든 같은 줄이 지금 자리다 */
  고른프로젝트: number | undefined;
  /** 펼칠 프로젝트 하나 */
  지금프로젝트: number | undefined;
  계정수: number;
  대기수: number;
}) {
  const t = use말();
  const 자리 = (값: string) => (값 === 고른 ? { 'aria-current': 'page' as const } : {});
  const 휴대폰 = use휴대폰();
  // 휴대폰은 메뉴를 단추 하나로 접는다. 펼쳐 두면 프로젝트 14개가 설정 내용을 화면 둘 아래로 밀었다
  const [메뉴열림, set메뉴열림] = useState(false);
  const [찾는말, set찾는말] = useState('');
  const 말 = 찾는말.trim().toLowerCase();
  const 맞나 = (글: string) => 글.toLowerCase().includes(말);
  // 프로젝트 이름이나 그 애플리케이션 이름 · 접두사가 맞으면 남긴다. 찾는 동안은 맞은 프로젝트를 다 펼친다
  const 보일프로젝트 =
    말 === '' ? 프로젝트들 : 프로젝트들.filter((it) => 맞나(it.name) || 서비스들.some((앱) => 앱.projectId === it.id && (맞나(앱.name) || 맞나(앱.prefix))));
  const 지금이름 =
    서비스들.find((앱) => 앱.prefix === 고른)?.name ??
    프로젝트들.find((it) => it.id === 고른프로젝트)?.name ??
    ({ users: t('계정'), pending: t('가입 신청'), 'perf-agents': t('성능 에이전트'), new: t('+ 애플리케이션 추가'), 'project-new': t('+ 프로젝트 추가') } as Record<string, string>)[고른] ??
    '';

  if (휴대폰 && !메뉴열림)
    return (
      <button type="button" className="set-nav-toggle" aria-expanded={false} onClick={() => set메뉴열림(true)}>
        <span className="set-nav-toggle-cap">{t('설정 메뉴')}</span>
        <b>{지금이름}</b>
        <span aria-hidden="true">▾</span>
      </button>
    );

  return (
    <nav className="set-nav" aria-label={t('설정 메뉴')} onClick={(e) => (e.target instanceof Element && e.target.closest('a') !== null ? set메뉴열림(false) : undefined)}>
      {휴대폰 ? (
        <button type="button" className="set-nav-toggle" aria-expanded onClick={() => set메뉴열림(false)}>
          <span className="set-nav-toggle-cap">{t('설정 메뉴')}</span>
          <b>{지금이름}</b>
          <span aria-hidden="true">▴</span>
        </button>
      ) : null}
      <h2>{t('프로젝트')}</h2>
      {프로젝트들.length === 0 ? <p className="hint">{t('아직 프로젝트가 없습니다')}</p> : null}
      {프로젝트들.length < 8 ? null : (
        <input
          type="search"
          className="set-nav-find"
          aria-label={t('프로젝트 · 애플리케이션 검색')}
          placeholder={t('프로젝트 · 애플리케이션 검색')}
          value={찾는말}
          onChange={(e) => set찾는말(e.target.value)}
        />
      )}
      {말 !== '' && 보일프로젝트.length === 0 ? <p className="hint set-nav-none">{t('맞는 프로젝트가 없습니다')}</p> : null}
      {/* 프로젝트는 다 보이고 지금 프로젝트 하나만 펼쳐 그 애플리케이션을 들여 쓴다. 나란히 두면 어느 프로젝트 것인지 안 보였고(2026-10-20 ⑬-3), 다 펼치면 길었다 */}
      {보일프로젝트.map((it) => {
        const 펼침 = it.id === 지금프로젝트 || 말 !== '';
        return (
          <Fragment key={it.id}>
            <a href={`#/settings/project-${it.id}`} {...(it.id === 고른프로젝트 ? { 'aria-current': 'page' as const } : {})} aria-expanded={펼침}>
              <span className="set-nav-caret" aria-hidden="true">{펼침 ? '▾' : '▸'}</span>
              <span className="set-nav-name">{it.name}</span>
              <span className="set-nav-sub">{t('애플리케이션 {수}개', { 수: it.앱수 })}</span>
            </a>
            {/* 묶음 이름을 프로젝트로 달아 화면 읽기에도 어느 프로젝트 것인지 들린다 */}
            {펼침 ? (
              <div className="set-nav-tree" role="group" aria-label={it.name}>
                {서비스들
                  .filter((앱) => 앱.projectId === it.id && (말 === '' || 맞나(it.name) || 맞나(앱.name) || 맞나(앱.prefix)))
                  .map((앱) => (
                    <a key={앱.id} href={`#/settings/${encodeURIComponent(앱.prefix)}`} {...자리(앱.prefix)}>
                      <span className="set-nav-name">{앱.name}</span>
                      {/* 접두사는 늘 둔다. 주소와 케이스 번호에 쓰이는 이름이다. 비활성이면 곁에 그 사실을 더한다 */}
                      <span className="set-nav-sub">{앱.isActive ? 앱.prefix : `${앱.prefix} · ${t('비활성')}`}</span>
                    </a>
                  ))}
              </div>
            ) : null}
          </Fragment>
        );
      })}
      <a href="#/settings/project-new" className="set-nav-add" {...자리('project-new')}>
        {t('+ 프로젝트 추가')}
      </a>
      <a href="#/settings/new" className="set-nav-add" {...자리('new')}>
        {t('+ 애플리케이션 추가')}
      </a>
      <h2>{t('사람')}</h2>
      <a href="#/settings/users" {...자리('users')}>
        <span className="set-nav-name">{t('계정')}</span>
        <span className="set-nav-sub">{계정수}</span>
      </a>
      {/* 기다리는 신청이 없으면 자리가 없다. 승인 대기 묶음과 같은 규칙이다 (§8.8) */}
      {대기수 === 0 ? null : (
        <a href="#/settings/pending" {...자리('pending')}>
          <span className="set-nav-name">{t('가입 신청')}</span>
          <span className="set-nav-sub set-nav-count">{대기수}</span>
        </a>
      )}
      {/* 맨 아래. 프로젝트 · 사람과 따로 서는 기계 묶음이다 (도메인/인증 §8.8 "성능 에이전트") */}
      <h2>{t('성능 테스트')}</h2>
      <a href="#/settings/perf-agents" {...자리('perf-agents')}>
        <span className="set-nav-name">{t('성능 에이전트')}</span>
      </a>
    </nav>
  );
}
