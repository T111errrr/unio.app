import type { CSSProperties, ReactNode } from "react";
import { Mascot } from "@/components/onboarding/Mascot";
import { Ornament } from "@/components/onboarding/Ornament";
import type { IconName } from "@/components/ui/Icon";

type Props = {
  /** Kalimat pada gelembung di panel visual (desktop). */
  speech: string;
  /** `login` = Masuk / Lupa password (maskot miring ke kiri); `signup` = Welcome / Daftar. */
  variant?: "login" | "signup";
  children: ReactNode;
};

/** Posisi (px) dihitung dari titik tengah panel, mengikuti Figma desktop 161:9673 (Welcome) dan 161:9718 (Masuk). */
const SCENES: Record<
  NonNullable<Props["variant"]>,
  {
    mascot: { dx: number; dy: number; rotate: number };
    bubble: { dx: number; dy: number };
    ornaments: { icon: IconName; size: number; tone: "light" | "dark"; dx: number; dy: number; rotate: number }[];
  }
> = {
  signup: {
    mascot: { dx: -202, dy: -120, rotate: 4 },
    bubble: { dx: -153, dy: -195 },
    ornaments: [
      { icon: "nav-recap", size: 34, tone: "light", dx: -23, dy: -305, rotate: 0 },
      { icon: "nav-finance", size: 48, tone: "light", dx: 158, dy: -279, rotate: 8 },
      { icon: "mic", size: 64, tone: "dark", dx: -237, dy: -242, rotate: 0 },
      { icon: "nav-notes", size: 56, tone: "dark", dx: -220, dy: 169, rotate: 0 },
      { icon: "nav-tasks", size: 40, tone: "light", dx: 194, dy: 136, rotate: 8 },
    ],
  },
  login: {
    mascot: { dx: -184, dy: -152, rotate: -3 },
    bubble: { dx: -153, dy: -195 },
    ornaments: [
      { icon: "lock", size: 52, tone: "dark", dx: -217, dy: -253, rotate: 0 },
      { icon: "mail", size: 44, tone: "light", dx: 179, dy: -259, rotate: 6 },
      { icon: "device-phone", size: 60, tone: "dark", dx: -231, dy: 151, rotate: 0 },
      { icon: "checkbox-on", size: 40, tone: "light", dx: 196, dy: 176, rotate: 0 },
    ],
  },
};

const at = (dx: number, dy: number): CSSProperties => ({ left: `calc(50% + ${dx}px)`, top: `calc(50% + ${dy}px)` });

/** Kerangka layar auth: panel visual di kiri (hanya ≥ 1024 px) + formulir di tengah/kanan. */
export function AuthShell({ speech, variant = "signup", children }: Props) {
  const scene = SCENES[variant];
  return (
    <div className="flex min-h-dvh bg-background text-ink">
      <aside
        aria-hidden="true"
        className="relative m-3 hidden w-[45%] max-w-2xl shrink-0 overflow-hidden rounded-(--radius-card) bg-surface-inset lg:block"
      >
        <Mascot
          rotate={scene.mascot.rotate}
          className="absolute shadow-(--shadow-card-elevated)"
          style={{ width: 400, height: 232, ...at(scene.mascot.dx, scene.mascot.dy) }}
        />
        {scene.ornaments.map((o) => (
          <Ornament key={o.icon} icon={o.icon} size={o.size} tone={o.tone} rotate={o.rotate} style={at(o.dx, o.dy)} />
        ))}
        <p
          className="t-body-em absolute rounded-(--radius-xl) bg-surface px-5 py-3 text-ink shadow-(--shadow-card-soft)"
          style={at(scene.bubble.dx, scene.bubble.dy)}
        >
          {speech}
        </p>
      </aside>
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="flex w-full max-w-100 flex-col gap-6">{children}</div>
      </main>
    </div>
  );
}
