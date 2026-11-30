import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  맵에들어가있기,
  미리보기닫기,
  악마기대글,
  악마값글,
  악마표기대,
  악마표읽기,
  웨이브표기대,
  웨이브표읽기,
} from './helpers/case-tutorial.helper.js';
import { 지금장면 } from './helpers/flow.helper.js';

const 넷째악마표 = defineCase({
  tcId: 'CGP-FN-827',
  name: '넷째 맵 「회오리 절벽」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['넷째 맵에 들어가 있다'],
  elements: ['monster:B2_2_MiddleBoss', 'monster:B2_2_MonsterGhostBig_Wave4', 'monster:B2_2_MonsterGhostBig_Wave5', 'monster:B2_2_MonsterGhostBig_Wave6', 'monster:B2_2_MonsterGhost_Wave1', 'monster:B2_2_MonsterGhost_Wave2', 'monster:B2_2_MonsterGhost_Wave3', 'monster:B2_2_MonsterGhost_Wave4', 'monster:B2_2_MonsterGhost_Wave5', 'monster:B2_2_MonsterGhost_Wave6', 'monster:B2_2_MonsterMimic_Wave 5', 'monster:B2_2_MonsterMimic_Wave 6', 'monster:B2_2_MonsterRangeDevil_Wave1', 'monster:B2_2_MonsterRangeDevil_Wave2', 'monster:B2_2_MonsterRangeDevil_Wave3', 'monster:B2_2_MonsterRangeDevil_Wave4', 'monster:B2_2_MonsterRangeDevil_Wave5', 'monster:B2_2_MonsterRangeDevil_Wave6', 'monster:B2_2_MonsterRedDevil_Wave1', 'monster:B2_2_MonsterRedDevil_Wave2', 'monster:B2_2_MonsterRedDevil_Wave3', 'monster:B2_2_MonsterRedDevil_Wave4', 'monster:B2_2_MonsterRedDevil_Wave5', 'monster:B2_2_MonsterRedDevil_Wave6', 'monster:B2_2_MonsterSlime_Wave2', 'monster:B2_2_MonsterSlime_Wave3', 'monster:B2_2_MonsterSlime_Wave4', 'monster:B2_2_MonsterSlime_Wave5', 'monster:B2_2_MonsterSlime_Wave6', 'monster:B2_2_RabbitBoss', 'monster:B5_MonsterBeholder_Wave 5', 'monster:B5_MonsterBeholder_Wave 6', 'monster:B5_MonsterSlimeMini_Wave2', 'monster:B5_MonsterSlimeMini_Wave3', 'monster:B5_MonsterSlimeMini_Wave4', 'monster:B5_MonsterSlimeMini_Wave5', 'monster:B5_MonsterSlimeMini_Wave6'],
  params: null,
  expected: z.object({
    악마표: z.string().describe('악마 표 — 「이름(열쇠) 체력 · 빠르기 · 공격 간격」을 「 / 」로 이은 글').default('보스 중간 보스(B2_2_MiddleBoss) 체력 635 · 빠르기 5 · 공격 간격 1 · 중간 보스 / 4웨이브 큰 유령(B2_2_MonsterGhostBig_Wave4) 체력 350 · 빠르기 5 · 공격 간격 2 / 5웨이브 큰 유령(B2_2_MonsterGhostBig_Wave5) 체력 490 · 빠르기 6 · 공격 간격 2 / 6웨이브 큰 유령(B2_2_MonsterGhostBig_Wave6) 체력 686 · 빠르기 7 · 공격 간격 2 / 1웨이브 유령(B2_2_MonsterGhost_Wave1) 체력 65 · 빠르기 5 · 공격 간격 2 / 2웨이브 유령(B2_2_MonsterGhost_Wave2) 체력 91 · 빠르기 5 · 공격 간격 2 / 3웨이브 유령(B2_2_MonsterGhost_Wave3) 체력 127 · 빠르기 5 · 공격 간격 2 / 4웨이브 유령(B2_2_MonsterGhost_Wave4) 체력 178 · 빠르기 5 · 공격 간격 2 / 5웨이브 유령(B2_2_MonsterGhost_Wave5) 체력 249 · 빠르기 6 · 공격 간격 2 / 6웨이브 유령(B2_2_MonsterGhost_Wave6) 체력 349 · 빠르기 7 · 공격 간격 2 / 5웨이브 미믹 B2_2_MonsterMimic_Wave(B2_2_MonsterMimic_Wave 5) 체력 290 · 빠르기 5 · 공격 간격 2 / 6웨이브 미믹 B2_2_MonsterMimic_Wave(B2_2_MonsterMimic_Wave 6) 체력 390 · 빠르기 6 · 공격 간격 2 / 1웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave1) 체력 80 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 2웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave2) 체력 100 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 3웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave3) 체력 140 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 4웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave4) 체력 196 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 5웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave5) 체력 274 · 빠르기 5 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 6웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave6) 체력 384 · 빠르기 6 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 1웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave1) 체력 40 · 빠르기 7 · 공격 간격 2 / 2웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave2) 체력 56 · 빠르기 7 · 공격 간격 2 / 3웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave3) 체력 78 · 빠르기 7 · 공격 간격 2 / 4웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave4) 체력 109 · 빠르기 7 · 공격 간격 2 / 5웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave5) 체력 153 · 빠르기 8 · 공격 간격 2 / 6웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave6) 체력 214 · 빠르기 8 · 공격 간격 2 / 2웨이브 슬라임(B2_2_MonsterSlime_Wave2) 체력 100 · 빠르기 4 · 공격 간격 2 / 3웨이브 슬라임(B2_2_MonsterSlime_Wave3) 체력 140 · 빠르기 4 · 공격 간격 2 / 4웨이브 슬라임(B2_2_MonsterSlime_Wave4) 체력 196 · 빠르기 4 · 공격 간격 2 / 5웨이브 슬라임(B2_2_MonsterSlime_Wave5) 체력 274 · 빠르기 5 · 공격 간격 2 / 6웨이브 슬라임(B2_2_MonsterSlime_Wave6) 체력 384 · 빠르기 6 · 공격 간격 2 / 보스 토끼(B2_2_RabbitBoss) 체력 4000 · 빠르기 6 · 공격 간격 1 · 보스 / 5웨이브 눈알 악마 B5_MonsterBeholder_Wave(B5_MonsterBeholder_Wave 5) 체력 160 · 빠르기 8 · 공격 간격 2 / 6웨이브 눈알 악마 B5_MonsterBeholder_Wave(B5_MonsterBeholder_Wave 6) 체력 214 · 빠르기 8 · 공격 간격 2 / 2웨이브 슬라임(B5_MonsterSlimeMini_Wave2) 체력 50 · 빠르기 5 · 공격 간격 2 / 3웨이브 슬라임(B5_MonsterSlimeMini_Wave3) 체력 70 · 빠르기 5 · 공격 간격 2 / 4웨이브 슬라임(B5_MonsterSlimeMini_Wave4) 체력 98 · 빠르기 5 · 공격 간격 2 / 5웨이브 슬라임(B5_MonsterSlimeMini_Wave5) 체력 137 · 빠르기 6 · 공격 간격 2 / 6웨이브 슬라임(B5_MonsterSlimeMini_Wave6) 체력 192 · 빠르기 7 · 공격 간격 2'),
  }),
});

