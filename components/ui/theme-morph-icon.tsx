'use client'

import { useEffect, useId, type ComponentProps, type ReactNode } from 'react'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
  type Transition,
} from 'motion/react'

import { cn } from '@/lib/utils'

const MORPH: Transition = { type: 'spring', duration: 0.5, bounce: 0 }
const DUSK: Transition = { type: 'spring', duration: 0.6, bounce: 0 }

function useMorph(target: number, transition: Transition = MORPH, delay = 0) {
  const value = useMotionValue(target)
  const still = useReducedMotion()
  useEffect(() => {
    if (value.get() === target && !value.isAnimating()) return
    const controls = animate(value, target, still ? { duration: 0 } : { ...transition, delay })
    return () => controls.stop()
  }, [value, target, still, transition, delay])
  return value
}

type Pt = readonly [number, number]

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (x: number) => x * x * (3 - 2 * x)
const stage = (t: number, from: number, to: number) => smooth(clamp01((t - from) / (to - from)))

const n = (v: number) => Math.round(v * 1000) / 1000
const pt = (p: Pt) => `${n(p[0])} ${n(p[1])}`
const line = (a: Pt, b: Pt) => `M${pt(a)}L${pt(b)}`

type MorphingIconProps = Omit<ComponentProps<'svg'>, 'children'> & {
  size?: number
  strokeWidth?: number
}

function Glyph({
  size = 24,
  strokeWidth = 1.5,
  className,
  children,
  ...props
}: MorphingIconProps & { children: ReactNode }) {
  return (
    <svg
      data-slot="morphing-icon"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={cn('shrink-0', className)}
      {...props}
    >
      {children}
    </svg>
  )
}

function Ray({ t, k }: { t: MotionValue<number>; k: number }) {
  const from = k * 0.05
  const d = useTransform(t, (v) => {
    const a = ((-90 + k * 45 + v * 30) * Math.PI) / 180
    const reach = lerp(10, 8.5, stage(v, from, from + 0.4))
    return line(
      [12 + 8.5 * Math.cos(a), 12 + 8.5 * Math.sin(a)],
      [12 + reach * Math.cos(a), 12 + reach * Math.sin(a)],
    )
  })
  const opacity = useTransform(t, (v) => 1 - stage(v, from, from + 0.25))
  return <motion.path d={d} opacity={opacity} />
}

const CUTTER = 8.2

export function ThemeMorphIcon({
  dark = false,
  size = 24,
  strokeWidth = 1.5,
  className,
}: {
  dark?: boolean
  size?: number
  strokeWidth?: number
  className?: string
}) {
  const t = useMorph(dark ? 1 : 0, DUSK)
  const id = useId()
  const body = useTransform(t, (v) => lerp(4.5, 9, v))
  const bodyClip = useTransform(body, (r) => r + strokeWidth / 2)
  const cutX = useTransform(t, (v) => lerp(26, 17.5, v))
  const cutY = useTransform(t, (v) => lerp(-2, 6.5, v))
  return (
    <Glyph size={size} strokeWidth={strokeWidth} className={className}>
      <defs>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          <motion.circle
            cx={cutX}
            cy={cutY}
            r={CUTTER - strokeWidth / 2}
            fill="#000"
            stroke="none"
          />
        </mask>
        <clipPath id={`${id}-body`}>
          <motion.circle cx={12} cy={12} r={bodyClip} />
        </clipPath>
      </defs>
      <motion.circle
        cx={12}
        cy={12}
        r={body}
        mask={`url(#${id}-cut)`}
        fill="currentColor"
        opacity={0.35}
      />
      <motion.circle cx={12} cy={12} r={body} mask={`url(#${id}-cut)`} stroke="currentColor" opacity={1} />
      <motion.circle cx={cutX} cy={cutY} r={CUTTER} clipPath={`url(#${id}-body)`} />
      {Array.from({ length: 8 }, (_, k) => (
        <Ray key={k} t={t} k={k} />
      ))}
    </Glyph>
  )
}
