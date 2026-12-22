import { useLayoutEffect, useRef } from 'react'
import { ChevronsRight } from 'lucide-react'
import { Brand } from './ui'
import './launch.css'

// These are drawing coordinates for the enlarged type study, in the same
// coordinate system as its Bézier handles, pointer and registration marks.
const outlines = [
  'M5 16H40C67 16 84 33 84 61S67 106 40 106H5ZM26 35V87H39C54 87 62 78 62 61S54 35 39 35Z',
  'M93 106V38H113V47C118 40 126 36 136 36C152 36 161 47 161 65V106H140V68C140 58 136 54 128 54C119 54 114 60 114 70V106Z',
  'M239 78H189C190 87 197 92 206 92Q217 92 222 85L237 92C231 103 220 108 205 108C183 108 168 93 168 72C168 51 183 36 204 36C226 36 239 51 239 72ZM189 65H219C218 57 212 52 204 52C196 52 191 57 189 65Z',
  'M240 38H262L277 84L292 38H314L289 106H265Z',
  'M319 38H340V106H319ZM318 18A11.5 11.5 0 1 0 341 18A11.5 11.5 0 1 0 318 18Z',
  'M345 38H369L382 57L395 38H419L394 71L420 106H396L382 86L368 106H344L370 71Z',
]
const anchors = [
  [5,16],[40,16],[84,61],[40,106],[5,106],[26,35],[26,87],[39,87],[62,61],[39,35],
  [93,106],[93,38],[113,38],[113,47],[136,36],[161,65],[161,106],[140,106],[140,68],[128,54],[114,70],[114,106],
  [239,78],[189,78],[206,92],[222,85],[237,92],[205,108],[168,72],[204,36],[239,72],[189,65],[219,65],[204,52],
  [240,38],[262,38],[277,84],[292,38],[314,38],[289,106],[265,106],
  [319,38],[340,38],[319,106],[340,106],[318,18],[341,18],[329.5,6.5],[329.5,29.5],
  [345,38],[369,38],[382,57],[395,38],[419,38],[394,71],[420,106],[396,106],[382,86],[368,106],[344,106],[370,71],
]

function Draft() {
  return <svg className="launch-draft" viewBox="0 0 424 120" fill="none">
    <defs>
      <linearGradient id="draft-ink" x2=".25" y2="1">
        <stop stopColor="#d4f1ff" stopOpacity=".32" />
        <stop offset=".52" stopColor="#90baff" stopOpacity=".11" />
        <stop offset="1" stopColor="#bab8ff" stopOpacity=".24" />
      </linearGradient>
    </defs>
    <path stroke="#94c6ff" strokeOpacity=".28" strokeWidth=".16" strokeDasharray="1.6 1.8"
      d="M-100 16H520M-100 38H520M-100 106H520M5 -60V180M168 -60V180M239 -60V180M340 -60V180" />
    <g stroke="#d6e6ff" strokeWidth=".4" fill="url(#draft-ink)" fillRule="evenodd">
      {outlines.map(d => <path key={d} d={d} />)}
    </g>
    <path d="M40 16H67M84 33V89M118 36H152M161 47V83M168 51V93M183 36H226M191 52H217M239 51V72M183 108H220"
      stroke="#60c8ff" strokeWidth=".33" />
    <g fill="#89d9ff">
      {[[67,16],[84,33],[84,89],[118,36],[152,36],[161,47],[161,83],[168,51],[168,93],[183,36],[226,36],[191,52],[217,52],[239,51],[183,108],[220,108]].map(([cx,cy]) =>
        <circle key={cx + '-' + cy} cx={cx} cy={cy} r=".93" />)}
    </g>
    <g fill="#40adff" stroke="#b3edff" strokeWidth=".18">
      {anchors.map(([x,y]) => <rect key={x + '-' + y} x={x-1.25} y={y-1.25} width="2.5" height="2.5" />)}
    </g>
    <g transform="translate(189 65)">
      <circle className="draft-click" stroke="#8adaff" strokeWidth=".55" r="6" />
      <path className="draft-cursor" d="M0 0Q-.6-1.4.9-.8L12 3.4Q13 4 12 4.5L6.5 6.4L4.6 12Q4.2 13 3.6 12Z" fill="white" stroke="#182252" strokeWidth=".28" />
    </g>
  </svg>
}