const 넷째웨이브표 = defineCase({
  tcId: 'CGP-FN-838',
  name: '넷째 맵 「회오리 절벽」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['넷째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom2_2', 'wave:MonsterSpawner@BossRoom2_2 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(2),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(40),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('30 · 30 · 20 · 20'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 20 · 원거리 악마 5 · 빨간 악마 5 / 2웨이브 유령 25 · 원거리 악마 10 · 슬라임 5 · 빨간 악마 5 / 3웨이브 유령 30 · 원거리 악마 15 · 빨간 악마 10 · 슬라임 8 · 코브라 2 / 4웨이브 유령 30 · 큰 유령 5 · 원거리 악마 20 · 슬라임 10 · 빨간 악마 15 / 5웨이브 유령 35 · 원거리 악마 15 · 빨간 악마 10 · 큰 유령 7 · 미믹 5 · 슬라임 12 / 6웨이브 유령 30 · 원거리 악마 10 · 빨간 악마 10 · 큰 유령 10 · 슬라임 12 · 미믹 10'),
  }),
});

const 다섯째악마표 = defineCase({
  tcId: 'CGP-FN-828',
  name: '다섯째 맵 「고양이 마을」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['다섯째 맵에 들어가 있다'],
  elements: ['monster:B1_MiddleBoss', 'monster:B1_MonsterBeholder_Wave 5', 'monster:B1_MonsterBeholder_Wave 6', 'monster:B1_MonsterGhostBig_Wave4', 'monster:B1_MonsterGhostBig_Wave5', 'monster:B1_MonsterGhostBig_Wave6', 'monster:B1_MonsterGhost_Wave1', 'monster:B1_MonsterGhost_Wave2', 'monster:B1_MonsterGhost_Wave3', 'monster:B1_MonsterGhost_Wave4', 'monster:B1_MonsterGhost_Wave5', 'monster:B1_MonsterGhost_Wave6', 'monster:B1_MonsterMimic_Wave 5', 'monster:B1_MonsterMimic_Wave 6', 'monster:B1_MonsterRangeDevil_Wave1', 'monster:B1_MonsterRangeDevil_Wave2', 'monster:B1_MonsterRangeDevil_Wave3', 'monster:B1_MonsterRangeDevil_Wave4', 'monster:B1_MonsterRangeDevil_Wave5', 'monster:B1_MonsterRangeDevil_Wave6', 'monster:B1_MonsterRedDevil_Wave1', 'monster:B1_MonsterRedDevil_Wave2', 'monster:B1_MonsterRedDevil_Wave3', 'monster:B1_MonsterRedDevil_Wave4', 'monster:B1_MonsterRedDevil_Wave5', 'monster:B1_MonsterRedDevil_Wave6', 'monster:B1_MonsterSlimeMini_Wave2', 'monster:B1_MonsterSlimeMini_Wave3', 'monster:B1_MonsterSlimeMini_Wave4', 'monster:B1_MonsterSlimeMini_Wave5', 'monster:B1_MonsterSlimeMini_Wave6', 'monster:B1_MonsterSlime_Wave2', 'monster:B1_MonsterSlime_Wave3', 'monster:B1_MonsterSlime_Wave4', 'monster:B1_MonsterSlime_Wave5', 'monster:B1_MonsterSlime_Wave6', 'monster:B1_RabbitBoss'],
  params: null,
  expected: z.object({
    악마표: z.string().describe('악마 표 — 「이름(열쇠) 체력 · 빠르기 · 공격 간격」을 「 / 」로 이은 글').default('보스 중간 보스(B1_MiddleBoss) 체력 635 · 빠르기 5 · 공격 간격 1 · 중간 보스 / 5웨이브 눈알 악마 B1_MonsterBeholder_Wave(B1_MonsterBeholder_Wave 5) 체력 150 · 빠르기 8 · 공격 간격 2 / 6웨이브 눈알 악마 B1_MonsterBeholder_Wave(B1_MonsterBeholder_Wave 6) 체력 210 · 빠르기 8 · 공격 간격 2 / 4웨이브 큰 유령(B1_MonsterGhostBig_Wave4) 체력 178 · 빠르기 6 · 공격 간격 2 / 5웨이브 큰 유령(B1_MonsterGhostBig_Wave5) 체력 249 · 빠르기 6 · 공격 간격 2 / 6웨이브 큰 유령(B1_MonsterGhostBig_Wave6) 체력 349 · 빠르기 7 · 공격 간격 2 / 1웨이브 유령(B1_MonsterGhost_Wave1) 체력 65 · 빠르기 5 · 공격 간격 2 / 2웨이브 유령(B1_MonsterGhost_Wave2) 체력 91 · 빠르기 5 · 공격 간격 2 / 3웨이브 유령(B1_MonsterGhost_Wave3) 체력 127 · 빠르기 5 · 공격 간격 2 / 4웨이브 유령(B1_MonsterGhost_Wave4) 체력 178 · 빠르기 6 · 공격 간격 2 / 5웨이브 유령(B1_MonsterGhost_Wave5) 체력 249 · 빠르기 6 · 공격 간격 2 / 6웨이브 유령(B1_MonsterGhost_Wave6) 체력 349 · 빠르기 7 · 공격 간격 2 / 5웨이브 미믹 B1_MonsterMimic_Wave(B1_MonsterMimic_Wave 5) 체력 260 · 빠르기 6 · 공격 간격 2 / 6웨이브 미믹 B1_MonsterMimic_Wave(B1_MonsterMimic_Wave 6) 체력 350 · 빠르기 7 · 공격 간격 2 / 1웨이브 원거리 악마(B1_MonsterRangeDevil_Wave1) 체력 80 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 2웨이브 원거리 악마(B1_MonsterRangeDevil_Wave2) 체력 100 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 3웨이브 원거리 악마(B1_MonsterRangeDevil_Wave3) 체력 140 · 빠르기 4 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 4웨이브 원거리 악마(B1_MonsterRangeDevil_Wave4) 체력 196 · 빠르기 5 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 5웨이브 원거리 악마(B1_MonsterRangeDevil_Wave5) 체력 274 · 빠르기 5 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 6웨이브 원거리 악마(B1_MonsterRangeDevil_Wave6) 체력 384 · 빠르기 6 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 1웨이브 붉은 악마(B1_MonsterRedDevil_Wave1) 체력 40 · 빠르기 7 · 공격 간격 2 / 2웨이브 붉은 악마(B1_MonsterRedDevil_Wave2) 체력 56 · 빠르기 7 · 공격 간격 2 / 3웨이브 붉은 악마(B1_MonsterRedDevil_Wave3) 체력 78 · 빠르기 7 · 공격 간격 2 / 4웨이브 붉은 악마(B1_MonsterRedDevil_Wave4) 체력 109 · 빠르기 7 · 공격 간격 2 / 5웨이브 붉은 악마(B1_MonsterRedDevil_Wave5) 체력 153 · 빠르기 8 · 공격 간격 2 / 6웨이브 붉은 악마(B1_MonsterRedDevil_Wave6) 체력 214 · 빠르기 8 · 공격 간격 2 / 2웨이브 슬라임(B1_MonsterSlimeMini_Wave2) 체력 50 · 빠르기 5 · 공격 간격 2 / 3웨이브 슬라임(B1_MonsterSlimeMini_Wave3) 체력 70 · 빠르기 5 · 공격 간격 2 / 4웨이브 슬라임(B1_MonsterSlimeMini_Wave4) 체력 98 · 빠르기 5 · 공격 간격 2 / 5웨이브 슬라임(B1_MonsterSlimeMini_Wave5) 체력 137 · 빠르기 5 · 공격 간격 2 / 6웨이브 슬라임(B1_MonsterSlimeMini_Wave6) 체력 192 · 빠르기 7 · 공격 간격 2 / 2웨이브 슬라임(B1_MonsterSlime_Wave2) 체력 100 · 빠르기 4 · 공격 간격 2 / 3웨이브 슬라임(B1_MonsterSlime_Wave3) 체력 140 · 빠르기 4 · 공격 간격 2 / 4웨이브 슬라임(B1_MonsterSlime_Wave4) 체력 196 · 빠르기 4 · 공격 간격 2 / 5웨이브 슬라임(B1_MonsterSlime_Wave5) 체력 274 · 빠르기 4 · 공격 간격 2 / 6웨이브 슬라임(B1_MonsterSlime_Wave6) 체력 384 · 빠르기 6 · 공격 간격 2 / 보스 토끼(B1_RabbitBoss) 체력 4000 · 빠르기 7 · 공격 간격 1 · 보스'),
  }),
});

