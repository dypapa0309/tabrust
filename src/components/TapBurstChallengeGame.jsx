import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, Share2, Trophy, Timer, Zap, Target, Flame, Sparkles } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BASE_TARGET_LIFETIME, GAME_TIME, MAX_TARGETS, TARGET_SIZE, TARGET_TYPES } from '../lib/gameConstants';
import { getLifetime, getMultiplier, getRank, getSpawnInterval, makeComment, pickTargetType, randomBetween } from '../lib/gameUtils';

function AdSlot({ label = '애드센스 영역', className = '' }) {
  return (
    <div
      className={`rounded-[1.5rem] border border-dashed border-white/15 bg-white/[0.03] px-4 py-5 text-center ${className}`}
      aria-label={label}
    >
      <p className="text-[11px] uppercase tracking-[0.24em] text-white/35">AdSense</p>
      <p className="mt-2 text-sm font-medium text-white/60">{label}</p>
      <p className="mt-1 text-xs text-white/35">배포 후 실제 광고 코드로 교체</p>
    </div>
  );
}

function ParticleBurst({ burst }) {
  const palette = {
    sky: 'bg-sky-300',
    gold: 'bg-amber-200',
    rose: 'bg-rose-300',
  };

  const particles = Array.from({ length: 10 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 10;
    const distance = 26 + ((index % 4) * 10);
    return {
      id: `${burst.id}-${index}`,
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
    };
  });

  return (
    <div className="pointer-events-none absolute z-30" style={{ left: burst.x, top: burst.y }}>
      <motion.div
        initial={{ scale: 0.5, opacity: 0.9 }}
        animate={{ scale: 1.8, opacity: 0 }}
        transition={{ duration: 0.32, ease: 'easeOut' }}
        className="absolute -left-10 -top-10 h-20 w-20 rounded-full bg-white/15 blur-md"
      />

      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          initial={{ x: 0, y: 0, opacity: 0.95, scale: 1 }}
          animate={{ x: particle.x, y: particle.y, opacity: 0, scale: 0.35 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className={`absolute left-0 top-0 h-3 w-3 rounded-full ${palette[burst.particle]}`}
        />
      ))}

      <motion.div
        initial={{ opacity: 1, y: 0, scale: 0.9 }}
        animate={{ opacity: 0, y: -52, scale: 1.18 }}
        transition={{ duration: 0.65, ease: 'easeOut' }}
        className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
      >
        <div className="text-3xl drop-shadow-[0_0_18px_rgba(255,255,255,0.18)]">{burst.emoji}</div>
        <div className={`mt-1 text-sm font-black ${burst.value >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
          {burst.value >= 0 ? `+${burst.value}` : burst.value}
        </div>
        <div className="text-[10px] font-semibold uppercase tracking-widest text-white/40">팡!</div>
      </motion.div>
    </div>
  );
}

export default function TapBurstChallengeGame() {
  const boardRef = useRef(null);
  const spawnTimerRef = useRef(null);
  const clockTimerRef = useRef(null);
  const cleanupTimersRef = useRef(new Map());

  const [phase, setPhase] = useState('ready');
  const [secondsLeft, setSecondsLeft] = useState(GAME_TIME);
  const [targets, setTargets] = useState([]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [bursts, setBursts] = useState([]);
  const [warningPulse, setWarningPulse] = useState(false);
  const [lastHitText, setLastHitText] = useState('준비됐으면 바로 시작');

  useEffect(() => {
    const saved = Number(window.localStorage.getItem('tap-burst-best') || 0);
    setBestScore(saved);
  }, []);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      window.localStorage.setItem('tap-burst-best', String(score));
    }
  }, [bestScore, score]);

  useEffect(() => {
    return () => {
      if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current);
      if (clockTimerRef.current) window.clearInterval(clockTimerRef.current);
      cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      cleanupTimersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (phase !== 'playing') return undefined;

    clockTimerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(clockTimerRef.current);
          if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current);
          cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
          cleanupTimersRef.current.clear();
          setTargets([]);
          setPhase('result');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(clockTimerRef.current);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'playing') return undefined;

    const spawn = () => {
      const board = boardRef.current;
      if (!board) return;

      const rect = board.getBoundingClientRect();
      const maxX = Math.max(12, rect.width - TARGET_SIZE - 12);
      const maxY = Math.max(12, rect.height - TARGET_SIZE - 12);
      const type = pickTargetType(secondsLeft);
      const id = `${Date.now()}-${Math.random()}`;
      const life = getLifetime(secondsLeft) || BASE_TARGET_LIFETIME;

      const nextTarget = {
        id,
        type,
        x: randomBetween(6, maxX),
        y: randomBetween(10, maxY),
        expiresAt: Date.now() + life,
      };

      setTargets((prev) => {
        const alive = prev.filter((item) => item.expiresAt > Date.now());
        const limited = alive.length >= MAX_TARGETS ? alive.slice(alive.length - (MAX_TARGETS - 1)) : alive;
        return [...limited, nextTarget];
      });

      const cleanupId = window.setTimeout(() => {
        setTargets((prev) => {
          const exists = prev.some((item) => item.id === id);
          if (!exists) return prev;
          setCombo(0);
          setLastHitText('놓쳤다. 콤보 끊김.');
          return prev.filter((item) => item.id !== id);
        });
        cleanupTimersRef.current.delete(id);
      }, life + 20);

      cleanupTimersRef.current.set(id, cleanupId);
      spawnTimerRef.current = window.setTimeout(spawn, getSpawnInterval(secondsLeft));
    };

    spawn();

    return () => {
      if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current);
    };
  }, [phase, secondsLeft]);

  useEffect(() => {
    setWarningPulse(secondsLeft <= 5 && phase === 'playing');
  }, [phase, secondsLeft]);

  const multiplier = useMemo(() => getMultiplier(combo), [combo]);

  const startGame = () => {
    if (spawnTimerRef.current) window.clearTimeout(spawnTimerRef.current);
    if (clockTimerRef.current) window.clearInterval(clockTimerRef.current);
    cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    cleanupTimersRef.current.clear();

    setPhase('playing');
    setSecondsLeft(GAME_TIME);
    setTargets([]);
    setScore(0);
    setCombo(0);
    setBursts([]);
    setLastHitText('좋아, 지금부터 손가락 폭주 시작');
  };

  const addBurst = (x, y, meta, value) => {
    const id = `${Date.now()}-${Math.random()}`;
    setBursts((prev) => [...prev, { id, x, y, emoji: meta.emoji, value, particle: meta.particle }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((item) => item.id !== id));
    }, 720);
  };

  const handleTap = (target) => {
    if (phase !== 'playing') return;

    const meta = TARGET_TYPES[target.type];
    cleanupTimersRef.current.get(target.id) && window.clearTimeout(cleanupTimersRef.current.get(target.id));
    cleanupTimersRef.current.delete(target.id);
    setTargets((prev) => prev.filter((item) => item.id !== target.id));

    const resolvedMultiplier = target.type === 'trap' ? 1 : getMultiplier(combo + 1);
    const resolvedPoints = target.type === 'trap' ? meta.points : meta.points * resolvedMultiplier;

    if (target.type === 'trap') {
      setCombo(0);
      setScore((prev) => Math.max(0, prev + meta.points));
      setLastHitText('함정 터짐. 점수 손해.');
    } else {
      setCombo((prev) => prev + 1);
      setScore((prev) => prev + resolvedPoints);
      setLastHitText(resolvedMultiplier >= 3 ? '콤보 폭주 중' : resolvedMultiplier === 2 ? '좋아, 배수 들어갔다' : '리듬 타는 중');
    }

    addBurst(target.x + TARGET_SIZE / 2, target.y + TARGET_SIZE / 2, meta, resolvedPoints);
  };

  const shareText = `나 방금 30초 광클 챌린지에서 ${score}점 찍음. ${makeComment(score)} 너도 해봐.`;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: '30초 광클 챌린지',
          text: shareText,
          url: window.location.href,
        });
        return;
      }

      await navigator.clipboard.writeText(`${shareText} ${window.location.href}`);
      window.alert('공유 문구가 복사됐어.');
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-4 sm:max-w-lg">
        <div className="mb-4 flex items-center justify-between rounded-[1.75rem] border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
          <div>
            <p className="text-xs text-white/55">터치해서 터뜨리는 미니게임</p>
            <h1 className="text-[1.35rem] font-black tracking-tight">30초 광클 챌린지</h1>
            <p className="mt-1 text-[11px] text-white/40">친구랑 바로 점수 경쟁 붙이기 좋은 구조</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/45">최고 기록</p>
            <p className="text-xl font-extrabold text-emerald-400">{bestScore}점</p>
          </div>
        </div>

        <AdSlot label="상단 배너 광고 자리" className="mb-4" />

        <div className="mb-4 grid grid-cols-3 gap-3">
          <Card className="rounded-[1.5rem] border-white/10 bg-white/5 text-white shadow-none">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-white/60">
                <Timer className="h-4 w-4" />
                <span className="text-xs">남은 시간</span>
              </div>
              <p className={`text-2xl font-black ${secondsLeft <= 5 && phase === 'playing' ? 'text-rose-400' : 'text-white'}`}>
                {secondsLeft}s
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-[1.5rem] border-white/10 bg-white/5 text-white shadow-none">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-white/60">
                <Target className="h-4 w-4" />
                <span className="text-xs">점수</span>
              </div>
              <p className="text-2xl font-black text-sky-400">{score}</p>
            </CardContent>
          </Card>

          <Card className="rounded-[1.5rem] border-white/10 bg-white/5 text-white shadow-none">
            <CardContent className="p-4">
              <div className="mb-2 flex items-center gap-2 text-white/60">
                <Zap className="h-4 w-4" />
                <span className="text-xs">배수</span>
              </div>
              <p className="text-2xl font-black text-amber-400">x{multiplier}</p>
              <p className="mt-1 text-xs text-white/40">연속 {combo}회</p>
            </CardContent>
          </Card>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-2 text-xs">
          <div className="rounded-2xl bg-sky-500/15 px-3 py-2 text-center text-sky-300">🫧 일반 +1</div>
          <div className="rounded-2xl bg-amber-400/15 px-3 py-2 text-center text-amber-300">⭐ 보너스 +2</div>
          <div className="rounded-2xl bg-rose-500/15 px-3 py-2 text-center text-rose-300">💣 함정 -3</div>
        </div>

        <div className="mb-3 flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-white/60">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-300" />
            <span>{lastHitText}</span>
          </div>
          <div className="flex items-center gap-1 text-white/45">
            <Sparkles className="h-4 w-4" />
            <span>후반으로 갈수록 더 빨라짐</span>
          </div>
        </div>

        <div
          ref={boardRef}
          className={`relative flex-1 overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-b from-[#10121c] via-[#14131e] to-[#09090b] shadow-2xl ${warningPulse ? 'ring-2 ring-rose-500/60' : ''}`}
          style={{ minHeight: 560, touchAction: 'manipulation' }}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.18),transparent_32%),radial-gradient(circle_at_30%_80%,rgba(253,224,71,0.1),transparent_26%),radial-gradient(circle_at_bottom,rgba(244,63,94,0.14),transparent_34%)]" />
          <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:18px_18px]" />

          <AnimatePresence>
            {phase === 'ready' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="absolute inset-0 z-20 flex items-center justify-center p-5"
              >
                <Card className="w-full rounded-[2rem] border-white/10 bg-black/60 text-white backdrop-blur-xl">
                  <CardContent className="p-6 text-center">
                    <p className="mb-2 text-sm text-white/60">귀여운 오브젝트를 터뜨리는 속도전</p>
                    <h2 className="mb-3 text-3xl font-black tracking-tight">30초 안에 얼마나 많이 팡팡 터뜨릴 수 있을까?</h2>
                    <p className="mb-5 text-sm leading-6 text-white/70">
                      초반엔 적응, 중반엔 몰입, 후반엔 거의 손가락 폭주. 보너스를 챙기고 함정은 피하면서 점수를 밀어 올려.
                    </p>
                    <div className="mb-5 grid grid-cols-3 gap-2 text-xs text-white/80">
                      <div className="rounded-2xl bg-white/5 p-3">초반 적응</div>
                      <div className="rounded-2xl bg-white/5 p-3">중반 몰입</div>
                      <div className="rounded-2xl bg-white/5 p-3">후반 광기</div>
                    </div>
                    <Button onClick={startGame} className="h-14 w-full rounded-2xl bg-emerald-500 text-base font-bold hover:bg-emerald-400">
                      시작하기
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {targets.map((target) => {
              const meta = TARGET_TYPES[target.type];
              return (
                <motion.button
                  key={target.id}
                  initial={{ opacity: 0, scale: 0.55, rotate: -8 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.45 }}
                  transition={{ duration: 0.12 }}
                  onPointerDown={(event) => {
                    event.preventDefault();
                    handleTap(target);
                  }}
                  className={`absolute z-10 flex h-[86px] w-[86px] select-none items-center justify-center rounded-full bg-gradient-to-br ${meta.gradient} ring-4 ${meta.ring} shadow-2xl ${meta.shadow}`}
                  style={{ left: target.x, top: target.y, touchAction: 'none' }}
                >
                  <div className="flex flex-col items-center justify-center text-white">
                    <div className="text-3xl leading-none">{meta.emoji}</div>
                    <div className="mt-1 text-sm font-black leading-none drop-shadow">{meta.label}</div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>

          <AnimatePresence>{bursts.map((burst) => <ParticleBurst key={burst.id} burst={burst} />)}</AnimatePresence>

          {secondsLeft <= 5 && phase === 'playing' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-x-0 top-4 z-10 text-center">
              <span className="rounded-full bg-rose-500/20 px-4 py-2 text-sm font-bold text-rose-300 backdrop-blur">
                마지막 {secondsLeft}초 · 손가락 풀가동
              </span>
            </motion.div>
          )}

          <AnimatePresence>
            {phase === 'result' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 flex items-center justify-center p-5"
              >
                <Card className="w-full rounded-[2rem] border-white/10 bg-black/70 text-white backdrop-blur-xl">
                  <CardContent className="p-6">
                    <div className="mb-4 flex items-center gap-2 text-amber-300">
                      <Trophy className="h-5 w-5" />
                      <span className="text-sm font-semibold">결과</span>
                    </div>

                    <p className="text-sm text-white/50">당신의 기록</p>
                    <h2 className="mt-1 text-5xl font-black tracking-tight text-emerald-400">{score}점</h2>
                    <p className="mt-3 text-lg font-bold">등급: {getRank(score)}</p>
                    <p className="mt-2 text-sm leading-6 text-white/70">{makeComment(score)}</p>

                    <div className="mt-5 rounded-3xl bg-white/5 p-4 text-sm text-white/75">
                      <p>
                        최고 기록: <span className="font-bold text-white">{bestScore}점</span>
                      </p>
                      <p className="mt-1">콤보 10회부터 x2, 18회부터 x3. 공유 한 번 잘 나오게 설계된 구조야.</p>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <Button onClick={startGame} className="h-12 rounded-2xl bg-emerald-500 font-bold hover:bg-emerald-400">
                        <RefreshCw className="mr-2 h-4 w-4" />
                        다시 도전
                      </Button>
                      <Button
                        onClick={handleShare}
                        variant="secondary"
                        className="h-12 rounded-2xl border border-white/15 bg-white/10 font-bold text-white hover:bg-white/15"
                      >
                        <Share2 className="mr-2 h-4 w-4" />
                        공유하기
                      </Button>
                    </div>

                    <AdSlot label="결과 화면 광고 자리" className="mt-5" />
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-4 grid gap-4">
          <div className="rounded-3xl border border-white/10 bg-white/5 p-4 text-center text-xs text-white/45">
            모바일에서는 터치, PC에서는 클릭으로 바로 플레이 가능.
          </div>
          <AdSlot label="하단 배너 광고 자리" />
        </div>
      </div>
    </div>
  );
}
