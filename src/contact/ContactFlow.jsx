import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValue, useSpring } from 'framer-motion'
import { asset } from '../asset'
import useIsMobile from '../useIsMobile'
import Stickers from './Stickers'
import './contact.css'

// The whole contact experience from the Figma file ("Finalised one liao"):
//   checklist (Contact 1-4)  ->  form (Contact 5)  ->  message sent
// Desktop coordinates are the Figma frame's, shifted left by 88 and up by 32,
// so on a 1440 x 1024 window everything lands exactly where Figma has it.
const STAGE_W = 1264
const STAGE_H = 960
const NARROW_W = 420 // phones: a single column, so the text stays big enough to read
const EMAIL = 'kmorebiisavere@gmail.com'

const OPTIONS = ['Collaboration', 'project enquire', 'opportunity']
const FACES = [
  asset('contact/face-0-empty.png'),
  asset('contact/face-1-worried.png'),
  asset('contact/face-2-wide-eyes.png'),
  asset('contact/face-3-hands-over-eyes.png'),
]
// where each face sits inside the 405 x 405 face box, by how many boxes are ticked (Figma states 000 to 111)
const FACE_BOX = [
  { left: 19, top: 33.5, width: 372, height: 350 },
  { left: 18.5, top: 24.5, width: 368, height: 368 },
  { left: 0, top: 0, width: 405, height: 405 },
  { left: 23, top: 35.5, width: 366, height: 366 },
]
const ROW_TOP = { wide: [208, 283, 349], narrow: [100, 172, 244] }

// wording for the pill and its hover tag, by what was ticked
function copyFor(sel) {
  const n = sel.filter(Boolean).length
  if (n === 3) return { label: 'LET’S CONNECT', tag: 'We have much to discuss about all of it' }
  if (n === 1) {
    if (sel[0]) return { label: 'LET’S COLLABORATE', tag: 'We have much to discuss about collaboration' }
    if (sel[1]) return { label: 'LET’S TALK PROJECT', tag: 'We have much to discuss about your project' }
    return { label: 'LET’S TALK OPPORTUNITY', tag: 'We have much to discuss about the opportunity' }
  }
  const names = ['collaboration', 'your project', 'the opportunity'].filter((_, i) => sel[i])
  return { label: 'LET’S CONNECT', tag: `We have much to discuss: ${names.join(' + ')}` }
}

// scale the fixed stage to fit the window; on desktop it also fits the height so nothing needs scrolling
function useFit(ref, stageW, stageH, fitHeight) {
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const cs = getComputedStyle(el)
      const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      let s = Math.min(1, w / stageW)
      if (fitHeight) s = Math.min(s, Math.max(0.55, (window.innerHeight - 24) / stageH))
      setScale(s)
    }
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update)
    return () => { ro.disconnect(); window.removeEventListener('resize', update) }
  }, [ref, stageW, stageH, fitHeight])
  return scale
}

const Tick = () => (
  <svg viewBox="0 0 26 26" className="tick" aria-hidden="true">
    <motion.path d="M6.5 13.5 L11.5 18.5 L20.5 7.5" pathLength={1} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.25, ease: 'easeOut' }} />
  </svg>
)

const Chip = ({ text }) => (
  <span className="chip">
    <img src={asset('contact/ui/chip-tick.svg')} width="14.5" height="12.5" alt="" />
    {text}
  </span>
)

const ARROW = <img className="arrow" src={asset('contact/ui/arrow.svg')} width="22.5" height="16.5" alt="" />

function shake(el) {
  if (!el) return
  el.classList.remove('shake')
  void el.offsetWidth // restart the animation
  el.classList.add('shake')
}