const 다섯째웨이브표 = defineCase({
  tcId: 'CGP-FN-839',
  name: '다섯째 맵 「고양이 마을」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['다섯째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom', 'wave:MonsterSpawner@BossRoom 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(2),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(40),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('40 · 30 · 20 · 20'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 20 · 원거리 악마 5 · 빨간 악마 5 / 2웨이브 유령 25 · 빨간 악마 5 · 원거리 악마 10 · 슬라임 5 / 3웨이브 유령 30 · 빨간 악마 10 · 원거리 악마 15 · 슬라임 8 · 코브라 2 / 4웨이브 유령 30 · 빨간 악마 15 · 원거리 악마 20 · 슬라임 10 · 큰 유령 5 / 5웨이브 유령 35 · 빨간 악마 10 · 원거리 악마 15 · 슬라임 12 · 미믹 5 · 큰 유령 7 / 6웨이브 유령 30 · 빨간 악마 10 · 원거리 악마 10 · 슬라임 12 · 미믹 10 · 큰 유령 10'),
  }),
});

const 여섯째악마표 = defineCase({
  tcId: 'CGP-FN-829',
  name: '여섯째 맵 「고요한 유적지」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다',
  platforms: ['windows'],
  held: '보류 — 늦은 웨이브 악마는 앞 웨이브를 넘겨야 생겨 판 시작에는 값을 읽을 수 없다(해 본 것: 20261130004328070-악마표읽기.json · 출현기 WaveDatas 의 Monster 는 GameObject 라 MonsterAI 칸이 없고 풀 묶음에 복제본이 없음 1번)',
  precondition: ['여섯째 맵에 들어가 있다'],
  elements: ['monster:B4_MiddleBoss', 'monster:B4_MiddleBoss_6', 'monster:B4_MonsterBeholder_Wave 3', 'monster:B4_MonsterBeholder_Wave 4', 'monster:B4_MonsterBeholder_Wave 5', 'monster:B4_MonsterBeholder_Wave 7', 'monster:B4_MonsterGhostBig_Wave4', 'monster:B4_MonsterGhostBig_Wave5', 'monster:B4_MonsterGhostBig_Wave7', 'monster:B4_MonsterGhost_Wave1', 'monster:B4_MonsterGhost_Wave2', 'monster:B4_MonsterGhost_Wave3', 'monster:B4_MonsterGhost_Wave4', 'monster:B4_MonsterGhost_Wave5', 'monster:B4_MonsterGhost_Wave7', 'monster:B4_MonsterMimic_Wave 3', 'monster:B4_MonsterMimic_Wave 4', 'monster:B4_MonsterMimic_Wave 5', 'monster:B4_MonsterMimic_Wave 7', 'monster:B4_MonsterRangeDevil_Wave1', 'monster:B4_MonsterRangeDevil_Wave2', 'monster:B4_MonsterRangeDevil_Wave3', 'monster:B4_MonsterRangeDevil_Wave4', 'monster:B4_MonsterRangeDevil_Wave5', 'monster:B4_MonsterRangeDevil_Wave7', 'monster:B4_MonsterRedDevil_Wave1', 'monster:B4_MonsterRedDevil_Wave2', 'monster:B4_MonsterRedDevil_Wave3', 'monster:B4_MonsterRedDevil_Wave4', 'monster:B4_MonsterRedDevil_Wave5', 'monster:B4_MonsterRedDevil_Wave7', 'monster:B4_MonsterSlimeMini_Wave2', 'monster:B4_MonsterSlimeMini_Wave3', 'monster:B4_MonsterSlimeMini_Wave4', 'monster:B4_MonsterSlimeMini_Wave5', 'monster:B4_MonsterSlimeMini_Wave7', 'monster:B4_MonsterSlime_Wave2', 'monster:B4_MonsterSlime_Wave3', 'monster:B4_MonsterSlime_Wave4', 'monster:B4_MonsterSlime_Wave5', 'monster:B4_MonsterSlime_Wave7', 'monster:B4_RabbitBoss'],
  params: null,
  expected: z.object({
    악마표: z.string().describe('악마 표 — 「이름(열쇠) 체력 · 빠르기 · 공격 간격」을 「 / 」로 이은 글').default('보스 중간 보스(B4_MiddleBoss) 체력 350 · 빠르기 5 · 공격 간격 1 · 중간 보스 / 보스 중간 보스(B4_MiddleBoss_6) 체력 1000 · 빠르기 4 · 공격 간격 1 · 중간 보스 / 3웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 3) 체력 80 · 빠르기 5 · 공격 간격 2 / 4웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 4) 체력 110 · 빠르기 6 · 공격 간격 2 / 5웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 5) 체력 160 · 빠르기 6 · 공격 간격 2 / 7웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 7) 체력 210 · 빠르기 6 · 공격 간격 2 / 4웨이브 큰 유령(B4_MonsterGhostBig_Wave4) 체력 300 · 빠르기 4 · 공격 간격 2 / 5웨이브 큰 유령(B4_MonsterGhostBig_Wave5) 체력 400 · 빠르기 4 · 공격 간격 2 / 7웨이브 큰 유령(B4_MonsterGhostBig_Wave7) 체력 450 · 빠르기 4 · 공격 간격 2 / 1웨이브 유령(B4_MonsterGhost_Wave1) 체력 65 · 빠르기 3 · 공격 간격 2 / 2웨이브 유령(B4_MonsterGhost_Wave2) 체력 91 · 빠르기 3 · 공격 간격 2 / 3웨이브 유령(B4_MonsterGhost_Wave3) 체력 127 · 빠르기 4 · 공격 간격 2 / 4웨이브 유령(B4_MonsterGhost_Wave4) 체력 178 · 빠르기 4 · 공격 간격 2 / 5웨이브 유령(B4_MonsterGhost_Wave5) 체력 249 · 빠르기 4 · 공격 간격 2 / 7웨이브 유령(B4_MonsterGhost_Wave7) 체력 349 · 빠르기 4 · 공격 간격 2 / 3웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 3) 체력 150 · 빠르기 4 · 공격 간격 2 / 4웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 4) 체력 220 · 빠르기 3 · 공격 간격 2 / 5웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 5) 체력 290 · 빠르기 3 · 공격 간격 2 / 7웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 7) 체력 390 · 빠르기 3 · 공격 간격 2 / 1웨이브 원거리 악마(B4_MonsterRangeDevil_Wave1) 체력 80 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 2웨이브 원거리 악마(B4_MonsterRangeDevil_Wave2) 체력 100 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 3웨이브 원거리 악마(B4_MonsterRangeDevil_Wave3) 체력 140 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 4웨이브 원거리 악마(B4_MonsterRangeDevil_Wave4) 체력 196 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 5웨이브 원거리 악마(B4_MonsterRangeDevil_Wave5) 체력 274 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 7웨이브 원거리 악마(B4_MonsterRangeDevil_Wave7) 체력 384 · 빠르기 3 · 공격 간격 2 · 사거리 8 · 원거리 공격 간격 8 / 1웨이브 붉은 악마(B4_MonsterRedDevil_Wave1) 체력 40 · 빠르기 4 · 공격 간격 2 / 2웨이브 붉은 악마(B4_MonsterRedDevil_Wave2) 체력 56 · 빠르기 4 · 공격 간격 2 / 3웨이브 붉은 악마(B4_MonsterRedDevil_Wave3) 체력 78 · 빠르기 5 · 공격 간격 2 / 4웨이브 붉은 악마(B4_MonsterRedDevil_Wave4) 체력 109 · 빠르기 6 · 공격 간격 2 / 5웨이브 붉은 악마(B4_MonsterRedDevil_Wave5) 체력 153 · 빠르기 6 · 공격 간격 2 / 7웨이브 붉은 악마(B4_MonsterRedDevil_Wave7) 체력 200 · 빠르기 6 · 공격 간격 2 / 2웨이브 슬라임(B4_MonsterSlimeMini_Wave2) 체력 50 · 빠르기 4 · 공격 간격 2 / 3웨이브 슬라임(B4_MonsterSlimeMini_Wave3) 체력 70 · 빠르기 5 · 공격 간격 2 / 4웨이브 슬라임(B4_MonsterSlimeMini_Wave4) 체력 98 · 빠르기 5 · 공격 간격 2 / 5웨이브 슬라임(B4_MonsterSlimeMini_Wave5) 체력 137 · 빠르기 5 · 공격 간격 2 / 7웨이브 슬라임(B4_MonsterSlimeMini_Wave7) 체력 192 · 빠르기 5 · 공격 간격 2 / 2웨이브 슬라임(B4_MonsterSlime_Wave2) 체력 100 · 빠르기 3 · 공격 간격 2 / 3웨이브 슬라임(B4_MonsterSlime_Wave3) 체력 140 · 빠르기 4 · 공격 간격 2 / 4웨이브 슬라임(B4_MonsterSlime_Wave4) 체력 196 · 빠르기 4 · 공격 간격 2 / 5웨이브 슬라임(B4_MonsterSlime_Wave5) 체력 274 · 빠르기 4 · 공격 간격 2 / 7웨이브 슬라임(B4_MonsterSlime_Wave7) 체력 384 · 빠르기 4 · 공격 간격 2 / 보스 토끼(B4_RabbitBoss) 체력 5000 · 빠르기 5 · 공격 간격 1 · 보스'),
  }),
});

