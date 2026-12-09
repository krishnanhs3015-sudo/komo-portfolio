import { useRef } from 'react'
import { motion } from 'framer-motion'
import { asset } from '../asset'

const ui = (f) => asset('contact/ui/' + f)

// centre, size and tilt of each sticker inside the 589 x 650 panel (Figma "Contact 5 · form")
const STICKERS = [
  { id: 'open', cx: 363.31, cy: 256.7, w: 300, h: 190, r: 18 },
  { id: 'star', cx: 140.84, cy: 312.71, w: 190, h: 76, r: 16 },
  { id: 'made', cx: 280.21, cy: 520.83, w: 440, h: 96, r: -7 },
  { id: 'alert', cx: 482.92, cy: 92.87, w: 150, h: 140, r: -12 },
  { id: 'hi', cx: 118.67, cy: 139.51, w: 120, h: 120, r: 10 },
]

function Face({ id }) {
  switch (id) {
    case 'open':
      return (
        <>
          <img className="abs" src={ui('open-ellipse.svg')} width="300" height="190" alt="" draggable={false} />
          <img className="abs" src={ui('open-ring.png')} style={{ left: 14, top: 14 }} width="272" height="162" alt="" draggable={false} />
          <p className="st-text" style={{ left: 0, right: 0, top: 62, fontSize: 30, color: 'var(--navy)', textAlign: 'center' }}>OPEN FOR<br />PROJECT</p>
        </>
      )
    case 'star':
      return (
        <>
          <div className="abs" style={{ inset: 0, background: 'var(--orange)', border: '4px solid var(--cream)', borderRadius: 38 }} />
          <p className="st-text" style={{ left: 0, right: 0, top: 23, fontSize: 28, color: 'var(--cream)', textAlign: 'center' }}>THE STAR</p>
        </>
      )
    case 'made':
      return (
        <>
          <div className="abs" style={{ inset: 0, background: 'var(--orange)', border: '4px solid var(--navy)', borderRadius: 20 }} />
          <div className="abs" style={{ left: 12, top: 12, width: 416, height: 72, border: '2px dashed var(--cream)', borderRadius: 14 }} />
          <p className="st-text hand" style={{ inset: 0, display: 'grid', placeItems: 'center', fontSize: 40, color: 'var(--navy)' }}>MADE IN SINGAPORE</p>
        </>
      )
    case 'alert':
      return (
        <>
          <img className="abs" src={ui('alert.svg')} style={{ left: 16.98, top: 6.44 }} width="116.047" height="91.0704" alt="" draggable={false} />
          <p className="st-text" style={{ left: 60, top: 22, fontSize: 60, color: 'var(--cream)' }}>!</p>
          <p className="st-text mono" style={{ left: 35.5, top: 108, fontSize: 14, color: 'var(--navy)' }}>SINCE 2018</p>
        </>
      )
    default:
      return (
        <>
          <img className="abs" src={ui('sayhi.svg')} width="120" height="120" alt="" draggable={false} />
          <p className="st-text" style={{ left: 0, right: 0, top: 32, fontSize: 26, color: 'var(--blue)', textAlign: 'center' }}>SAY<br />HI!</p>
        </>
      )
  }
}

// The navy sticker panel. Stickers can be picked up and moved around;
// when `party` is on they hop and spin one after another.
export default function Stickers({ party }) {
  const panel = useRef(null)
  return (
    <div ref={panel} className="sticker-panel" aria-hidden="true">
      {STICKERS.map((s, i) => (
        <motion.div key={s.id} className="sticker"
          style={{ left: s.cx - s.w / 2, top: s.cy - s.h / 2, width: s.w, height: s.h, rotate: s.r }}
          drag dragConstraints={panel} dragElastic={0.15} dragMomentum={false}
          whileHover={{ scale: 1.04 }} whileDrag={{ scale: 1.08, zIndex: 5, cursor: 'grabbing' }}>
          <motion.div className="sticker-in"
            animate={party ? { y: [0, -46, 0, -14, 0], rotate: [0, i % 2 ? -14 : 14, 0, i % 2 ? 4 : -4, 0], scale: [1, 1.12, 1, 1.03, 1] } : { y: 0, rotate: 0, scale: 1 }}
            transition={party ? { duration: 0.9, delay: 0.15 + i * 0.09, ease: 'easeOut' } : { duration: 0.2 }}>
            <Face id={s.id} />
          </motion.div>
        </motion.div>
      ))}
    </div>
  )
}
