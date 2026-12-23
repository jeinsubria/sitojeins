'use client'

import { useEffect, useRef, useState } from 'react'

const boardMembers = [
  { name: 'Riccardo Cavarretta', role: 'Presidente', image: '/images/team/riccardo-cavarretta.jpg', objectPosition: '50% 15%' },
  { name: 'Gabriele Fossati', role: 'Vice Presidente', image: '/images/team/gabriele.jpg', objectPosition: '50% 25%' },
  { name: 'Luis Torres', role: 'International Manager', image: '/images/team/luis-torres.jpg', objectPosition: '50% 35%' },
  { name: 'Gabriel', role: 'Segretario Generale', image: '/images/team/gabriel.jpg', objectPosition: '50% 65%' },
  { name: 'Basmala', role: 'Tesoriere', image: '/images/team/basmala.jpg', objectPosition: '58% 25%' },
]

const managers = [
  { name: 'Matteo Di Liberto', department: 'Responsabile IT', image: '/images/team/matteo-di-liberto.jpg' },
  { name: 'Michele', department: 'Responsabile HR', image: '/images/team/michele.jpg' },
  { name: 'Valentina Marchio', department: 'Responsabile Commerciale & Legale', image: '/images/team/valentina-marchio.jpg' },
  { name: '', department: 'Responsabile Marketing & Comunicazione', image: '' },
]

