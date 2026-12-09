import { motion } from 'framer-motion'
import { asset } from '../asset'

// Komo's "we have much to discuss" reaction for the pop-out:
// a burst spins behind, Komo pops in wide-eyed, does a slow dramatic push-in with a nervous shake,
// and exclamation marks pop around him. It replays every time all three boxes get ticked.
const RAYS = Array.from({ length: 18 }, (_, i) => {
  const a0 = (i / 18) * Math.PI * 2
  const a1 = ((i + 0.5) / 18) * Math.PI * 2
  const R = 420
  return `M0 0 L${(Math.cos(a0) * R).toFixed(1)} ${(Math.sin(a0) * R).toFixed(1)} L${(Math.cos(a1) * R).toFixed(1)} ${(Math.sin(a1) * R).toFixed(1)}Z`
})

const BANGS = [
  { x: 92, y: 40, r: -18, d: 0.55 },
  { x: 268, y: 28, r: 14, d: 0.75 },
  { x: 290, y: 118, r: 24, d: 0.95 },
]

export default function Discuss({ on }) {
  return (
    <div className="discuss" aria-hidden="true">
      <motion.svg className="burst" viewBox="-420 -420 840 840"
        animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}>
        {RAYS.map((d, i) => <path key={i} d={d} fill="#bfe063" />)}
      </motion.svg>
      <div key={on ? 'on' : 'off'} className="discuss-act">
        <motion.div className="discuss-face"
          initial={{ scale: 0.4, y: 60 }}
          animate={on ? { scale: [0.4, 1.08, 1, 1.32], y: [60, -6, 0, 12] } : { scale: 0.4, y: 60 }}
          transition={{ duration: 4, times: [0, 0.12, 0.2, 1], ease: 'easeOut' }}>
          <motion.img src={asset('contact/face-2-wide-eyes.png')} alt="" draggable={false}
            animate={on ? { x: [0, -1.5, 1.5, -1, 1, 0] } : { x: 0 }}
            transition={{ duration: 0.35, repeat: Infinity, repeatDelay: 0.6, delay: 0.8 }} />
        </motion.div>
        {BANGS.map((b, i) => (
          <motion.span key={i} className="bang" style={{ left: b.x, top: b.y, rotate: b.r }}
            initial={{ scale: 0, opacity: 0 }}
            animate={on ? { scale: [0, 1.4, 1], opacity: 1 } : { scale: 0, opacity: 0 }}
            transition={{ duration: 0.4, delay: b.d, ease: 'backOut' }}>!</motion.span>
        ))}
      </div>
    </div>
  )
}
