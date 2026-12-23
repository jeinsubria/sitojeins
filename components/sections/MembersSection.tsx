'use client'

import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'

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

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1]

export default function MembersSection() {
  const shouldReduceMotion = useReducedMotion()

  const timelineRef = useRef<HTMLDivElement>(null)
  const spineRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([])
  const nodeThresholdsRef = useRef<number[]>([])
  const managersSectionRef = useRef<HTMLElement>(null)

  const [reachedCount, setReachedCount] = useState(0)

  // Nell'HTML iniziale i responsabili compaiono una sola volta (li legge così chi non esegue JavaScript, es. Google);
  // dopo il caricamento vengono duplicati (3 serie = loop fluido al -33.333% su GPU fino a monitor 2560px).
  const [carouselReady, setCarouselReady] = useState(false)
  useEffect(() => {
    setCarouselReady(true)
  }, [])

  const carouselItems =
    carouselReady && !shouldReduceMotion
      ? [...managers, ...managers, ...managers]
      : managers

  // Scroll progress della timeline CDA
  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start center', 'end center'],
  })

  // Smorzamento fluido e privo di rimbalzo (critically damped)
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 190,
    damping: 32,
    restDelta: 0.001,
  })

  // Calcola la posizione esatta (0..1) di ogni nodo lungo il binario verticale
  const measureNodes = useCallback(() => {
    const spine = spineRef.current
    if (!spine) return
    const spineRect = spine.getBoundingClientRect()
    if (spineRect.height <= 0) return

    nodeThresholdsRef.current = nodeRefs.current.map((node) => {
      if (!node) return 1
      const rect = node.getBoundingClientRect()
      const nodeCenterY = rect.top + rect.height / 2
      return Math.max(0, Math.min(1, (nodeCenterY - spineRect.top) / spineRect.height))
    })
  }, [])

  useEffect(() => {
    measureNodes()
    const observer = new ResizeObserver(measureNodes)
    if (timelineRef.current) observer.observe(timelineRef.current)
    window.addEventListener('resize', measureNodes)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measureNodes)
    }
  }, [measureNodes])

  useMotionValueEvent(smoothProgress, 'change', (progress) => {
    if (shouldReduceMotion) return
    const thresholds = nodeThresholdsRef.current
    let count = 0
    for (let i = 0; i < thresholds.length; i++) {
      if (progress >= thresholds[i] - 0.004) {
        count = i + 1
      }
    }
    setReachedCount((prev) => (prev === count ? prev : count))
  })

  // Transizione atmosferica fluida verso la sezione Responsabili (verde -> verde notte)
  const { scrollYProgress: managersEnterProgress } = useScroll({
    target: managersSectionRef,
    offset: ['start end', 'start 35%'],
  })

  const darkBackdropOpacity = useTransform(managersEnterProgress, [0, 1], [0.35, 1])
  const ambientGlowOpacity = useTransform(managersEnterProgress, [0, 0.55, 1], [0, 1, 0.65])
  const ambientGlowY = useTransform(managersEnterProgress, [0, 1], [32, 0])

  return (
    <div className="w-full">
      {/* Sezione Board / CDA (Timeline) */}
      <div
        ref={timelineRef}
        className="relative max-w-5xl mx-auto pt-24 pb-32 px-4 sm:px-6 lg:px-8"
      >
        {/* Binario centrale unico: traccia di fondo e filo bianco condividono esattamente gli stessi 2px */}
        <div
          ref={spineRef}
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-x-0 mx-auto top-12 bottom-4 w-[2px] z-0"
          style={{
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 5%, black 86%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 5%, black 86%, transparent 100%)',
          }}
        >
          <div className="absolute inset-0 bg-white/[0.12]" />
          <motion.div
            className="absolute inset-0 origin-top bg-gradient-to-b from-white via-white to-insubria-300"
            style={{ scaleY: shouldReduceMotion ? 1 : smoothProgress }}
          />
        </div>

        <div className="space-y-24 md:space-y-40 relative z-10">
          {boardMembers.map((member, i) => {
            const isEven = i % 2 === 0
            const isReached = shouldReduceMotion || i < reachedCount

            return (
              <div
                key={member.name}
                className="relative flex flex-col md:flex-row items-center gap-8 md:gap-0"
              >
                {/* Immagine */}
                <div
                  className={`w-full md:w-1/2 flex ${
                    isEven
                      ? 'md:pr-16 md:justify-end'
                      : 'md:pl-16 md:justify-start md:order-2'
                  }`}
                >
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: isEven ? -24 : 24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, ease: EASE_OUT }}
                    className="w-full aspect-[4/5] max-w-sm bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl relative overflow-hidden"
                  >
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
                  </motion.div>
                </div>

                {/* Nodo centrale: centrato con inset-x-0 mx-auto (stessa matematica del binario) + maschera col colore esatto dello sfondo */}
                <div
                  ref={(el) => {
                    nodeRefs.current[i] = el
                  }}
                  aria-hidden="true"
                  className="hidden md:flex items-center justify-center pointer-events-none absolute inset-0 m-auto w-8 h-8 rounded-full bg-insubria-900 z-20 isolate"
                  style={{ transform: 'translateZ(0)' }}
                >
                  <span
                    className={`block rounded-full transition-[transform,background-color,border-color,box-shadow] duration-300 ease-out ${
                      isReached
                        ? 'w-3 h-3 bg-insubria-400 border-2 border-white scale-100 shadow-[0_0_0_4px_rgba(16,185,129,0.22),0_0_16px_rgba(52,211,153,0.5)]'
                        : 'w-2.5 h-2.5 bg-insubria-900 border-2 border-white/25 scale-90 shadow-none'
                    }`}
                  />
                </div>

                {/* Testo */}
                <div
                  className={`w-full md:w-1/2 flex flex-col ${
                    isEven ? 'md:pl-16 text-left md:order-2' : 'md:pr-16 md:text-right'
                  }`}
                >
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: isEven ? 24 : -24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT }}
                  >
                    <h3 className="text-2xl md:text-3xl font-bold text-white mb-2">
                      {member.name}
                    </h3>
                    <p className="text-xl text-insubria-500 font-medium">{member.role}</p>
                  </motion.div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Sezione Responsabili di Area con transizione sfumata verso verde notte */}
      <section
        ref={managersSectionRef}
        className="relative pt-36 pb-28 overflow-hidden"
      >
        {/* Sfondo verde notte con transizione morbida legata allo scroll */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            opacity: shouldReduceMotion ? 1 : darkBackdropOpacity,
            background:
              'linear-gradient(to bottom, rgba(2, 44, 34, 0) 0%, rgba(1, 28, 21, 0.65) 140px, #011812 260px, #011812 100%)',
          }}
        />

        {/* Bagliore ambientale morbido nella zona di transizione tra le due sezioni */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-64 z-0"
          style={{
            opacity: shouldReduceMotion ? 0.6 : ambientGlowOpacity,
            y: shouldReduceMotion ? 0 : ambientGlowY,
            background:
              'radial-gradient(ellipse 55% 85% at 50% 0%, rgba(16, 185, 129, 0.16) 0%, rgba(0, 113, 97, 0.06) 45%, transparent 78%)',
          }}
        />

        <div className="relative z-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              I responsabili delle nostre aree
            </h2>
            <p className="text-neutral-400 text-lg">
              Le figure chiave che guidano i nostri dipartimenti
            </p>
          </div>

          {/* Carosello CSS su GPU: zero lag durante lo scroll verticale, pausa immediata su hover card */}
          <div className="members-marquee-viewport relative w-full overflow-hidden py-4">
            <div className="members-marquee-track">
              {carouselItems.map((manager, i) => (
                <div
                  key={`${manager.department}-${i}`}
                  aria-hidden={i >= managers.length ? true : undefined}
                  tabIndex={i < managers.length ? 0 : -1}
                  className="members-marquee-card w-72 flex-shrink-0 mr-8 inline-flex flex-col gap-4 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-insubria-400/70 rounded-2xl"
                >
                  <div className="members-marquee-card-frame w-full aspect-square bg-insubria-950/90 border border-white/10 rounded-2xl relative overflow-hidden shadow-xl">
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
        </div>
      </section>
    </div>
  )
}
