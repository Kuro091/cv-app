import {
  type MotionStyle,
  type MotionValue,
  type TargetAndTransition,
  type Transition,
  motion,
  useTransform,
} from "motion/react";

export type CorgiPose =
  | "stand"
  | "alert"
  | "petted"
  | "sit"
  | "spin"
  | "bark"
  | "nap"
  | "trot"
  | "carried"
  | "fetch"
  | "wave";

const allPoses: CorgiPose[] = [
  "stand",
  "alert",
  "petted",
  "sit",
  "spin",
  "bark",
  "nap",
  "trot",
  "carried",
  "fetch",
  "wave",
];

const settle: Transition = { type: "spring", stiffness: 260, damping: 18 };

function loop(seconds: number, repeatDelay = 0): Transition {
  return { duration: seconds, repeat: Infinity, repeatDelay, ease: "easeInOut" };
}

// Every loop starts and ends at rest, so reduced motion (which jumps to the last frame) holds the pose still.
function variants(
  rest: TargetAndTransition,
  poses: Partial<Record<CorgiPose, TargetAndTransition>>,
) {
  return Object.fromEntries(
    allPoses.map((pose) => [pose, poses[pose] ?? { ...rest, transition: settle }]),
  );
}

// The viewBox starts at 0 0, so these origins read as drawing coordinates in every browser.
function pivot(x: number, y: number): MotionStyle {
  return { transformBox: "view-box", originX: `${x}px`, originY: `${y}px` };
}

const happy = new Set<CorgiPose>(["petted", "sit", "spin", "bark", "carried", "fetch", "wave"]);
const mouthOpen = new Set<CorgiPose>(["petted", "sit", "spin", "bark", "carried", "wave"]);

const wag = { rotate: [0, -20, 16, -20, 0], transition: { rotate: loop(0.45) } };

const dogMotion = variants(
  { scaleX: 1, y: 0, rotate: 0 },
  {
    spin: { scaleX: [1, -1, 1], y: [0, -10, 0, -8, 0], rotate: 0, transition: { duration: 0.9 } },
    bark: { scaleX: 1, y: [0, -4, 0, -3, 0], rotate: 0, transition: { duration: 0.6 } },
    trot: { scaleX: 1, y: [0, -3, 0], rotate: 0, transition: { y: loop(0.32) } },
    carried: { scaleX: 1, y: -4, rotate: [0, 3, -2, 0], transition: { rotate: loop(1.1) } },
  },
);

const torsoMotion = variants(
  { rotate: 0, y: 0 },
  { sit: { rotate: 8, y: -1, transition: settle }, nap: { rotate: 0, y: 8, transition: settle } },
);

const breathMotion = variants(
  { y: 0 },
  {
    stand: { y: [0, -1.2, 0], transition: { y: loop(3.2) } },
    alert: { y: [0, -1.2, 0], transition: { y: loop(2.6) } },
    nap: { y: [0, -2, 0], transition: { y: loop(4.4) } },
  },
);

const headMotion = variants(
  { rotate: 0, y: 0 },
  {
    alert: { rotate: 0, y: -2, transition: settle },
    petted: { rotate: 9, y: 0, transition: settle },
    sit: { rotate: -12, y: 0, transition: settle },
    bark: { rotate: -10, y: -2, transition: settle },
    nap: { rotate: -12, y: 8, transition: settle },
    carried: { rotate: 6, y: 2, transition: settle },
    fetch: { rotate: -6, y: -1, transition: settle },
  },
);

function earPoseMotion(side: 1 | -1) {
  return variants(
    { rotate: 0 },
    {
      alert: { rotate: 6 * side, transition: settle },
      petted: { rotate: -24 * side, transition: settle },
      nap: { rotate: -16 * side, transition: settle },
      carried: { rotate: -38 * side, transition: settle },
    },
  );
}