function Book() {
  return <div className="launch-book">
    <div className="book-cover" />
    <svg viewBox="0 0 56 56" fill="white">
      <path className="book-left" d="M11 15.8q0-2.2 2.5-2.1 7 .3 13.1 4.5v25q-6.2-4-13.5-4.3-2.1-.1-2.1-2.2z" />
      <g className="book-right">
        <path d="M45 15.8q0-2.2-2.5-2.1-7 .3-13.1 4.5v25q6.2-4 13.5-4.3 2.1-.1 2.1-2.2z" />
        <path className="book-ribbon" d="M37 14v12l2.4-2 2.4 1.1V13z" fill="#5881fc" />
      </g>
    </svg>
    <div className="book-glint" />
  </div>
}

function BookSmile() {
  return <svg className="launch-smiles" viewBox="-540 -330 1080 660" preserveAspectRatio="xMidYMid slice">
    <defs>
      <g id="mini-book" fill="white">
        <rect x="-20" y="-20" width="40" height="40" rx="12" stroke="white" strokeWidth="4.5" fill="none" />
        <path d="M-12 -10Q-6 -10 -1 -7V11Q-6 8 -12 8ZM12 -10Q6 -10 1 -7V11Q6 8 12 8Z" />
      </g>
      <g id="happy-pair">
        <use href="#mini-book" transform="translate(-32 -14) rotate(16)" />
        <use href="#mini-book" transform="translate(32 -14) rotate(-16)" />
        <path d="M-26 21Q0 45 26 21" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" />
      </g>
      <pattern id="book-tiles" x="-96" y="-80" width="192" height="160" patternUnits="userSpaceOnUse">
        <use href="#happy-pair" transform="translate(96 80) rotate(-11) scale(.73)" />
      </pattern>
    </defs>
    <g className="smile-zoom">
      <path className="smile-tiles" fill="url(#book-tiles)" fillRule="evenodd"
        d="M-800 -550H800V550H-800ZM-96 -80H96V80H-96Z" />
      <g transform="rotate(-11) scale(.73)">
        <use className="smile-left" href="#mini-book" />
        <use className="smile-right" href="#mini-book" />
        <path className="smile-arc" d="M-26 21Q0 45 26 21" fill="none"
          pathLength="1" stroke="white" strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  </svg>
}

export function Launch({ finish }: { finish: (show: false) => void }) {
  const dock = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const anchor = dock.current!
    function align() {
      // Measure the unscaled header slot, including safe-area offsets.
      const rect = anchor.getBoundingClientRect()
      const width = Math.min(innerWidth * .68, innerHeight * .73, 450)
      anchor.style.setProperty('--travel-x', (innerWidth - rect.width) / 2 - rect.left + 'px')
      anchor.style.setProperty('--travel-y', (innerHeight - rect.height) / 2 - rect.top + 'px')
      anchor.style.setProperty('--zoom', String(width / rect.width))
    }
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        finish(false)
      }
    }
    align()
    const observer = new ResizeObserver(align)
    observer.observe(anchor)
    window.addEventListener('resize', align)
    window.addEventListener('keydown', key)
    // Ensure access even when the browser suppresses CSS animation events.
    const safety = window.setTimeout(() => finish(false), 6800)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', align)
      window.removeEventListener('keydown', key)
      window.clearTimeout(safety)
    }
  }, [finish])

  return <>
    <div className="launch" onClick={() => finish(false)}>
      <div className="launch-film" aria-hidden="true">
        <div className="launch-light" />
        <div className="launch-grid" />
        <Book />
        <Draft />
        <div className="launch-blue" />
        <BookSmile />
        <div className="launch-sheen" />
      </div>
      <button className="launch-skip" aria-label="Пропустить заставку">
        Пропустить <ChevronsRight size={17} />
      </button>
    </div>
    <div className="launch-dock" ref={dock} onAnimationEnd={event => {
      if (event.animationName === 'brand-dock') finish(false)
    }}>
      <Brand />
    </div>
  </>
}
