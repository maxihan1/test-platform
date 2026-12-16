// 4인 실제 플레이 입장 — 패드 4개로 로비를 지나 캣피 넷으로 맵에 들어간다. 들어가면 run4.sh 가 고양이마다 real.ts 를 띄운다(FQS-F4-03)
import { Game } from 'control-cli';
import { gameLink } from '@platform/kit/game';

import { 넷이판들어가기 } from './four-lobby.helper.js';

const [맵 = '고요한 유적지', 식물 = '쌍둥이 꽃,눈 버섯,불 꽃'] = process.argv.slice(2);
const game = new Game(await gameLink(process.env));
// 캐릭터 번호 2 는 캣피 — 캐릭터 선택 화면에서 RB 로 넘기며 avatarIdx 로 확인했다(1 은 보보)
console.log(`입장 ${await 넷이판들어가기(game, { 캐릭터: 2, 식물: 식물.split(','), 맵 })}`);
process.exit(0);
