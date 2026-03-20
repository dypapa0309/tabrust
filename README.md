# 30초 광클 챌린지 배포용 구조

## 파일 구조
- `src/components/TapBurstChallengeGame.jsx`
- `src/lib/gameConstants.js`
- `src/lib/gameUtils.js`

## 바로 붙이는 법
1. 기존 컴포넌트를 `TapBurstChallengeGame.jsx`로 교체
2. 상수/유틸 파일 2개 추가
3. 사용 중인 라우트 또는 페이지에서 아래처럼 import

```jsx
import TapBurstChallengeGame from '@/components/TapBurstChallengeGame';

export default function Page() {
  return <TapBurstChallengeGame />;
}
```

## 애드센스 붙이는 위치
현재 `AdSlot` 컴포넌트가 3군데 들어가 있음.
- 상단 배너 광고 자리
- 결과 화면 광고 자리
- 하단 배너 광고 자리

배포 시 `AdSlot` 내부를 실제 애드센스 코드로 바꾸면 됨.

## 권장
- 결과 화면 광고가 가장 자연스러움
- 모바일은 상단 1개 + 결과 1개 정도가 UX 밸런스 좋음
- 게임판 내부에는 광고를 넣지 않는 편이 유지율에 좋음
