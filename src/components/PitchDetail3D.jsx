import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { buildScene, makeCycle } from '../lib/pitch3dEngine'
import { buildEnginePitch } from '../lib/trajectory'
import { getPitchColor } from '../lib/pitchTypes'

// Hold time between replays of the same flight, matching the main app's own
// pitch-detail modal (PitcherProfileOverview.jsx's Flight3DPanel), which
// drives this exact single-pitch-loop case via the same makeCycle helper —
// long enough that a coach can actually read the trail before it resets.
const CYCLE_HOLD_MS = 3000

// Uses the exact same pitch3dEngine.buildScene as the Saints Data Matrix's
// Pitch3DTab/dugout view: same field geometry, same seam-spinning ball +
// glow, same catcher-view camera preset with drag-to-orbit and scroll-to-
// zoom. Trimmed to a single pitch instead of an arsenal, since that's what
// gets clicked from the movement plot.

const btnStyle = {
  background: 'rgba(10,20,30,0.78)',
  border: '1px solid rgba(255,255,255,0.18)',
  borderRadius: 6,
  padding: '6px 12px',
  fontSize: 12,
  fontWeight: 700,
  color: '#f0ece0',
  cursor: 'pointer',
  fontFamily: "'Archivo', sans-serif",
  backdropFilter: 'blur(8px)',
  whiteSpace: 'nowrap',
}

function fmt(v, digits = 1, unit = '') {
  return v == null || Number.isNaN(v) ? '—' : `${v.toFixed(digits)}${unit}`
}

export default function PitchDetail3D({ pitch, onClose }) {
  const mountRef = useRef(null)
  const sceneRef = useRef(null)
  const cycleRef = useRef(null)
  const [isPlaying, setIsPlaying] = useState(true)

  const enginePitch = useMemo(() => buildEnginePitch(pitch), [pitch])
  const color = getPitchColor(pitch.pitchType)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const pitcher = { name: pitch.pitcher, pitches: [enginePitch] }
    const st = buildScene(THREE, container, pitcher, { mode: 'avg' })
    st.setCam('catcher')
    sceneRef.current = st
    // Auto-loop the flight with a hold between throws, same as the main
    // app's own single-pitch detail view.
    cycleRef.current = makeCycle(st, 1, null, CYCLE_HOLD_MS)

    return () => {
      cycleRef.current?.stop()
      cycleRef.current = null
      st.dispose()
      sceneRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enginePitch])

  const togglePlay = () => {
    const st = sceneRef.current
    if (!st) return
    if (isPlaying) {
      // Stop the cycle outright (not just the in-flight ball) so a paused
      // pitch doesn't unpause itself when the pending hold timer fires.
      cycleRef.current?.stop()
      cycleRef.current = null
      st.stop()
    } else {
      cycleRef.current = makeCycle(st, 1, null, CYCLE_HOLD_MS)
    }
    setIsPlaying((p) => !p)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div
        className="w-full max-w-3xl overflow-hidden rounded-lg"
        style={{ background: '#0a1826', border: '1px solid rgba(198,181,131,0.3)', fontFamily: "'Archivo', sans-serif" }}
      >
        <div
          className="flex items-start justify-between px-5 py-4"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          <div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
              <h3 className="text-lg font-extrabold" style={{ color: '#f0ece0' }}>
                {pitch.pitchType}
              </h3>
            </div>
            <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.45)' }}>
              {pitch.pitcher}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-sm rounded px-2 py-1 transition-colors"
            style={{ color: 'rgba(255,255,255,0.6)' }}
          >
            Close ✕
          </button>
        </div>

        <div style={{ position: 'relative', background: '#0a1410' }}>
          <div ref={mountRef} style={{ width: '100%', height: 420, cursor: 'grab' }} />
          <div style={{ position: 'absolute', top: 12, left: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button onClick={() => sceneRef.current?.setCam('catcher')} style={btnStyle}>
              🎯 Reset View
            </button>
            <button
              onClick={togglePlay}
              style={{ ...btnStyle, background: isPlaying ? 'rgba(198,181,131,0.25)' : 'rgba(198,181,131,0.12)' }}
            >
              {isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <div style={{ display: 'flex', gap: 4 }}>
              {[['+', -1], ['–', 1]].map(([label, dir]) => (
                <button
                  key={label}
                  onClick={() => sceneRef.current?.zoom(dir)}
                  style={{ ...btnStyle, width: 28, padding: '6px 0', textAlign: 'center' }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ position: 'absolute', bottom: 10, left: 12, fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
            drag to orbit · scroll to zoom
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-px" style={{ background: 'rgba(255,255,255,0.06)' }}>
          {[
            ['Velo', fmt(pitch.relSpeed, 1, ' mph')],
            ['Spin', fmt(pitch.spinRate, 0, ' rpm')],
            ['IVB', fmt(pitch.inducedVertBreak, 1, '"')],
            ['HB', fmt(pitch.horzBreak, 1, '"')],
            ['Tilt', pitch.tiltRaw || '—'],
            ['Tag', pitch.originalTag !== pitch.pitchType ? `${pitch.originalTag} → ${pitch.pitchType}` : pitch.pitchType],
          ].map(([label, value]) => (
            <div key={label} style={{ background: '#0a1826', padding: '10px 12px' }}>
              <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5, color: 'rgba(255,255,255,0.35)' }}>
                {label}
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#f0ece0', marginTop: 2 }}>{value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
