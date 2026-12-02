import { loadFont } from "@remotion/google-fonts/Figtree";
import {
  AbsoluteFill,
  Easing,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { CursorTrack, type CursorWaypoint } from "@/components/snap-cn/cursor-track";
import {
  BEZEL_WIDTH,
  DEVICE_HEIGHT,
  DEVICE_WIDTH,
  PhoneFrame,
} from "@/components/snap-cn/phone-frame";
type Caption = { text: string; startMs: number; endMs: number };
import { SnapCnUIProvider, defaultLightTheme, type SnapCnTheme } from "@/lib/snap-cn-ui";
import rec from "../public/recording.json";

const { fontFamily } = loadFont("normal", { weights: ["500", "600"], subsets: ["latin"] });

export const FPS = 30;
export const W = 1280;
export const H = 720;

// Fairlance tokens (src/app/globals.css in the app).
const NAVY = "#1e258f";
const INK = "#13152b";
const INK3 = "#60657d";
const CANVAS = "#f4f5f8";

const theme: SnapCnTheme = {
  ...defaultLightTheme,
  background: CANVAS,
  foreground: INK,
  card: "#ffffff",
  primary: NAVY,
  primaryForeground: "#ffffff",
  mutedForeground: INK3,
  fontFamily,
};

// The recording starts with ~0.9 s of page load; the demo starts after it.
const TRIM_MS = (rec.events.find((e) => e.name === "dashboard")?.t ?? 900);
const END_MS = rec.events.find((e) => e.name === "end")!.t;
const ev = (name: string) => rec.events.find((e) => e.name === name)! as { t: number; x?: number; y?: number };
const f = (recMs: number) => Math.round(((recMs - TRIM_MS) / 1000) * FPS);
const ms = (recMs: number) => recMs - TRIM_MS;

export const CLIP_FRAMES = f(END_MS);
export const OUTRO_FRAMES = 75;
export const DURATION = CLIP_FRAMES + OUTRO_FRAMES;

// Phone geometry: centered in a 640 px column on the left.
const COL_X = 70;
const COL_W = 600;
const PHONE_CX = COL_X + COL_W / 2;
const PHONE_CY = H / 2;
const SCREEN_W = DEVICE_WIDTH - BEZEL_WIDTH * 2; // 296
const SCREEN_H = DEVICE_HEIGHT - BEZEL_WIDTH * 2; // 632
const S = Math.max(SCREEN_W / rec.width, SCREEN_H / rec.height); // objectFit: cover
const OFF_Y = (SCREEN_H - rec.height * S) / 2;
const SCREEN_X0 = PHONE_CX - DEVICE_WIDTH / 2 + BEZEL_WIDTH;
const SCREEN_Y0 = PHONE_CY - DEVICE_HEIGHT / 2 + BEZEL_WIDTH;
// A point from the recording (CSS px) -> normalized frame coordinates.
const at = (p: { x?: number; y?: number }) => ({
  x: (SCREEN_X0 + (p.x ?? 0) * S) / W,
  y: (SCREEN_Y0 + OFF_Y + (p.y ?? 0) * S) / H,
});

// Taps happen 450 ms after each mark (see record.mjs).
const project = ev("click-project");
const make = ev("click-make");
const wa = ev("whatsapp");
const TRAVEL = 16;
const path: CursorWaypoint[] = [
  { at: f(project.t) - 30, ...at({ x: 330, y: 700 }), duration: 10 },
  { at: f(project.t + 450) - TRAVEL, ...at(project), duration: TRAVEL, click: true },
  { at: f(ev("project").t) + 10, ...at({ x: 330, y: 700 }), duration: 22 },
  { at: f(make.t + 450) - TRAVEL, ...at(make), duration: TRAVEL, click: true },
  { at: f(wa.t), ...at(wa), duration: 18 },
];

const captions: Caption[] = [
  { text: "What you really made this month", startMs: 0, endMs: ms(ev("scroll-money").t) },
  { text: "After shoot costs, software, gear wear and repairs", startMs: ms(ev("scroll-money").t), endMs: ms(project.t) },
  { text: "Open a shoot", startMs: ms(project.t), endMs: ms(ev("project").t) + 300 },
  { text: "See what this one earned", startMs: ms(ev("project").t) + 300, endMs: ms(make.t) },
  { text: "Make the invoice in one tap", startMs: ms(make.t), endMs: ms(wa.t) },
  { text: "Send it on WhatsApp", startMs: ms(wa.t), endMs: ms(END_MS) },
];

const STEPS = [
  { from: 0, label: "Your month" },
  { from: f(project.t), label: "One shoot" },
  { from: f(make.t), label: "The invoice" },
];

function Side() {
  const frame = useCurrentFrame();
  const step = [...STEPS].reverse().find((s) => frame >= s.from) ?? STEPS[0];
  const outro = interpolate(frame, [CLIP_FRAMES, CLIP_FRAMES + 12], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ position: "absolute", left: 700, top: 0, width: 520, height: H, opacity: outro }}>
      <div
        style={{
          position: "absolute",
          top: 236,
          left: 0,
          fontFamily,
          fontSize: 22,
          fontWeight: 500,
          color: INK3,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {STEPS.indexOf(step) + 1} of 3 · {step.label}
      </div>
      {captions.map((c) => {
        const a = f(c.startMs + TRIM_MS);
        const b = f(c.endMs + TRIM_MS);
        const o = interpolate(frame, [a, a + 8, b - 6, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const y = interpolate(frame, [a, a + 10], [10, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        if (o === 0) return null;
        return (
          <div
            key={c.text}
            style={{
              position: "absolute",
              top: 280,
              left: 0,
              width: 500,
              fontFamily,
              fontSize: 48,
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: "-0.01em",
              color: INK,
              opacity: o,
              translate: `0 ${y}px`,
              textWrap: "balance",
            }}
          >
            {c.text}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          bottom: 48,
          left: 0,
          fontFamily,
          fontSize: 18,
          color: INK3,
        }}
      >
        Sample data from Fairlance demo mode
      </div>
    </div>
  );
}

function Outro() {
  const frame = useCurrentFrame() - CLIP_FRAMES;
  const o = interpolate(frame, [6, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const y = interpolate(frame, [6, 22], [12, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  return (
    <div style={{ position: "absolute", left: 700, top: 0, width: 520, height: H, display: "flex", flexDirection: "column", justifyContent: "center", opacity: o, translate: `0 ${y}px`, fontFamily }}>
      <div style={{ fontSize: 52, fontWeight: 600, color: INK, lineHeight: 1.1, letterSpacing: "-0.01em" }}>
        True profit per shoot.
        <br />
        Invoice in one tap.
      </div>
      <div style={{ marginTop: 20, fontSize: 24, fontWeight: 500, color: NAVY }}>Fairlance, for photographers</div>
    </div>
  );
}

export function FairlanceDemo() {
  const frame = useCurrentFrame();
  const cursorFade = interpolate(frame, [CLIP_FRAMES - 10, CLIP_FRAMES], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <SnapCnUIProvider theme={theme}>
      <AbsoluteFill style={{ backgroundColor: CANVAS }}>
        <div style={{ position: "absolute", left: COL_X, top: 0, width: COL_W, height: H }}>
          <PhoneFrame
            entrance="rise"
            floatLoop={false}
            bezelColor={INK}
            screenColor="#ffffff"
            shadow={`0 24px 60px rgba(19, 21, 43, 0.16)`}
            theme={theme}
          >
            <OffthreadVideo
              src={staticFile("recording.webm")}
              trimBefore={Math.round((TRIM_MS / 1000) * FPS)}
              muted
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </PhoneFrame>
        </div>
        <AbsoluteFill style={{ opacity: cursorFade }}>
          <CursorTrack path={path} variant="dot" color={NAVY} ringColor={NAVY} theme={theme} />
        </AbsoluteFill>
        <Side />
        {frame >= CLIP_FRAMES && <Outro />}
      </AbsoluteFill>
    </SnapCnUIProvider>
  );
}