function earTwitchMotion(side: 1 | -1, repeatDelay: number) {
  return variants(
    { rotate: 0 },
    {
      stand: {
        rotate: [0, -12 * side, 4 * side, 0],
        transition: { rotate: { ...loop(0.5, repeatDelay), ease: "easeOut" } },
      },
      carried: { rotate: [0, -10 * side, 0], transition: { rotate: loop(0.5) } },
    },
  );
}

const tailPoseMotion = variants(
  { rotate: 0 },
  {
    alert: { rotate: -10, transition: settle },
    carried: { rotate: 26, transition: settle },
  },
);

const tailWagMotion = variants(
  { rotate: 0 },
  {
    stand: { rotate: [0, 7, 0], transition: { rotate: loop(2.8) } },
    petted: wag,
    sit: wag,
    spin: wag,
    bark: wag,
    carried: wag,
    fetch: wag,
    wave: wag,
    trot: { rotate: [0, -10, 0], transition: { rotate: loop(0.32) } },
  },
);

function strideMotion(lead: 1 | -1) {
  return variants(
    { rotate: 0 },
    {
      trot: { rotate: [0, 22 * lead, 0, -22 * lead, 0], transition: { rotate: loop(0.32) } },
      carried: { rotate: [0, 9 * lead, 0, -9 * lead, 0], transition: { rotate: loop(0.9) } },
    },
  );
}

const frontLegMotion = variants({ rotate: 0 }, { nap: { rotate: 72, transition: settle } });

// The near front paw lifts forward and waves; it ends raised, so reduced motion still shows a wave.
const waveMotion = variants(
  { rotate: 0 },
  {
    wave: { rotate: [0, 118, 92, 118, 92, 110], transition: { duration: 1.4, ease: "easeInOut" } },
  },
);

const hindLegMotion = variants(
  { rotate: 0, scaleY: 1, y: 0 },
  {
    sit: { rotate: 0, scaleY: 0.5, y: 11, transition: settle },
    nap: { rotate: -72, scaleY: 1, y: 8, transition: settle },
    carried: { rotate: 0, scaleY: 1.1, y: 1, transition: settle },
  },
);

const blinkMotion = variants(
  { scaleY: 1 },
  {
    stand: { scaleY: [1, 1, 0.1, 1], transition: { scaleY: loop(4, 0.2) } },
    alert: { scaleY: [1, 1, 0.1, 1], transition: { scaleY: loop(5, 0.4) } },
  },
);

const snoreMotion = variants({ y: 0 }, { nap: { y: [0, -6, 0], transition: { y: loop(3) } } });

function Leg({ x, top, shade }: { x: number; top: number; shade: boolean }) {
  return (
    <>
      <path
        className={shade ? "fill-corgi-cream-shade" : "fill-corgi-cream"}
        d={`M${x} ${top} L${x} 151 C${x - 5} 152 ${x - 7} 158 ${x - 1} 158 L${x + 12} 158 C${x + 16} 158 ${x + 16} 154 ${x + 14} 152 L${x + 14} ${top} Z`}
      />
      {shade ? null : (
        <path
          fill="none"
          strokeWidth={2.2}
          d={`M${x + 3} 154 L${x + 3} 157 M${x + 7} 154 L${x + 7} 157`}
        />
      )}
    </>
  );
}

function Eyes({ pose, look }: { pose: CorgiPose; look: Look }) {
  const x = useTransform(look.x, [-1, 1], [-3.2, 3.2]);
  const y = useTransform(look.y, [-1, 1], [-2.6, 2.6]);

  if (pose === "nap") {
    return <path fill="none" d="M16 61 Q21 66 26 61 M43 60 Q48 65 53 60" />;
  }
  if (happy.has(pose)) {
    return <path fill="none" d="M16 63 Q21 56 26 63 M43 62 Q48 55 53 62" />;
  }
  return (
    <motion.g style={{ x, y }}>
      <motion.g variants={blinkMotion} style={pivot(35, 60.5)} stroke="none">
        <ellipse cx={21} cy={61} rx={4.2} ry={5.2} className="fill-corgi-ink" />
        <ellipse cx={48} cy={60} rx={4.2} ry={5.2} className="fill-corgi-ink" />
        <circle cx={22.6} cy={58.8} r={1.5} className="fill-corgi-cream" />
        <circle cx={49.6} cy={57.8} r={1.5} className="fill-corgi-cream" />
      </motion.g>
    </motion.g>
  );
}