export default function ContactFlow() {
  const page = useRef(null)
  const narrow = useIsMobile()
  const [step, setStep] = useState('checklist') // checklist | form | sent
  const stageW = narrow ? NARROW_W : STAGE_W
  const stageH = narrow ? (step === 'checklist' ? 760 : 920) : STAGE_H
  const scale = useFit(page, stageW, stageH, !narrow)

  const [sel, setSel] = useState([false, false, false])
  const [hover, setHover] = useState(false)
  // the hover tag sticks to the mouse (viewport coordinates, smoothed with a spring)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 420, damping: 32, mass: 0.4 })
  const sy = useSpring(my, { stiffness: 420, damping: 32, mass: 0.4 })
  const follow = (e) => { mx.set(e.clientX + 20); my.set(e.clientY + 24) }
  const enter = (e) => { follow(e); sx.jump(e.clientX + 20); sy.jump(e.clientY + 24); setHover(true) }

  const [form, setForm] = useState({ name: '', need: '', email: '' })
  const [bad, setBad] = useState({}) // field -> message
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [via, setVia] = useState('form') // how the last message went out: form | mail
  const [copied, setCopied] = useState(false)
  const fields = { name: useRef(null), need: useRef(null), email: useRef(null) }

  const count = sel.filter(Boolean).length
  const all = count === 3
  const [showN, setShowN] = useState(0)
  // the sound plays once each time the pop-out appears, at half volume; it starts from a tick (a click),
  // so browsers allow it. If public/contact/discuss.mp3 is missing it simply stays silent.
  const sound = useRef(null)
  useEffect(() => {
    if (!all) { sound.current?.pause(); return }
    setShowN((n) => n + 1)
    if (!sound.current) { sound.current = new Audio(asset('contact/discuss.mp3')); sound.current.volume = 0.5 }
    sound.current.currentTime = 0
    sound.current.play().catch(() => {})
  }, [all])
  const { label, tag } = copyFor(sel)
  const chosen = OPTIONS.filter((_, i) => sel[i])
  const toggle = (i) => setSel((s) => s.map((v, j) => (j === i ? !v : v)))
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (bad[k]) setBad((b) => ({ ...b, [k]: undefined }))
  }
  const emailOk = (v) => /^\S+@\S+\.\S+$/.test(v.trim())

  // Enter jumps to the next blank, and sends from the last one
  const next = (k) => (e) => {
    if (e.key !== 'Enter') return
    const order = ['name', 'need', 'email']
    const i = order.indexOf(k)
    if (i < order.length - 1) { e.preventDefault(); fields[order[i + 1]].current?.focus() }
  }

  function check() {
    const b = {}
    if (!form.name.trim()) b.name = 'NEEDS A NAME'
    if (!form.email.trim()) b.email = 'NEEDS AN EMAIL'
    else if (!emailOk(form.email)) b.email = 'THAT EMAIL LOOKS OFF'
    setBad(b)
    const first = ['name', 'email'].find((k) => b[k])
    if (first) {
      Object.keys(b).forEach((k) => shake(fields[k].current?.parentElement))
      fields[first].current?.focus()
      return false
    }
    return true
  }

  function mailtoLink() {
    const subject = `Hello from ${form.name.trim()}`
    const body = [
      `Hi, I'm ${form.name.trim()}.`,
      form.need.trim() && `I have a ${form.need.trim()} that needs help.`,
      chosen.length && `I'm after: ${chosen.join(', ')}.`,
      `You can reach me at ${form.email.trim()}.`,
    ].filter(Boolean).join('\n\n')
    return `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  }

  async function send(e) {
    e.preventDefault()
    setError('')
    if (!check()) return
    const endpoint = import.meta.env.VITE_FORM_ENDPOINT
    // no form service set up yet: hand the message to the visitor's mail app, already written
    if (!endpoint) {
      window.location.href = mailtoLink()
      setVia('mail')
      setStep('sent')
      return
    }
    setSending(true)
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ name: form.name.trim(), need: form.need.trim(), email: form.email.trim(), interests: chosen.join(', ') || 'anything', _replyto: form.email.trim() }),
      })
      if (!res.ok) throw new Error('Request failed')
      setVia('form')
      setStep('sent')
    } catch {
      setError('COULD NOT SEND. TRY AGAIN, OR EMAIL ME BELOW.')
    } finally {
      setSending(false)
    }
  }

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked: the mail link still opens */ }
  }

  const restart = () => { setSel([false, false, false]); setForm({ name: '', need: '', email: '' }); setBad({}); setStep('checklist') }
  const another = () => { setForm({ name: '', need: '', email: '' }); setBad({}); setError(''); setStep('form') }

  const face = FACE_BOX[count]
  const checklist = (
    <motion.div key="checklist" className="stage-step" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {/* the pop-out sits behind the card and slides out once all three are ticked */}
      <motion.div className="popout" initial={false} animate={{ y: all ? 0 : -200, opacity: all ? 1 : 0 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}>
        {/* keyed so the clip restarts from the top every time it slides out */}
        {all && <img key={showN} className="popout-gif" src={asset('contact/discuss.gif')} alt="We have much to discuss." draggable={false} />}
        <div className="popout-caption">WE HAVE MUCH TO DISCUSS.</div>
      </motion.div>

      <motion.div className="card" initial={false} animate={{ rotate: all ? 3 : 0, y: all ? -24 : 0 }} transition={{ type: 'spring', stiffness: 140, damping: 14 }}>
        <h2 className="hand title">What I’m looking for</h2>
        {OPTIONS.map((o, i) => (
          <button key={o} role="checkbox" aria-checked={sel[i]} className={'row' + (sel[i] ? ' on' : '')} style={{ top: ROW_TOP[narrow ? 'narrow' : 'wide'][i] }} onClick={() => toggle(i)}>
            <span className="box">{sel[i] && <Tick />}</span>
            <span className="hand label strike">{o}</span>
          </button>
        ))}

        <div className="face">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.img key={count} src={FACES[count]} alt="" draggable={false} style={face}
              initial={{ opacity: 0, scale: 0.9, rotate: -4 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }} />
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {count > 0 && (
            <motion.div key="pill" className="pill-wrap" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
              <button className={'pill hand' + (hover ? ' hover' : '')} onClick={() => { setHover(false); setStep('form') }}
                onMouseEnter={enter} onMouseMove={follow} onMouseLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>{label}</button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )

  const input = (k, width, placeholder, aria, type = 'text') => (
    <span className={'field' + (bad[k] ? ' bad' : '')} style={{ width }}>
      <input ref={fields[k]} className="mono" type={type} value={form[k]} onChange={set(k)} onKeyDown={next(k)}
        onBlur={k === 'email' ? () => form.email.trim() && !emailOk(form.email) && setBad((b) => ({ ...b, email: 'THAT EMAIL LOOKS OFF' })) : undefined}
        placeholder={placeholder} aria-label={aria} aria-invalid={!!bad[k]} aria-describedby={bad[k] ? `err-${k}` : undefined}
        autoComplete={k === 'name' ? 'name' : k === 'email' ? 'email' : 'off'} />
      <AnimatePresence>
        {bad[k] && (
          <motion.span id={`err-${k}`} role="alert" className="field-msg mono" initial={{ opacity: 0, y: 6, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>{bad[k]}</motion.span>
        )}
      </AnimatePresence>
    </span>
  )

  const sent = step === 'sent'
  const shell = (
    <motion.div key="shell" className="stage-step shell"initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <Stickers party={sent} />
      <AnimatePresence mode="wait" initial={false}>
        {!sent ? (
          <motion.form key="form" className="form-card" onSubmit={send} noValidate initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, rotate: -2, y: -10 }} transition={{ duration: 0.25 }}>
            <h2 className="hand">Let’s get started</h2>
            <div className="chips"><span className="mono small">I’M AFTER</span>{chosen.length ? chosen.map((c) => <Chip key={c} text={c} />) : <Chip text="anything" />}</div>
            <div className="line"><span className="mono word">MY NAME IS</span>{input('name', 250, 'YOUR FULL NAME', 'Your full name')}<span className="mono word">AND I</span></div>
            <div className="line"><span className="mono word">HAVE A</span>{input('need', 230, 'PROJECT, JOB, IDEA…', 'What you need help with (optional)')}<span className="mono word">THAT NEEDS HELP.</span></div>
            <div className="line"><span className="mono word">YOU CAN REACH ME AT</span>{input('email', 276, 'YOUR EMAIL ADDRESS', 'Your email address', 'email')}</div>
            <span className="mono word">TO GET THINGS STARTED.</span>
            <div className="line">
              <button className="send hand" type="submit" disabled={sending}>{sending ? 'SENDING…' : 'SEND INFO'}{ARROW}</button>
              {error && <span role="alert" className="mono error">{error}</span>}
            </div>
            <img className="mini" src={FACES[3]} alt="" draggable={false} style={{ width: 100 }} />
          </motion.form>
        ) : (
          <motion.div key="sent" className="form-card sent" initial={{ opacity: 0, rotate: 2, y: 14 }} animate={{ opacity: 1, rotate: 0, y: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 18 }}>
            <h2 className="hand">{via === 'mail' ? 'Almost there!' : 'Message sent!'}</h2>
            <span className="mono word">THANKS, {form.name.trim().split(' ')[0].toUpperCase()}.</span>
            {via === 'mail' ? (
              <span className="mono word wrap">YOUR MAIL APP OPENED WITH THE MESSAGE WRITTEN. HIT SEND THERE AND IT REACHES ME.</span>
            ) : (
              <span className="mono word wrap">I’LL REPLY TO {form.email.trim().toUpperCase()} WITHIN A COUPLE OF DAYS.</span>
            )}
            <div className="chips"><span className="mono small">YOU CHOSE</span>{chosen.length ? chosen.map((c) => <Chip key={c} text={c} />) : <Chip text="anything" />}</div>
            <div className="line">
              <button type="button" className="send hand" onClick={restart}>BACK TO START</button>
              <button type="button" className="ghost hand" onClick={another}>SEND ANOTHER</button>
            </div>
            <motion.div className="wave" initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.25 }}>
              <motion.img src={FACES[2]} alt="" draggable={false}
                animate={{ rotate: [0, -10, 8, -6, 4, 0], y: [0, -8, 0, -4, 0] }} transition={{ duration: 1.2, delay: 0.6, repeat: Infinity, repeatDelay: 1.6 }} />
              <motion.span className="wave-bubble hand" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.7 }}>hi!</motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="info">
        <span className="mono info-top">PREFER TO WRITE DIRECTLY?</span>
        <span className="email-row">
          <a className="hand email" href={`mailto:${EMAIL}`} onClick={copyEmail} title="Click to copy and open your mail app">{EMAIL}</a>
          <AnimatePresence>
            {copied && <motion.span className="copied mono" role="status" initial={{ opacity: 0, y: 6, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>COPIED!</motion.span>}
          </AnimatePresence>
        </span>
        <span className="mono hint">BASED IN SINGAPORE · OPEN FOR PROJECTS</span>
      </div>
    </motion.div>
  )

  return (
    <div ref={page} className={'contact-page' + (narrow ? ' narrow' : '')}>
      <a className="home-link hand" href="#/">← Home</a>
      <AnimatePresence>
        {hover && step === 'checklist' && count > 0 && (
          <motion.div key="cursor-tag" className="cursor-tag mono" style={{ x: sx, y: sy }}
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.18 }}>
            {tag}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="contact-wrap" style={{ width: stageW * scale, height: stageH * scale }}>
        <div className="stage" style={{ width: stageW, height: stageH, transform: `scale(${scale})` }}>
          <AnimatePresence mode="wait" initial={false}>{step === 'checklist' ? checklist : shell}</AnimatePresence>
        </div>
      </div>
    </div>
  )
}
