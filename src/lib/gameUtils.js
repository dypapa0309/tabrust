import { BASE_TARGET_LIFETIME, GAME_TIME } from './gameConstants';

export function pickTargetType(secondsLeft) {
  const elapsed = GAME_TIME - secondsLeft;
  const roll = Math.random();

  if (elapsed < 10) {
    if (roll < 0.8) return 'normal';
    if (roll < 0.95) return 'bonus';
    return 'trap';
  }

  if (elapsed < 20) {
    if (roll < 0.67) return 'normal';
    if (roll < 0.87) return 'bonus';
    return 'trap';
  }

  if (roll < 0.55) return 'normal';
  if (roll < 0.8) return 'bonus';
  return 'trap';
}

export function getSpawnInterval(secondsLeft) {
  const elapsed = GAME_TIME - secondsLeft;
  if (elapsed < 10) return 690;
  if (elapsed < 20) return 470;
  return 280;
}

export function getLifetime(secondsLeft) {
  const elapsed = GAME_TIME - secondsLeft;
  if (elapsed < 10) return BASE_TARGET_LIFETIME;
  if (elapsed < 20) return 720;
  return 500;
}

export function getRank(score) {
  if (score <= 10) return '입문자';
  if (score <= 25) return '예열 완료';
  if (score <= 45) return '고속 손가락';
  if (score <= 70) return '상위권';
  return '괴물';
}

export function makeComment(score) {
  if (score <= 10) return '아직 손가락이 잠들어 있다. 한 판 더 해야 진짜 시작이지.';
  if (score <= 40) return '속도감은 올라왔다. 이제부터는 콤보 유지가 핵심이다.';
  if (score <= 70) return '꽤 잘했다. 친구한테 보내면 바로 경쟁 붙는 점수다.';
  return '이건 거의 반사신경 광고다. 손가락에 부스터 달린 수준.';
}

export function getMultiplier(combo) {
  if (combo >= 18) return 3;
  if (combo >= 10) return 2;
  return 1;
}

export function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}