function Mouth({ open }: { open: boolean }) {
  if (!open) {
    return (
      <path fill="none" strokeWidth={2.2} d="M28 82 L28 86 M20 86 Q24 90 28 86 Q32 90 37 86" />
    );
  }
  return (
    <>
      <path strokeWidth={2.2} className="fill-corgi-ink" d="M19 86 Q28 101 38 86 Q28 90 19 86 Z" />
      <path stroke="none" className="fill-corgi-tongue" d="M23 91 Q28 99 34 91 Q28 89 23 91 Z" />
      <path fill="none" strokeWidth={2.2} d="M28 82 L28 86" />
    </>
  );
}

// A folded sheet held crosswise in the mouth.
function Paper() {
  return (
    <g transform="rotate(-10 28 92)" strokeWidth={2}>
      <path className="fill-corgi-cream" d="M4 84 L52 84 L52 102 L4 102 Z" />
      <path fill="none" d="M11 90 L36 90 M11 96 L30 96" />
    </g>
  );
}

export type Look = { x: MotionValue<number>; y: MotionValue<number> };

type Props = {
  pose: CorgiPose;
  look: Look;
};

export function CorgiDrawing({ pose, look }: Props) {
  const headX = useTransform(look.x, [-1, 1], [-3.5, 3.5]);
  const headY = useTransform(look.y, [-1, 1], [-3, 3]);
  const headTurn = useTransform(look.x, [-1, 1], [-7, 7]);

  return (
    <motion.svg
      viewBox="0 0 214 162"
      className="block w-full overflow-visible stroke-corgi-ink"
      aria-hidden="true"
      data-pose={pose}
      initial={false}
      animate={pose}
      strokeWidth={3}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <motion.g variants={dogMotion} style={pivot(106, 158)}>
        <motion.g variants={hindLegMotion} style={pivot(172, 136)}>
          <motion.g variants={strideMotion(1)} style={pivot(172, 136)}>
            <Leg x={166} top={134} shade />
          </motion.g>
        </motion.g>

        <motion.g variants={torsoMotion} style={pivot(78, 148)}>
          <motion.g variants={breathMotion}>
            <motion.g variants={frontLegMotion} style={pivot(92, 136)}>
              <motion.g variants={strideMotion(-1)} style={pivot(92, 136)}>
                <Leg x={86} top={134} shade />
              </motion.g>
            </motion.g>

            <motion.g variants={tailPoseMotion} style={pivot(184, 106)}>
              <motion.g variants={tailWagMotion} style={pivot(184, 106)}>
                <path
                  className="fill-corgi-coat"
                  d="M182 104 C184 92 189 82 198 74 C203 70 208 69 211 70 C210 86 202 100 192 108 Z"
                />
                <path
                  stroke="none"
                  className="fill-corgi-cream"
                  d="M199 73 C203 70 208 69 211 70 C210 78 208 84 205 89 C203 83 201 78 199 73 Z"
                />
              </motion.g>
            </motion.g>

            <path
              className="fill-corgi-coat"
              d="M66 96 C90 86 130 88 156 88 C180 88 192 102 190 120 C188 138 174 148 156 148 L90 148 C70 148 56 138 56 122 C56 110 58 102 66 96 Z"
            />
            <path fill="none" strokeWidth={2.2} d="M168 104 C154 110 148 128 156 146" />
            <path
              className="fill-corgi-cream"
              d="M174 135 C182 131 188 125 190 117 C190 135 178 148 160 148 C163 142 168 137 174 135 Z"
            />
            <path
              className="fill-corgi-cream"
              d="M64 92 C55 102 52 120 58 134 C62 142 70 148 82 148 L94 148 C89 144 91 139 87 136 C92 132 90 125 86 123 C91 118 88 111 82 110 C84 103 80 97 74 95 Z"
            />

            <motion.g variants={frontLegMotion} style={pivot(79, 136)}>
              <motion.g variants={strideMotion(1)} style={pivot(79, 136)}>
                <motion.g variants={waveMotion} style={pivot(79, 136)}>
                  <Leg x={72} top={134} shade={false} />
                </motion.g>
              </motion.g>
            </motion.g>

            <motion.g style={{ x: headX, y: headY, rotate: headTurn, ...pivot(54, 94) }}>
              <motion.g variants={headMotion} style={pivot(54, 94)}>
                <motion.g variants={earPoseMotion(1)} style={pivot(22, 46)}>
                  <motion.g variants={earTwitchMotion(1, 5.5)} style={pivot(22, 46)}>
                    <path
                      className="fill-corgi-coat"
                      d="M14 52 C8 36 6 20 8 8 C20 14 30 26 32 40 Z"
                    />
                    <path
                      stroke="none"
                      className="fill-corgi-inner-ear"
                      d="M16 44 C13 34 12 24 13 16 C20 21 25 28 27 36 Z"
                    />
                  </motion.g>
                </motion.g>
                <motion.g variants={earPoseMotion(-1)} style={pivot(62, 46)}>
                  <motion.g variants={earTwitchMotion(-1, 3.5)} style={pivot(62, 46)}>
                    <path
                      className="fill-corgi-coat"
                      d="M50 38 C56 24 66 12 78 6 C80 20 78 36 72 52 Z"
                    />
                    <path
                      stroke="none"
                      className="fill-corgi-inner-ear"
                      d="M56 38 C60 28 67 20 74 16 C75 26 73 36 70 44 Z"
                    />
                  </motion.g>
                </motion.g>

                <path
                  className="fill-corgi-coat"
                  d="M10 70 C6 52 18 36 40 34 C62 32 78 46 78 66 C78 77 75 84 70 89 L75 92 L66 94 C60 98 52 99 44 99 C34 100 25 98 19 93 L12 94 L14 88 C11 82 10 76 10 70 Z"
                />
                <path
                  className="fill-corgi-cream"
                  d="M34 44 C30 54 28 62 26 68 C16 70 10 76 12 84 C14 94 24 99 35 99 C48 99 58 92 58 83 C58 75 52 69 42 68 C40 60 38 52 34 44 Z"
                />
                <Mouth open={mouthOpen.has(pose)} />
                <path
                  className="fill-corgi-ink"
                  d="M22 76 C22 73 34 73 34 76 C34 80 30 82 28 82 C26 82 22 80 22 76 Z"
                />
                <Eyes pose={pose} look={look} />
                {pose === "fetch" ? <Paper /> : null}

                <g transform="rotate(-6 42 34)">
                  <path className="fill-corgi-cap" d="M23 38 L20 22 C28 15 56 15 64 22 L61 38 Z" />
                  <path className="fill-corgi-ink" d="M23 33 L61 33 L61 39 L23 39 Z" />
                  <path
                    className="fill-corgi-ink"
                    d="M19 38 C30 47 54 47 65 38 C54 42 30 42 19 38 Z"
                  />
                  <circle cx={42} cy={25} r={3.6} className="fill-corgi-cream" />
                </g>
              </motion.g>
            </motion.g>
          </motion.g>
        </motion.g>

        <motion.g variants={hindLegMotion} style={pivot(159, 138)}>
          <motion.g variants={strideMotion(-1)} style={pivot(159, 138)}>
            <Leg x={152} top={136} shade={false} />
          </motion.g>
        </motion.g>
      </motion.g>

      {pose === "nap" ? (
        <motion.g
          variants={snoreMotion}
          fill="none"
          className="stroke-corgi-cream"
          strokeWidth={2.4}
        >
          <path d="M84 38 L91 38 L84 45 L91 45" />
          <path d="M96 24 L105 24 L96 33 L105 33" />
        </motion.g>
      ) : null}
    </motion.svg>
  );
}