export default function MembersSection() {
  const timelineRef = useRef<HTMLDivElement>(null)
  const spineTrackRef = useRef<HTMLDivElement>(null)
  const spineFillRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([])
  const revealRefs = useRef<(HTMLDivElement | null)[]>([])
  const managersSectionRef = useRef<HTMLElement>(null)
  const atmosphereVeilRef = useRef<HTMLDivElement>(null)

  // Nell'HTML iniziale i responsabili compaiono una sola volta (SEO / Google);
  // dopo l'idratazione vengono duplicati (3 serie = loop CSS continuo su GPU senza gap).
  const [carouselReady, setCarouselReady] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    setCarouselReady(true)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Un solo IntersectionObserver leggero per l'ingresso delle card del CDA (zero Framer Motion)
  useEffect(() => {
    const els = revealRefs.current.filter(Boolean) as HTMLDivElement[]
    if (!els.length) return

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => {
        el.dataset.visible = 'true'
      })
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            ;(entry.target as HTMLElement).dataset.visible = 'true'
            observer.unobserve(entry.target)
          }
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.1 }
    )

    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [reducedMotion])

  // Unico driver rAF con passive scroll + geometria in cache (zero reflow, zero re-render React)
  useEffect(() => {
    const spineTrack = spineTrackRef.current
    const spineFill = spineFillRef.current
    const veil = atmosphereVeilRef.current
    const managersSection = managersSectionRef.current

    if (!spineTrack || !spineFill) return

    if (reducedMotion) {
      spineFill.style.transform = 'scale3d(1, 1, 1)'
      nodeRefs.current.forEach((n) => {
        if (n) n.dataset.reached = 'true'
      })
      if (veil) veil.style.opacity = '0'
      return
    }

    // Geometria misurata solo al mount/resize — MAI durante lo scroll
    let spineDocTop = 0
    let spineHeight = 1
    let nodeThresholds: number[] = []
    let managersDocTop = 0
    let viewportH = window.innerHeight

    const measure = () => {
      viewportH = window.innerHeight
      const scrollY = window.scrollY

      const firstNode = nodeRefs.current[0]
      const lastNode = nodeRefs.current[boardMembers.length - 1]
      const timelineEl = timelineRef.current

      if (firstNode && lastNode && timelineEl) {
        const timelineRect = timelineEl.getBoundingClientRect()
        const firstRect = firstNode.getBoundingClientRect()
        const lastRect = lastNode.getBoundingClientRect()

        // Il binario inizia esattamente al centro del primo nodo e finisce al centro dell'ultimo:
        // nessun filo penzolante o tagliato a fine sezione.
        const topOffset = firstRect.top + firstRect.height / 2 - timelineRect.top
        const height = Math.max(1, lastRect.top + lastRect.height / 2 - (firstRect.top + firstRect.height / 2))

        spineTrack.style.top = `${topOffset}px`
        spineTrack.style.height = `${height}px`

        spineDocTop = timelineRect.top + scrollY + topOffset
        spineHeight = height

        nodeThresholds = nodeRefs.current.map((node) => {
          if (!node) return 1
          const r = node.getBoundingClientRect()
          const center = r.top + scrollY + r.height / 2
          return Math.max(0, Math.min(1, (center - spineDocTop) / spineHeight))
        })
      }

      if (managersSection) {
        managersDocTop = managersSection.getBoundingClientRect().top + scrollY
      }
    }

    let currentLine = 0
    let targetLine = 0
    let currentVeil = 0
    let targetVeil = 0
    let rafId = 0
    let running = false
    let lastTime = 0

    const computeTargets = () => {
      const scrollY = window.scrollY
      // Il punto di riferimento della linea è leggermente sopra il centro della viewport
      const focusY = scrollY + viewportH * 0.54
      targetLine = Math.max(0, Math.min(1, (focusY - spineDocTop) / spineHeight))

      // Transizione omogenea dell'intero sfondo quando si entra nella sezione Responsabili
      if (managersSection) {
        const start = managersDocTop - viewportH * 0.88
        const end = managersDocTop - viewportH * 0.18
        const raw = end > start ? (scrollY - start) / (end - start) : 0
        const clamped = Math.max(0, Math.min(1, raw))
        // Smoothstep cubico per una variazione cromatica completamente omogenea e naturale
        targetVeil = clamped * clamped * (3 - 2 * clamped)
      }
    }

    const applyFrame = () => {
      spineFill.style.transform = `scale3d(1, ${currentLine}, 1)`

      for (let i = 0; i < nodeThresholds.length; i++) {
        const node = nodeRefs.current[i]
        if (!node) continue
        const reached = currentLine >= nodeThresholds[i] - 0.006 ? 'true' : 'false'
        if (node.dataset.reached !== reached) {
          node.dataset.reached = reached
        }
      }

      if (veil) {
        veil.style.opacity = String(currentVeil * 0.78)
      }
    }

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60
      lastTime = now

      // Exponential smoothing indipendente dal refresh rate (identico su 60Hz, 120Hz, 144Hz)
      const alphaLine = 1 - Math.exp(-14 * dt)
      const alphaVeil = 1 - Math.exp(-9 * dt)

      currentLine += (targetLine - currentLine) * alphaLine
      currentVeil += (targetVeil - currentVeil) * alphaVeil

      if (Math.abs(targetLine - currentLine) < 0.0005) currentLine = targetLine
      if (Math.abs(targetVeil - currentVeil) < 0.0005) currentVeil = targetVeil

      applyFrame()

      if (currentLine !== targetLine || currentVeil !== targetVeil) {
        rafId = window.requestAnimationFrame(tick)
      } else {
        running = false
        lastTime = 0
      }
    }

    const scheduleTick = () => {
      computeTargets()
      if (!running) {
        running = true
        lastTime = 0
        rafId = window.requestAnimationFrame(tick)
      }
    }

    measure()
    computeTargets()
    currentLine = targetLine
    currentVeil = targetVeil
    applyFrame()

    const onScroll = () => scheduleTick()
    const onResize = () => {
      measure()
      scheduleTick()
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    const ro = new ResizeObserver(onResize)
    if (timelineRef.current) ro.observe(timelineRef.current)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      ro.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [reducedMotion])

  const carouselItems =
    carouselReady && !reducedMotion
      ? [...managers, ...managers, ...managers]
      : managers

  return (
    <div className="w-full relative">
      {/* Velo atmosferico omogeneo a tutto schermo: scurisce gradualmente tutta la pagina
          in un verde notte coerente quando si entra nella sezione Responsabili, senza stacchi né fasce */}
      <div
        ref={atmosphereVeilRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundColor: '#01110d',
          opacity: 0,
          willChange: 'opacity',
        }}
      />

      {/* Sezione Board / CDA (Timeline) */}
      <div
        ref={timelineRef}
        className="relative z-10 max-w-5xl mx-auto pt-24 pb-32 px-4 sm:px-6 lg:px-8"
      >
        {/* Binario unico da centro del 1° nodo a centro dell'ultimo:
            traccia e progress condividono esattamente gli stessi 2px, zero mask-image */}
        <div
          ref={spineTrackRef}
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-x-0 mx-auto w-[2px] z-0"
        >
          <div className="absolute inset-0 bg-white/[0.12]" />
          <div
            ref={spineFillRef}
            className="absolute inset-0 origin-top bg-white"
            style={{
              transform: 'scale3d(1, 0, 1)',
              willChange: 'transform',
            }}
          />
        </div>

        <div className="space-y-24 md:space-y-40 relative z-10">
          {boardMembers.map((member, i) => {
            const isEven = i % 2 === 0

            return (
              <div
                key={member.name}
                className="relative flex flex-col md:flex-row items-center gap-8 md:gap-0"
              >
                {/* Immagine */}
                <div
                  ref={(el) => {
                    revealRefs.current[i * 2] = el
                  }}
                  className={`member-reveal w-full md:w-1/2 flex ${
                    isEven
                      ? 'md:pr-16 md:justify-end'
                      : 'md:pl-16 md:justify-start md:order-2'
                  }`}
                >
                  <div className="w-full aspect-[4/5] max-w-sm bg-neutral-900 border border-white/10 rounded-2xl shadow-lg relative overflow-hidden">
                    {member.image ? (
                      <img
                        src={member.image}
                        alt={member.name}
                        decoding="async"
                        className="w-full h-full object-cover"
                        style={{ objectPosition: member.objectPosition || 'top' }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-neutral-600 font-light">
                        Nessuna Foto
                      </div>
                    )}
                  </div>
                </div>

                {/* Nodo centrale: centrato con inset-0 m-auto (identico al binario w-[2px]) */}
                <div
                  ref={(el) => {
                    nodeRefs.current[i] = el
                  }}
                  data-reached="false"
                  aria-hidden="true"
                  className="timeline-node hidden md:flex items-center justify-center pointer-events-none absolute inset-0 m-auto w-6 h-6 z-20"
                >
                  <span className="timeline-node-dot" />
                </div>

                {/* Testo */}
                <div
                  ref={(el) => {
                    revealRefs.current[i * 2 + 1] = el
                  }}
                  style={{ transitionDelay: '70ms' }}
                  className={`member-reveal w-full md:w-1/2 flex flex-col ${
                    isEven ? 'md:pl-16 text-left md:order-2' : 'md:pr-16 md:text-right'
                  }`}
                >
                  <h3 className="text-2xl md:text-3xl font-bold text-white mb-2">
                    {member.name}
                  </h3>
                  <p className="text-xl text-insubria-500 font-medium">{member.role}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Sezione Responsabili di Area — sfondo completamente omogeneo guidato dal velo atmosferico */}
      <section
        ref={managersSectionRef}
        className="relative z-10 pt-24 pb-32 overflow-hidden"
      >
        <div
          ref={(el) => {
            revealRefs.current[boardMembers.length * 2] = el
          }}
          className="member-reveal max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 text-center"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            I responsabili delle nostre aree
          </h2>
          <p className="text-neutral-400 text-lg">
            Le figure chiave che guidano i nostri dipartimenti
          </p>
        </div>

        {/* Carosello CSS puro su GPU: zero mask-image, zero JS loop, pausa immediata su hover card */}
        <div className="members-marquee-viewport relative w-full overflow-hidden py-4">
          <div className={carouselReady ? 'members-marquee-track' : 'flex justify-center flex-wrap gap-8'}>
            {carouselItems.map((manager, i) => (
              <div
                key={`${manager.department}-${i}`}
                aria-hidden={i >= managers.length ? true : undefined}
                tabIndex={i < managers.length ? 0 : -1}
                className="members-marquee-card w-72 flex-shrink-0 mr-8 inline-flex flex-col gap-4 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-insubria-400/70 rounded-2xl"
              >
                <div className="members-marquee-card-frame w-full aspect-square bg-insubria-950/70 border border-white/10 rounded-2xl relative overflow-hidden">
                  {manager.image ? (
                    <img
                      src={manager.image}
                      alt={manager.name}
                      decoding="async"
                      draggable={false}
                      className="members-marquee-card-img w-full h-full object-cover object-top select-none"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-neutral-600 font-light select-none">
                      Nessuna Foto
                    </div>
                  )}
                </div>
                <div className="text-center">
                  {manager.name && (
                    <h4 className="text-xl font-bold text-white">{manager.name}</h4>
                  )}
                  <p className="text-insubria-400 text-sm font-medium">
                    {manager.department}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
