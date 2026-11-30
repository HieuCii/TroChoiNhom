import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Check,
  Clock3,
  Eye,
  Feather,
  History,
  Minus,
  Plus,
  Smile,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
import { playLand, playTick, unlockAudio } from "@/game/audio";
import {
  CATEGORIES,
  categoryById,
  mentionedNames,
  takeQuestion,
  type CategoryId,
  type PlayerRef,
} from "@/game/questions";
import { pickIndex } from "@/game/wheel-math";
import { Wheel, type WheelHandle } from "@/game/Wheel";

type Player = PlayerRef;

type Turn = {
  id: string;
  playerId: string;
  playerName: string;
  category: CategoryId;
  text: string;
  fresh: boolean;
  fingerprint: string;
};

type Phase = "lobby" | "wheel" | "kinds" | "card";

type Save = {
  v: 1;
  players: Player[];
  used: string[];
  history: Turn[];
  minted: number;
  muted: boolean;
  spins: number;
};

const STORAGE_KEY = "hoi-xoay-v1";
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 12;

const ICONS = {
  that: Eye,
  thach: Zap,
  hai: Smile,
  kyuc: Clock3,
  tam: Feather,
  nhanh: Timer,
} as const;

const DOT = ["bg-coral", "bg-cream", "bg-jade", "bg-gold"] as const;

function defaultPlayers(): Player[] {
  return [1, 2, 3, 4].map((n) => ({ id: `p${n}`, name: `Bạn ${n}` }));
}

function cleanName(value: string): string {
  return value.replace(/[{}]/g, "").replace(/\s+/g, " ").trim().slice(0, 18);
}

function loadSave(): Save | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as Save;
    if (data?.v !== 1 || !Array.isArray(data.players) || data.players.length < MIN_PLAYERS) {
      return null;
    }
    return {
      v: 1,
      players: data.players.slice(0, MAX_PLAYERS).map((player, index) => ({
        id: String(player.id || `p${index + 1}`),
        name: cleanName(String(player.name || "")) || `Bạn ${index + 1}`,
      })),
      used: Array.isArray(data.used) ? data.used.filter((item) => typeof item === "string") : [],
      history: Array.isArray(data.history) ? data.history.slice(0, 50) : [],
      minted: typeof data.minted === "number" ? data.minted : 0,
      muted: Boolean(data.muted),
      spins: typeof data.spins === "number" ? data.spins : 0,
    };
  } catch {
    return null;
  }
}