const 여섯째웨이브표 = defineCase({
  tcId: 'CGP-FN-840',
  name: '여섯째 맵 「고요한 유적지」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다',
  platforms: ['windows'],
  precondition: ['여섯째 맵에 들어가 있다'],
  elements: ['wave:MonsterSpawner@BossRoom4', 'wave:MonsterSpawner@BossRoom4 2'],
  params: null,
  expected: z.object({
    길수: z.number().describe('웨이브 표의 길 수').default(4),
    카운트다운초: z.number().describe('웨이브 표의 카운트다운 초').default(50),
    시작고기: z.number().describe('웨이브 표의 길마다 시작 고기').default(10),
    쉬는시간: z.string().describe('웨이브 표의 쉬는 시간 초를 「 · 」로 이은 글').default('50 · 40 · 30 · 30'),
    웨이브표: z.string().describe('웨이브 표 — 「N웨이브 이름 수 · …」을 「 / 」로 이은 글').default('1웨이브 유령 15 · 원거리 악마 5 · 빨간 악마 3 / 2웨이브 유령 20 · 원거리 악마 10 · 빨간 악마 5 · 슬라임 2 / 3웨이브 유령 15 · 원거리 악마 5 · 빨간 악마 5 · 슬라임 3 · 미믹 1 · 코브라 1 / 4웨이브 유령 15 · 빨간 악마 5 · 원거리 악마 10 · 슬라임 5 · 미믹 3 · 큰 유령 1 / 5웨이브 유령 10 · 빨간 악마 7 · 원거리 악마 5 · 큰 유령 2 · 미믹 5 · 슬라임 7 / 6웨이브 코브라 5 / 7웨이브 유령 5 · 빨간 악마 5 · 원거리 악마 3 · 큰 유령 3 · 미믹 7 · 슬라임 10'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-031',
  name: '맵 표 2 — 넷째 · 다섯째 · 여섯째 맵',
  platforms: ['windows'],
  precondition: [],
  cases: [넷째악마표, 넷째웨이브표, 다섯째악마표, 다섯째웨이브표, 여섯째악마표, 여섯째웨이브표],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(넷째악마표, async ({ expected }) => {
    await test.step('넷째 맵에 들어가는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '회오리 절벽', 'BossRoom2_2');
      await verify('넷째 맵에 들어가 있다', await 지금장면(game), 'BossRoom2_2', { blocker: true });
    });
    await test.step('넷째 맵 악마 값을 읽는다', async () => {
      const 읽음 = await 악마표읽기(game);
      const 기대 = 악마표기대(expected.악마표);
      let ok = true;
      ok = (await verify.element('보스 중간 보스(B2_2_MiddleBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MiddleBoss', 악마값글(읽음, 'B2_2_MiddleBoss'), 악마기대글(기대, 'B2_2_MiddleBoss'))) && ok;
      ok = (await verify.element('4웨이브 큰 유령(B2_2_MonsterGhostBig_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhostBig_Wave4', 악마값글(읽음, 'B2_2_MonsterGhostBig_Wave4'), 악마기대글(기대, 'B2_2_MonsterGhostBig_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 큰 유령(B2_2_MonsterGhostBig_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhostBig_Wave5', 악마값글(읽음, 'B2_2_MonsterGhostBig_Wave5'), 악마기대글(기대, 'B2_2_MonsterGhostBig_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 큰 유령(B2_2_MonsterGhostBig_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhostBig_Wave6', 악마값글(읽음, 'B2_2_MonsterGhostBig_Wave6'), 악마기대글(기대, 'B2_2_MonsterGhostBig_Wave6'))) && ok;
      ok = (await verify.element('1웨이브 유령(B2_2_MonsterGhost_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave1', 악마값글(읽음, 'B2_2_MonsterGhost_Wave1'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 유령(B2_2_MonsterGhost_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave2', 악마값글(읽음, 'B2_2_MonsterGhost_Wave2'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 유령(B2_2_MonsterGhost_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave3', 악마값글(읽음, 'B2_2_MonsterGhost_Wave3'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 유령(B2_2_MonsterGhost_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave4', 악마값글(읽음, 'B2_2_MonsterGhost_Wave4'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 유령(B2_2_MonsterGhost_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave5', 악마값글(읽음, 'B2_2_MonsterGhost_Wave5'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 유령(B2_2_MonsterGhost_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterGhost_Wave6', 악마값글(읽음, 'B2_2_MonsterGhost_Wave6'), 악마기대글(기대, 'B2_2_MonsterGhost_Wave6'))) && ok;
      ok = (await verify.element('5웨이브 미믹 B2_2_MonsterMimic_Wave(B2_2_MonsterMimic_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterMimic_Wave 5', 악마값글(읽음, 'B2_2_MonsterMimic_Wave 5'), 악마기대글(기대, 'B2_2_MonsterMimic_Wave 5'))) && ok;
      ok = (await verify.element('6웨이브 미믹 B2_2_MonsterMimic_Wave(B2_2_MonsterMimic_Wave 6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterMimic_Wave 6', 악마값글(읽음, 'B2_2_MonsterMimic_Wave 6'), 악마기대글(기대, 'B2_2_MonsterMimic_Wave 6'))) && ok;
      ok = (await verify.element('1웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave1', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave1'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave2', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave2'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave3', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave3'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave4', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave4'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave5', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave5'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 원거리 악마(B2_2_MonsterRangeDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRangeDevil_Wave6', 악마값글(읽음, 'B2_2_MonsterRangeDevil_Wave6'), 악마기대글(기대, 'B2_2_MonsterRangeDevil_Wave6'))) && ok;
      ok = (await verify.element('1웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave1', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave1'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave2', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave2'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave3', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave3'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave4', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave4'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave5', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave5'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 붉은 악마(B2_2_MonsterRedDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterRedDevil_Wave6', 악마값글(읽음, 'B2_2_MonsterRedDevil_Wave6'), 악마기대글(기대, 'B2_2_MonsterRedDevil_Wave6'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B2_2_MonsterSlime_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterSlime_Wave2', 악마값글(읽음, 'B2_2_MonsterSlime_Wave2'), 악마기대글(기대, 'B2_2_MonsterSlime_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B2_2_MonsterSlime_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterSlime_Wave3', 악마값글(읽음, 'B2_2_MonsterSlime_Wave3'), 악마기대글(기대, 'B2_2_MonsterSlime_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B2_2_MonsterSlime_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterSlime_Wave4', 악마값글(읽음, 'B2_2_MonsterSlime_Wave4'), 악마기대글(기대, 'B2_2_MonsterSlime_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B2_2_MonsterSlime_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterSlime_Wave5', 악마값글(읽음, 'B2_2_MonsterSlime_Wave5'), 악마기대글(기대, 'B2_2_MonsterSlime_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 슬라임(B2_2_MonsterSlime_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_MonsterSlime_Wave6', 악마값글(읽음, 'B2_2_MonsterSlime_Wave6'), 악마기대글(기대, 'B2_2_MonsterSlime_Wave6'))) && ok;
      ok = (await verify.element('보스 토끼(B2_2_RabbitBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B2_2_RabbitBoss', 악마값글(읽음, 'B2_2_RabbitBoss'), 악마기대글(기대, 'B2_2_RabbitBoss'))) && ok;
      ok = (await verify.element('5웨이브 눈알 악마 B5_MonsterBeholder_Wave(B5_MonsterBeholder_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterBeholder_Wave 5', 악마값글(읽음, 'B5_MonsterBeholder_Wave 5'), 악마기대글(기대, 'B5_MonsterBeholder_Wave 5'))) && ok;
      ok = (await verify.element('6웨이브 눈알 악마 B5_MonsterBeholder_Wave(B5_MonsterBeholder_Wave 6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterBeholder_Wave 6', 악마값글(읽음, 'B5_MonsterBeholder_Wave 6'), 악마기대글(기대, 'B5_MonsterBeholder_Wave 6'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B5_MonsterSlimeMini_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterSlimeMini_Wave2', 악마값글(읽음, 'B5_MonsterSlimeMini_Wave2'), 악마기대글(기대, 'B5_MonsterSlimeMini_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B5_MonsterSlimeMini_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterSlimeMini_Wave3', 악마값글(읽음, 'B5_MonsterSlimeMini_Wave3'), 악마기대글(기대, 'B5_MonsterSlimeMini_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B5_MonsterSlimeMini_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterSlimeMini_Wave4', 악마값글(읽음, 'B5_MonsterSlimeMini_Wave4'), 악마기대글(기대, 'B5_MonsterSlimeMini_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B5_MonsterSlimeMini_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterSlimeMini_Wave5', 악마값글(읽음, 'B5_MonsterSlimeMini_Wave5'), 악마기대글(기대, 'B5_MonsterSlimeMini_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 슬라임(B5_MonsterSlimeMini_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B5_MonsterSlimeMini_Wave6', 악마값글(읽음, 'B5_MonsterSlimeMini_Wave6'), 악마기대글(기대, 'B5_MonsterSlimeMini_Wave6'))) && ok;
      await verify('넷째 맵 「회오리 절벽」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', ok, true);
    });
  });

  await test.case(넷째웨이브표, async ({ expected }) => {
    await test.step('넷째 맵에 들어가 있는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '회오리 절벽', 'BossRoom2_2');
    });
    await test.step('넷째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('넷째 맵 웨이브 표의 길 수가 기대값과 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('넷째 맵 웨이브 표의 카운트다운 초가 기대값과 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('넷째 맵 웨이브 표의 길마다 시작 고기가 기대값과 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('넷째 맵 웨이브 표의 쉬는 시간이 기대값과 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('넷째 맵 1웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('넷째 맵 2웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('넷째 맵 3웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('넷째 맵 4웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('넷째 맵 5웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('넷째 맵 6웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom2_2 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('넷째 맵 「회오리 절벽」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', ok, true);
    });
  });

  await test.case(다섯째악마표, async ({ expected }) => {
    await test.step('다섯째 맵에 들어가는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '고양이 마을', 'BossRoom');
      await verify('다섯째 맵에 들어가 있다', await 지금장면(game), 'BossRoom', { blocker: true });
    });
    await test.step('다섯째 맵 악마 값을 읽는다', async () => {
      const 읽음 = await 악마표읽기(game);
      const 기대 = 악마표기대(expected.악마표);
      let ok = true;
      ok = (await verify.element('보스 중간 보스(B1_MiddleBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MiddleBoss', 악마값글(읽음, 'B1_MiddleBoss'), 악마기대글(기대, 'B1_MiddleBoss'))) && ok;
      ok = (await verify.element('5웨이브 눈알 악마 B1_MonsterBeholder_Wave(B1_MonsterBeholder_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterBeholder_Wave 5', 악마값글(읽음, 'B1_MonsterBeholder_Wave 5'), 악마기대글(기대, 'B1_MonsterBeholder_Wave 5'))) && ok;
      ok = (await verify.element('6웨이브 눈알 악마 B1_MonsterBeholder_Wave(B1_MonsterBeholder_Wave 6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterBeholder_Wave 6', 악마값글(읽음, 'B1_MonsterBeholder_Wave 6'), 악마기대글(기대, 'B1_MonsterBeholder_Wave 6'))) && ok;
      ok = (await verify.element('4웨이브 큰 유령(B1_MonsterGhostBig_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhostBig_Wave4', 악마값글(읽음, 'B1_MonsterGhostBig_Wave4'), 악마기대글(기대, 'B1_MonsterGhostBig_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 큰 유령(B1_MonsterGhostBig_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhostBig_Wave5', 악마값글(읽음, 'B1_MonsterGhostBig_Wave5'), 악마기대글(기대, 'B1_MonsterGhostBig_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 큰 유령(B1_MonsterGhostBig_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhostBig_Wave6', 악마값글(읽음, 'B1_MonsterGhostBig_Wave6'), 악마기대글(기대, 'B1_MonsterGhostBig_Wave6'))) && ok;
      ok = (await verify.element('1웨이브 유령(B1_MonsterGhost_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave1', 악마값글(읽음, 'B1_MonsterGhost_Wave1'), 악마기대글(기대, 'B1_MonsterGhost_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 유령(B1_MonsterGhost_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave2', 악마값글(읽음, 'B1_MonsterGhost_Wave2'), 악마기대글(기대, 'B1_MonsterGhost_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 유령(B1_MonsterGhost_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave3', 악마값글(읽음, 'B1_MonsterGhost_Wave3'), 악마기대글(기대, 'B1_MonsterGhost_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 유령(B1_MonsterGhost_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave4', 악마값글(읽음, 'B1_MonsterGhost_Wave4'), 악마기대글(기대, 'B1_MonsterGhost_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 유령(B1_MonsterGhost_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave5', 악마값글(읽음, 'B1_MonsterGhost_Wave5'), 악마기대글(기대, 'B1_MonsterGhost_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 유령(B1_MonsterGhost_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterGhost_Wave6', 악마값글(읽음, 'B1_MonsterGhost_Wave6'), 악마기대글(기대, 'B1_MonsterGhost_Wave6'))) && ok;
      ok = (await verify.element('5웨이브 미믹 B1_MonsterMimic_Wave(B1_MonsterMimic_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterMimic_Wave 5', 악마값글(읽음, 'B1_MonsterMimic_Wave 5'), 악마기대글(기대, 'B1_MonsterMimic_Wave 5'))) && ok;
      ok = (await verify.element('6웨이브 미믹 B1_MonsterMimic_Wave(B1_MonsterMimic_Wave 6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterMimic_Wave 6', 악마값글(읽음, 'B1_MonsterMimic_Wave 6'), 악마기대글(기대, 'B1_MonsterMimic_Wave 6'))) && ok;
      ok = (await verify.element('1웨이브 원거리 악마(B1_MonsterRangeDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave1', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave1'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 원거리 악마(B1_MonsterRangeDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave2', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave2'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 원거리 악마(B1_MonsterRangeDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave3', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave3'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 원거리 악마(B1_MonsterRangeDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave4', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave4'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 원거리 악마(B1_MonsterRangeDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave5', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave5'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 원거리 악마(B1_MonsterRangeDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRangeDevil_Wave6', 악마값글(읽음, 'B1_MonsterRangeDevil_Wave6'), 악마기대글(기대, 'B1_MonsterRangeDevil_Wave6'))) && ok;
      ok = (await verify.element('1웨이브 붉은 악마(B1_MonsterRedDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave1', 악마값글(읽음, 'B1_MonsterRedDevil_Wave1'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 붉은 악마(B1_MonsterRedDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave2', 악마값글(읽음, 'B1_MonsterRedDevil_Wave2'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 붉은 악마(B1_MonsterRedDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave3', 악마값글(읽음, 'B1_MonsterRedDevil_Wave3'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 붉은 악마(B1_MonsterRedDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave4', 악마값글(읽음, 'B1_MonsterRedDevil_Wave4'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 붉은 악마(B1_MonsterRedDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave5', 악마값글(읽음, 'B1_MonsterRedDevil_Wave5'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 붉은 악마(B1_MonsterRedDevil_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterRedDevil_Wave6', 악마값글(읽음, 'B1_MonsterRedDevil_Wave6'), 악마기대글(기대, 'B1_MonsterRedDevil_Wave6'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B1_MonsterSlimeMini_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlimeMini_Wave2', 악마값글(읽음, 'B1_MonsterSlimeMini_Wave2'), 악마기대글(기대, 'B1_MonsterSlimeMini_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B1_MonsterSlimeMini_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlimeMini_Wave3', 악마값글(읽음, 'B1_MonsterSlimeMini_Wave3'), 악마기대글(기대, 'B1_MonsterSlimeMini_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B1_MonsterSlimeMini_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlimeMini_Wave4', 악마값글(읽음, 'B1_MonsterSlimeMini_Wave4'), 악마기대글(기대, 'B1_MonsterSlimeMini_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B1_MonsterSlimeMini_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlimeMini_Wave5', 악마값글(읽음, 'B1_MonsterSlimeMini_Wave5'), 악마기대글(기대, 'B1_MonsterSlimeMini_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 슬라임(B1_MonsterSlimeMini_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlimeMini_Wave6', 악마값글(읽음, 'B1_MonsterSlimeMini_Wave6'), 악마기대글(기대, 'B1_MonsterSlimeMini_Wave6'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B1_MonsterSlime_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlime_Wave2', 악마값글(읽음, 'B1_MonsterSlime_Wave2'), 악마기대글(기대, 'B1_MonsterSlime_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B1_MonsterSlime_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlime_Wave3', 악마값글(읽음, 'B1_MonsterSlime_Wave3'), 악마기대글(기대, 'B1_MonsterSlime_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B1_MonsterSlime_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlime_Wave4', 악마값글(읽음, 'B1_MonsterSlime_Wave4'), 악마기대글(기대, 'B1_MonsterSlime_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B1_MonsterSlime_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlime_Wave5', 악마값글(읽음, 'B1_MonsterSlime_Wave5'), 악마기대글(기대, 'B1_MonsterSlime_Wave5'))) && ok;
      ok = (await verify.element('6웨이브 슬라임(B1_MonsterSlime_Wave6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_MonsterSlime_Wave6', 악마값글(읽음, 'B1_MonsterSlime_Wave6'), 악마기대글(기대, 'B1_MonsterSlime_Wave6'))) && ok;
      ok = (await verify.element('보스 토끼(B1_RabbitBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B1_RabbitBoss', 악마값글(읽음, 'B1_RabbitBoss'), 악마기대글(기대, 'B1_RabbitBoss'))) && ok;
      await verify('다섯째 맵 「고양이 마을」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', ok, true);
    });
  });

  await test.case(다섯째웨이브표, async ({ expected }) => {
    await test.step('다섯째 맵에 들어가 있는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '고양이 마을', 'BossRoom');
    });
    await test.step('다섯째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('다섯째 맵 웨이브 표의 길 수가 기대값과 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('다섯째 맵 웨이브 표의 카운트다운 초가 기대값과 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('다섯째 맵 웨이브 표의 길마다 시작 고기가 기대값과 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('다섯째 맵 웨이브 표의 쉬는 시간이 기대값과 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('다섯째 맵 1웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('다섯째 맵 2웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('다섯째 맵 3웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('다섯째 맵 4웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('다섯째 맵 5웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('다섯째 맵 6웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      await verify('다섯째 맵 「고양이 마을」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', ok, true);
    });
  });

  await test.case(여섯째악마표, async ({ expected }) => {
    await test.step('여섯째 맵에 들어가는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '고요한 유적지', 'BossRoom4');
      await verify('여섯째 맵에 들어가 있다', await 지금장면(game), 'BossRoom4', { blocker: true });
    });
    await test.step('여섯째 맵 악마 값을 읽는다', async () => {
      const 읽음 = await 악마표읽기(game);
      const 기대 = 악마표기대(expected.악마표);
      let ok = true;
      ok = (await verify.element('보스 중간 보스(B4_MiddleBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MiddleBoss', 악마값글(읽음, 'B4_MiddleBoss'), 악마기대글(기대, 'B4_MiddleBoss'))) && ok;
      ok = (await verify.element('보스 중간 보스(B4_MiddleBoss_6)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MiddleBoss_6', 악마값글(읽음, 'B4_MiddleBoss_6'), 악마기대글(기대, 'B4_MiddleBoss_6'))) && ok;
      ok = (await verify.element('3웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterBeholder_Wave 3', 악마값글(읽음, 'B4_MonsterBeholder_Wave 3'), 악마기대글(기대, 'B4_MonsterBeholder_Wave 3'))) && ok;
      ok = (await verify.element('4웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterBeholder_Wave 4', 악마값글(읽음, 'B4_MonsterBeholder_Wave 4'), 악마기대글(기대, 'B4_MonsterBeholder_Wave 4'))) && ok;
      ok = (await verify.element('5웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterBeholder_Wave 5', 악마값글(읽음, 'B4_MonsterBeholder_Wave 5'), 악마기대글(기대, 'B4_MonsterBeholder_Wave 5'))) && ok;
      ok = (await verify.element('7웨이브 눈알 악마 B4_MonsterBeholder_Wave(B4_MonsterBeholder_Wave 7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterBeholder_Wave 7', 악마값글(읽음, 'B4_MonsterBeholder_Wave 7'), 악마기대글(기대, 'B4_MonsterBeholder_Wave 7'))) && ok;
      ok = (await verify.element('4웨이브 큰 유령(B4_MonsterGhostBig_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhostBig_Wave4', 악마값글(읽음, 'B4_MonsterGhostBig_Wave4'), 악마기대글(기대, 'B4_MonsterGhostBig_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 큰 유령(B4_MonsterGhostBig_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhostBig_Wave5', 악마값글(읽음, 'B4_MonsterGhostBig_Wave5'), 악마기대글(기대, 'B4_MonsterGhostBig_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 큰 유령(B4_MonsterGhostBig_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhostBig_Wave7', 악마값글(읽음, 'B4_MonsterGhostBig_Wave7'), 악마기대글(기대, 'B4_MonsterGhostBig_Wave7'))) && ok;
      ok = (await verify.element('1웨이브 유령(B4_MonsterGhost_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave1', 악마값글(읽음, 'B4_MonsterGhost_Wave1'), 악마기대글(기대, 'B4_MonsterGhost_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 유령(B4_MonsterGhost_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave2', 악마값글(읽음, 'B4_MonsterGhost_Wave2'), 악마기대글(기대, 'B4_MonsterGhost_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 유령(B4_MonsterGhost_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave3', 악마값글(읽음, 'B4_MonsterGhost_Wave3'), 악마기대글(기대, 'B4_MonsterGhost_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 유령(B4_MonsterGhost_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave4', 악마값글(읽음, 'B4_MonsterGhost_Wave4'), 악마기대글(기대, 'B4_MonsterGhost_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 유령(B4_MonsterGhost_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave5', 악마값글(읽음, 'B4_MonsterGhost_Wave5'), 악마기대글(기대, 'B4_MonsterGhost_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 유령(B4_MonsterGhost_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterGhost_Wave7', 악마값글(읽음, 'B4_MonsterGhost_Wave7'), 악마기대글(기대, 'B4_MonsterGhost_Wave7'))) && ok;
      ok = (await verify.element('3웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterMimic_Wave 3', 악마값글(읽음, 'B4_MonsterMimic_Wave 3'), 악마기대글(기대, 'B4_MonsterMimic_Wave 3'))) && ok;
      ok = (await verify.element('4웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterMimic_Wave 4', 악마값글(읽음, 'B4_MonsterMimic_Wave 4'), 악마기대글(기대, 'B4_MonsterMimic_Wave 4'))) && ok;
      ok = (await verify.element('5웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterMimic_Wave 5', 악마값글(읽음, 'B4_MonsterMimic_Wave 5'), 악마기대글(기대, 'B4_MonsterMimic_Wave 5'))) && ok;
      ok = (await verify.element('7웨이브 미믹 B4_MonsterMimic_Wave(B4_MonsterMimic_Wave 7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterMimic_Wave 7', 악마값글(읽음, 'B4_MonsterMimic_Wave 7'), 악마기대글(기대, 'B4_MonsterMimic_Wave 7'))) && ok;
      ok = (await verify.element('1웨이브 원거리 악마(B4_MonsterRangeDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave1', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave1'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 원거리 악마(B4_MonsterRangeDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave2', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave2'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 원거리 악마(B4_MonsterRangeDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave3', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave3'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 원거리 악마(B4_MonsterRangeDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave4', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave4'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 원거리 악마(B4_MonsterRangeDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave5', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave5'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 원거리 악마(B4_MonsterRangeDevil_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRangeDevil_Wave7', 악마값글(읽음, 'B4_MonsterRangeDevil_Wave7'), 악마기대글(기대, 'B4_MonsterRangeDevil_Wave7'))) && ok;
      ok = (await verify.element('1웨이브 붉은 악마(B4_MonsterRedDevil_Wave1)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave1', 악마값글(읽음, 'B4_MonsterRedDevil_Wave1'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave1'))) && ok;
      ok = (await verify.element('2웨이브 붉은 악마(B4_MonsterRedDevil_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave2', 악마값글(읽음, 'B4_MonsterRedDevil_Wave2'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 붉은 악마(B4_MonsterRedDevil_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave3', 악마값글(읽음, 'B4_MonsterRedDevil_Wave3'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 붉은 악마(B4_MonsterRedDevil_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave4', 악마값글(읽음, 'B4_MonsterRedDevil_Wave4'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 붉은 악마(B4_MonsterRedDevil_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave5', 악마값글(읽음, 'B4_MonsterRedDevil_Wave5'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 붉은 악마(B4_MonsterRedDevil_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterRedDevil_Wave7', 악마값글(읽음, 'B4_MonsterRedDevil_Wave7'), 악마기대글(기대, 'B4_MonsterRedDevil_Wave7'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B4_MonsterSlimeMini_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlimeMini_Wave2', 악마값글(읽음, 'B4_MonsterSlimeMini_Wave2'), 악마기대글(기대, 'B4_MonsterSlimeMini_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B4_MonsterSlimeMini_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlimeMini_Wave3', 악마값글(읽음, 'B4_MonsterSlimeMini_Wave3'), 악마기대글(기대, 'B4_MonsterSlimeMini_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B4_MonsterSlimeMini_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlimeMini_Wave4', 악마값글(읽음, 'B4_MonsterSlimeMini_Wave4'), 악마기대글(기대, 'B4_MonsterSlimeMini_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B4_MonsterSlimeMini_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlimeMini_Wave5', 악마값글(읽음, 'B4_MonsterSlimeMini_Wave5'), 악마기대글(기대, 'B4_MonsterSlimeMini_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 슬라임(B4_MonsterSlimeMini_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlimeMini_Wave7', 악마값글(읽음, 'B4_MonsterSlimeMini_Wave7'), 악마기대글(기대, 'B4_MonsterSlimeMini_Wave7'))) && ok;
      ok = (await verify.element('2웨이브 슬라임(B4_MonsterSlime_Wave2)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlime_Wave2', 악마값글(읽음, 'B4_MonsterSlime_Wave2'), 악마기대글(기대, 'B4_MonsterSlime_Wave2'))) && ok;
      ok = (await verify.element('3웨이브 슬라임(B4_MonsterSlime_Wave3)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlime_Wave3', 악마값글(읽음, 'B4_MonsterSlime_Wave3'), 악마기대글(기대, 'B4_MonsterSlime_Wave3'))) && ok;
      ok = (await verify.element('4웨이브 슬라임(B4_MonsterSlime_Wave4)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlime_Wave4', 악마값글(읽음, 'B4_MonsterSlime_Wave4'), 악마기대글(기대, 'B4_MonsterSlime_Wave4'))) && ok;
      ok = (await verify.element('5웨이브 슬라임(B4_MonsterSlime_Wave5)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlime_Wave5', 악마값글(읽음, 'B4_MonsterSlime_Wave5'), 악마기대글(기대, 'B4_MonsterSlime_Wave5'))) && ok;
      ok = (await verify.element('7웨이브 슬라임(B4_MonsterSlime_Wave7)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_MonsterSlime_Wave7', 악마값글(읽음, 'B4_MonsterSlime_Wave7'), 악마기대글(기대, 'B4_MonsterSlime_Wave7'))) && ok;
      ok = (await verify.element('보스 토끼(B4_RabbitBoss)의 체력 · 빠르기 · 공격 간격이 악마 표와 같다', 'monster:B4_RabbitBoss', 악마값글(읽음, 'B4_RabbitBoss'), 악마기대글(기대, 'B4_RabbitBoss'))) && ok;
      await verify('여섯째 맵 「고요한 유적지」 악마 값을 읽으면 악마 표의 체력 · 빠르기 · 공격 간격과 같다', ok, true);
    });
  });

  await test.case(여섯째웨이브표, async ({ expected }) => {
    await test.step('여섯째 맵에 들어가 있는 것을 준비한다', async () => {
      await 맵에들어가있기(game, '고요한 유적지', 'BossRoom4');
    });
    await test.step('여섯째 맵 출현기 웨이브 값을 읽는다', async () => {
      const 웨이브 = await 웨이브표읽기(game);
      const 웨이브기대 = 웨이브표기대(expected.웨이브표);
      let ok = true;
      ok = (await verify.element('여섯째 맵 웨이브 표의 길 수가 기대값과 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.길수, expected.길수)) && ok;
      ok = (await verify.element('여섯째 맵 웨이브 표의 카운트다운 초가 기대값과 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.카운트다운, expected.카운트다운초)) && ok;
      ok = (await verify.element('여섯째 맵 웨이브 표의 길마다 시작 고기가 기대값과 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.시작고기, expected.시작고기)) && ok;
      ok = (await verify.element('여섯째 맵 웨이브 표의 쉬는 시간이 기대값과 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.쉬는시간, expected.쉬는시간)) && ok;
      ok = (await verify.element('여섯째 맵 1웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.웨이브들[0] ?? '읽지 못함', 웨이브기대[0] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 2웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.웨이브들[1] ?? '읽지 못함', 웨이브기대[1] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 3웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4', 웨이브.웨이브들[2] ?? '읽지 못함', 웨이브기대[2] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 4웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4 2', 웨이브.웨이브들[3] ?? '읽지 못함', 웨이브기대[3] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 5웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4 2', 웨이브.웨이브들[4] ?? '읽지 못함', 웨이브기대[4] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 6웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4 2', 웨이브.웨이브들[5] ?? '읽지 못함', 웨이브기대[5] ?? '기대 표에 없음')) && ok;
      ok = (await verify.element('여섯째 맵 7웨이브에 나오는 악마와 수가 웨이브 표와 같다', 'wave:MonsterSpawner@BossRoom4 2', 웨이브.웨이브들[6] ?? '읽지 못함', 웨이브기대[6] ?? '기대 표에 없음')) && ok;
      await verify('여섯째 맵 「고요한 유적지」 출현기를 읽으면 웨이브마다 길에 나오는 악마가 웨이브 표와 같다', ok, true);
    });
  });
});