function Highlighted({ text, names, self }: { text: string; names: string[]; self: string }) {
  const hits = mentionedNames(text, names);
  if (hits.length === 0) return <>{text}</>;
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(${hits.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}])`,
    "gu",
  );
  const parts = text.split(pattern);
  return (
    <>
      {parts.map((part, index) => {
        if (!hits.includes(part)) return <span key={index}>{part}</span>;
        const mine = part === self;
        return (
          <span key={index} className={mine ? "text-jade" : "text-coral"}>
            {part}
          </span>
        );
      })}
    </>
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function Game() {
  const [hydrated, setHydrated] = useState(false);
  const [players, setPlayers] = useState<Player[]>(defaultPlayers);
  const [used, setUsed] = useState<string[]>([]);
  const [history, setHistory] = useState<Turn[]>([]);
  const [minted, setMinted] = useState(0);
  const [muted, setMuted] = useState(false);
  const [spins, setSpins] = useState(0);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [lastWinnerId, setLastWinnerId] = useState<string | null>(null);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [liveIndex, setLiveIndex] = useState(0);
  const [nudge, setNudge] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [forgetArmed, setForgetArmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [recentPatterns, setRecentPatterns] = useState<string[]>([]);
  const [reduced, setReduced] = useState(false);
  const wheelRef = useRef<WheelHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(10);

  useEffect(() => {
    const saved = loadSave();
    if (saved) {
      setPlayers(saved.players);
      setUsed(saved.used);
      setHistory(saved.history);
      setMinted(saved.minted);
      setMuted(saved.muted);
      setSpins(saved.spins);
    }
    setHydrated(true);
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);
    const onChange = () => setReduced(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const payload: Save = {
      v: 1,
      players,
      used,
      history: history.slice(0, 50),
      minted,
      muted,
      spins,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [hydrated, players, used, history, minted, muted, spins]);

  useEffect(() => {
    if (phase === "wheel" || phase === "lobby") return;
    panelRef.current?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "nearest",
    });
  }, [phase, turn?.id, reduced]);

  const winner = players.find((player) => player.id === winnerId) ?? null;
  const names = players.map((player) => player.name);
  const duplicate = hasDuplicate(players);

  const setCount = (count: number) => {
    setFormError(null);
    setPlayers((current) => {
      const next = current.slice(0, count);
      while (next.length < count) {
        idRef.current += 1;
        const n = next.length + 1;
        next.push({ id: `n${idRef.current}`, name: `Bạn ${n}` });
      }
      return next;
    });
  };

  const startTable = () => {
    const named = players.map((player) => ({ ...player, name: cleanName(player.name) }));
    if (named.some((player) => !player.name)) {
      setFormError("Mỗi người cần một tên.");
      setPlayers(named);
      return;
    }
    if (hasDuplicate(named)) {
      setFormError("Tên không được trùng — vòng quay sẽ không biết gọi ai.");
      setPlayers(named);
      return;
    }
    setPlayers(named);
    setFormError(null);
    setPhase("wheel");
    setWinnerId(null);
    setTurn(null);
  };

  const spinLock = useRef(false);
  const spinRef = useRef<() => Promise<void>>(async () => {});

  const spin = async () => {
    if (spinLock.current || phase !== "wheel" || players.length < 2) return;
    spinLock.current = true;
    unlockAudio();
    const lastIndex = players.findIndex((player) => player.id === lastWinnerId);
    const index = pickIndex(players.length, lastIndex >= 0 ? lastIndex : null, Math.random);
    setSpinning(true);
    setHistoryOpen(false);
    const turns = reduced ? 1 : 5 + Math.floor(Math.random() * 2);
    const duration = reduced ? 450 : 4200;
    try {
      await wheelRef.current?.spinTo(index, duration, turns);
      const person = players[index];
      if (!person) return;
      setWinnerId(person.id);
      setLastWinnerId(person.id);
      setSpins((value) => value + 1);
      setPhase("kinds");
      playLand(muted);
      if (!muted && !reduced) navigator.vibrate?.(18);
    } finally {
      spinLock.current = false;
      setSpinning(false);
    }
  };

  const choose = (category: CategoryId) => {
    if (!winner) return;
    unlockAudio();
    const usedSet = new Set(used);
    const drawn = takeQuestion({
      category,
      self: winner,
      players,
      used: usedSet,
      recentPatternIds: recentPatterns,
    });
    const nextTurn: Turn = {
      id: `t${Date.now()}`,
      playerId: winner.id,
      playerName: winner.name,
      category,
      text: drawn.text,
      fresh: drawn.fresh,
      fingerprint: drawn.fingerprint,
    };
    setUsed((current) => [...current, drawn.fingerprint]);
    setRecentPatterns((current) => [drawn.patternId, ...current].slice(0, 12));
    if (drawn.fresh) setMinted((value) => value + 1);
    setTurn(nextTurn);
    setHistory((current) => [nextTurn, ...current].slice(0, 50));
    setPhase("card");
  };

  const another = () => {
    if (!winner || !turn) return;
    unlockAudio();
    const usedSet = new Set(used);
    const drawn = takeQuestion({
      category: turn.category,
      self: winner,
      players,
      used: usedSet,
      recentPatternIds: recentPatterns,
    });
    const nextTurn: Turn = {
      ...turn,
      id: `t${Date.now()}`,
      text: drawn.text,
      fresh: drawn.fresh,
      fingerprint: drawn.fingerprint,
    };
    setUsed((current) =>
      current.includes(drawn.fingerprint) ? current : [...current, drawn.fingerprint],
    );
    setRecentPatterns((current) => [drawn.patternId, ...current].slice(0, 12));
    if (drawn.fresh) setMinted((value) => value + 1);
    setTurn(nextTurn);
    setHistory((current) => [nextTurn, ...current.filter((item) => item.id !== turn.id)].slice(0, 50));
  };

  const backToWheel = () => {
    setPhase("wheel");
    setTurn(null);
    setWinnerId(null);
  };

  const forget = () => {
    setUsed([]);
    setHistory([]);
    setMinted(0);
    setSpins(0);
    setRecentPatterns([]);
    setForgetArmed(false);
    setTurn(null);
  };

  spinRef.current = spin;

  useEffect(() => {
    if (phase !== "wheel" || spinning) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== " " && event.key !== "Enter") return;
      const target = event.target;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
      event.preventDefault();
      void spinRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, spinning]);

  const onCross = (index: number) => {
    setLiveIndex(index);
    setNudge((value) => value + 1);
    playTick(muted);
  };

  return (
    <main className="safe-bottom mx-auto min-h-dvh w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
      {phase === "lobby" ? (
        <Lobby
          players={players}
          usedCount={used.length}
          minted={minted}
          duplicate={duplicate}
          error={formError}
          canContinue={spins > 0 || history.length > 0}
          forgetArmed={forgetArmed}
          onCount={setCount}
          onName={(id, name) => {
            setFormError(null);
            setPlayers((current) =>
              current.map((player) => (player.id === id ? { ...player, name } : player)),
            );
          }}
          onStart={startTable}
          onArmForget={() => setForgetArmed(true)}
          onCancelForget={() => setForgetArmed(false)}
          onForget={forget}
        />
      ) : (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-10">
          <section className="flex flex-col items-center gap-4">
            <header className="flex w-full flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                  Hỏi Xoay
                </p>
                <p className="text-sm text-cream/70">
                  Lượt {spins}
                  {spinning ? ` · đang chỉ ${players[liveIndex]?.name ?? ""}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <IconButton
                  label={muted ? "Bật tiếng" : "Tắt tiếng"}
                  onClick={() => {
                    unlockAudio();
                    setMuted((value) => !value);
                  }}
                >
                  {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
                </IconButton>
                <IconButton
                  label={historyOpen ? "Đóng lịch sử" : "Xem câu đã ra"}
                  onClick={() => setHistoryOpen((value) => !value)}
                >
                  <History className="size-5" />
                </IconButton>
                <button
                  type="button"
                  onClick={() => {
                    if (spinning) return;
                    setPhase("lobby");
                  }}
                  className="press inline-flex min-h-11 items-center gap-2 rounded-full border border-cream/20 px-3 text-sm font-semibold text-cream"
                >
                  <Users className="size-4" />
                  Sửa bàn
                </button>
              </div>
            </header>

            <div className={phase === "wheel" ? "wheel-stage" : "wheel-stage is-side"}>
              <Wheel ref={wheelRef} names={names} nudge={nudge} onCross={onCross} />
            </div>

            <p className="min-h-6 text-center text-sm text-cream/75" aria-live="polite">
              {spinning
                ? "Kim đang chạy…"
                : winner
                  ? `Dừng ở ${winner.name}`
                  : "Kim chỉ ai, người đó nhận câu."}
            </p>

            {phase === "wheel" ? (
              <button
                type="button"
                onClick={() => void spin()}
                disabled={spinning}
                className="press h-14 w-full max-w-sm rounded-full bg-coral text-lg font-bold text-ink disabled:opacity-60"
              >
                {spinning ? "Đang quay" : "Quay"}
              </button>
            ) : null}

            <p className="max-w-sm text-center text-xs leading-relaxed text-cream/60">
              Đã ra {used.length} câu, không câu nào lặp.
              {minted > 0 ? ` ${minted} câu được viết thêm trong lúc chơi.` : " Hết câu cũ, ngân hàng tự viết câu mới."}
            </p>

            {historyOpen ? (
              <HistoryList history={history} onClose={() => setHistoryOpen(false)} />
            ) : null}
          </section>

          <section ref={panelRef} className="min-w-0">
            {phase === "wheel" ? (
              <div key="ready" className="panel-enter flex flex-col gap-4 rounded-3xl border border-cream/15 bg-cream/6 p-5">
                <h1 className="text-2xl font-bold tracking-tight text-balance">Cả bàn một máy.</h1>
                <p className="text-base leading-relaxed text-cream/80">
                  Quay ra một người. Xong, mọi người cùng chọn kiểu câu — không ai bị ấn một đề có sẵn.
                  Câu đã hiện sẽ bị loại, và bộ câu tiếp tục được viết mới.
                </p>
                <ul className="grid grid-cols-2 gap-2 text-sm">
                  {CATEGORIES.map((category) => {
                    const Icon = ICONS[category.id];
                    return (
                      <li
                        key={category.id}
                        className="flex items-center gap-2 rounded-2xl border border-cream/10 px-3 py-2 text-cream/80"
                      >
                        <Icon className="size-4 text-gold" aria-hidden="true" />
                        {category.name}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {phase === "kinds" && winner ? (
              <div key={`kinds-${winner.id}-${spins}`} className="panel-enter flex flex-col gap-4">
                <div>
                  <p className="text-sm font-semibold tracking-wide text-gold uppercase">Đến lượt</p>
                  <h1 className="mt-1 text-4xl font-extrabold tracking-tight">{winner.name}</h1>
                  <p className="mt-2 text-base leading-relaxed text-cream/75">
                    Chọn kiểu câu. Câu lấy ra sẽ không quay lại vòng này.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {CATEGORIES.map((category) => {
                    const Icon = ICONS[category.id];
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => choose(category.id)}
                        className="press flex min-h-20 flex-col items-start gap-1 rounded-3xl border border-cream/15 bg-surface px-4 py-3 text-left"
                      >
                        <Icon className="size-5 text-gold" aria-hidden="true" />
                        <span className="text-lg font-bold">{category.name}</span>
                        <span className="text-sm text-cream/65">{category.hint}</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={backToWheel}
                  className="press min-h-11 self-start text-sm font-semibold text-cream/70 underline decoration-cream/30 underline-offset-4"
                >
                  Không ưng người này, quay lại
                </button>
              </div>
            ) : null}

            {phase === "card" && turn && winner ? (
              <article
                key={turn.fingerprint}
                className="panel-enter flex flex-col gap-5 rounded-3xl bg-cream p-5 text-ink sm:p-7"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-coral px-3 py-1 text-sm font-bold text-ink">
                    {categoryById(turn.category).name}
                  </span>
                  <span className="text-sm font-semibold text-ink/70">{turn.playerName} trả lời</span>
                  {turn.fresh ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-gold px-2 py-1 text-xs font-bold text-ink">
                      <Sparkles className="size-3.5" aria-hidden="true" />
                      Câu mới
                    </span>
                  ) : null}
                </div>
                <h2 className="text-2xl leading-snug font-bold text-balance sm:text-3xl">
                  <Highlighted text={turn.text} names={names} self={winner.name} />
                </h2>
                <p className="text-sm leading-relaxed text-ink/70">
                  Câu này đã bị loại khỏi ngân hàng. Đổi câu cũng không làm nó quay lại.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={backToWheel}
                    className="press inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-base font-bold text-cream"
                  >
                    <Check className="size-5" />
                    Xong, quay tiếp
                  </button>
                  <button
                    type="button"
                    onClick={another}
                    className="press h-12 flex-1 rounded-full border border-ink/20 text-base font-bold text-ink"
                  >
                    Câu khác
                  </button>
                </div>
              </article>
            ) : null}
          </section>
        </div>
      )}
    </main>
  );
}

function hasDuplicate(players: Player[]): boolean {
  const seen = new Set<string>();
  for (const player of players) {
    const key = cleanName(player.name).toLowerCase();
    if (!key) continue;
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="press inline-flex size-11 items-center justify-center rounded-full border border-cream/20 text-cream"
    >
      {children}
    </button>
  );
}

function HistoryList({ history, onClose }: { history: Turn[]; onClose: () => void }) {
  return (
    <div className="panel-enter w-full max-w-md rounded-3xl border border-cream/15 bg-ink/80 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wide text-gold uppercase">Câu đã ra</h2>
        <button type="button" onClick={onClose} className="press text-sm font-semibold text-cream/70">
          Đóng
        </button>
      </div>
      {history.length === 0 ? (
        <p className="text-sm text-cream/70">Chưa có câu nào. Quay một vòng trước.</p>
      ) : (
        <ol className="flex max-h-64 flex-col gap-3 overflow-auto pr-1">
          {history.map((item) => (
            <li key={item.id} className="border-b border-cream/10 pb-3 text-sm leading-relaxed last:border-0">
              <span className="font-bold text-gold">
                {item.playerName} · {categoryById(item.category).name}
              </span>
              {item.fresh ? <span className="text-cream/50"> · mới</span> : null}
              <span className="mt-1 block text-cream/85">{item.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Lobby({
  players,
  usedCount,
  minted,
  duplicate,
  error,
  canContinue,
  forgetArmed,
  onCount,
  onName,
  onStart,
  onArmForget,
  onCancelForget,
  onForget,
}: {
  players: Player[];
  usedCount: number;
  minted: number;
  duplicate: boolean;
  error: string | null;
  canContinue: boolean;
  forgetArmed: boolean;
  onCount: (count: number) => void;
  onName: (id: string, name: string) => void;
  onStart: () => void;
  onArmForget: () => void;
  onCancelForget: () => void;
  onForget: () => void;
}) {
  return (
    <div className="rise mx-auto flex w-full max-w-xl flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="text-xs font-semibold tracking-[0.22em] text-gold uppercase">Trò cho cả bàn</p>
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl">Hỏi Xoay</h1>
        <p className="max-w-lg text-lg leading-relaxed text-cream/80">
          Quay một tên. Cả nhóm chọn kiểu câu. Mỗi câu chỉ xuất hiện một lần — hết là ngân hàng tự viết thêm,
          không trùng câu cũ.
        </p>
      </header>

      <section className="flex flex-col gap-5 rounded-3xl border border-cream/15 bg-cream/6 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Số người</h2>
            <p className="text-sm text-cream/65">Từ hai đến mười hai</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Bớt một người"
              disabled={players.length <= MIN_PLAYERS}
              onClick={() => onCount(players.length - 1)}
              className="press inline-flex size-11 items-center justify-center rounded-full border border-cream/20 disabled:opacity-40"
            >
              <Minus className="size-5" />
            </button>
            <span className="w-8 text-center text-2xl font-extrabold tabular-nums">{players.length}</span>
            <button
              type="button"
              aria-label="Thêm một người"
              disabled={players.length >= MAX_PLAYERS}
              onClick={() => onCount(players.length + 1)}
              className="press inline-flex size-11 items-center justify-center rounded-full bg-gold text-ink disabled:opacity-40"
            >
              <Plus className="size-5" />
            </button>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {players.map((player, index) => (
            <li key={player.id}>
              <label className="flex min-h-12 items-center gap-3 rounded-2xl border border-cream/15 bg-ink/40 px-3">
                <span
                  className={`size-3 shrink-0 rounded-full ${DOT[index % DOT.length]}`}
                  aria-hidden="true"
                />
                <span className="sr-only">Tên người {index + 1}</span>
                <input
                  value={player.name}
                  maxLength={18}
                  onChange={(event) => onName(player.id, event.target.value)}
                  suppressHydrationWarning
                  className="h-12 w-full bg-transparent text-base font-semibold text-cream outline-none placeholder:text-cream/40"
                  placeholder={`Bạn ${index + 1}`}
                />
              </label>
            </li>
          ))}
        </ul>

        {error || duplicate ? (
          <p className="text-sm font-semibold text-gold" role="alert">
            {error ?? "Tên không được trùng."}
          </p>
        ) : null}

        <button
          type="button"
          onClick={onStart}
          className="press h-14 rounded-full bg-coral text-lg font-bold text-ink"
        >
          {canContinue ? "Tiếp tục bàn" : "Vào bàn"}
        </button>
      </section>

      <footer className="flex flex-col gap-3 text-sm leading-relaxed text-cream/65">
        <p>
          Trí nhớ câu nằm trên máy này.
          {usedCount > 0
            ? ` Đang nhớ ${usedCount} câu đã ra${minted > 0 ? `, ${minted} câu viết mới` : ""}.`
            : " Chưa có câu nào bị loại."}
        </p>
        {usedCount > 0 ? (
          forgetArmed ? (
            <div className="flex flex-wrap items-center gap-3">
              <span>Xóa trí nhớ câu? Tên người vẫn giữ.</span>
              <button type="button" onClick={onForget} className="press font-bold text-coral">
                Xóa
              </button>
              <button type="button" onClick={onCancelForget} className="press font-bold text-cream">
                Thôi
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onArmForget}
              className="press self-start font-semibold text-cream underline decoration-cream/30 underline-offset-4"
            >
              Quên câu đã ra
            </button>
          )
        ) : null}
      </footer>
    </div>
  );
}
