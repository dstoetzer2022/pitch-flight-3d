import React, { useState } from 'react'
import { summarizeByPitchType } from '../lib/stats'
import { getPitchColor } from '../lib/pitchTypes'
import { formatHandedness } from '../lib/csvParser'
import PitchDetail3D from './PitchDetail3D'

function fmt(v, digits = 1, unit = '') {
  return v == null || Number.isNaN(v) ? '—' : `${v.toFixed(digits)}${unit}`
}

export default function PitchListView({ session, pitches, onSave }) {
  const [selectedPitch, setSelectedPitch] = useState(null)
  const summary = summarizeByPitchType(pitches)
  const hand = formatHandedness(session.pitcherHand)

  return (
    <div className="flex-1 overflow-y-auto p-6" style={{ background: '#07111c' }}>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold" style={{ color: '#f0ece0' }}>
              {session.pitcher}
            </h1>
            {hand && (
              <span
                className="rounded px-1.5 py-0.5 text-[10px] font-bold"
                style={{ color: '#c6b583', background: 'rgba(198,181,131,0.15)' }}
              >
                {hand}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
            {session.pitcherTeam || 'No team listed'} · {session.date || 'no date'} · {pitches.length} pitches
          </p>
        </div>
        <button
          onClick={() => onSave(session.key)}
          className="rounded-md px-4 py-2 text-xs font-bold transition-colors"
          style={{
            background: session.curated ? 'rgba(15,110,86,0.2)' : '#c6b583',
            color: session.curated ? '#0F6E56' : '#0e253a',
          }}
        >
          {session.curated ? '✓ Curated' : 'Mark curated'}
        </button>
      </div>

      {/* Pitch-type summary cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {summary.map((s) => (
          <div key={s.pitchType} className="card p-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: getPitchColor(s.pitchType) }} />
              <span className="truncate text-xs font-bold" style={{ color: '#f0ece0' }}>
                {s.pitchType}
              </span>
            </div>
            <div className="mt-1.5 text-[11px]" style={{ color: 'rgba(255,255,255,0.5)' }}>
              {s.count} ({fmt(s.usagePct, 0, '%')}) · {fmt(s.avgVelo, 1, ' mph')}
            </div>
            <div className="text-[11px]" style={{ color: 'rgba(255,255,255,0.5)' }}>
              IVB {fmt(s.avgIVB, 1)}″ · HB {fmt(s.avgHB, 1)}″ · {s.avgTilt}
            </div>
          </div>
        ))}
      </div>

      {/* Individual pitch list */}
      <div className="card overflow-hidden">
        <div
          className="grid grid-cols-6 gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-wider"
          style={{ color: 'rgba(255,255,255,0.35)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          <span className="col-span-2">Pitch</span>
          <span>Velo</span>
          <span>Spin</span>
          <span>IVB / HB</span>
          <span>Tilt</span>
        </div>
        <div className="max-h-[420px] overflow-y-auto">
          {pitches.map((p) => (
            <button
              key={p.rowId}
              onClick={() => setSelectedPitch(p)}
              className="grid w-full grid-cols-6 gap-2 px-4 py-2 text-left text-xs transition-colors"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}
            >
              <span className="col-span-2 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: getPitchColor(p.pitchType) }} />
                <span style={{ color: '#f0ece0' }}>{p.pitchType}</span>
                {p.originalTag !== p.pitchType && (
                  <span style={{ color: 'rgba(255,255,255,0.3)' }}>(was {p.originalTag})</span>
                )}
              </span>
              <span style={{ color: 'rgba(255,255,255,0.7)' }}>{fmt(p.relSpeed, 1, ' mph')}</span>
              <span style={{ color: 'rgba(255,255,255,0.7)' }}>{fmt(p.spinRate, 0, ' rpm')}</span>
              <span style={{ color: 'rgba(255,255,255,0.7)' }}>
                {fmt(p.inducedVertBreak, 1)}″ / {fmt(p.horzBreak, 1)}″
              </span>
              <span style={{ color: 'rgba(255,255,255,0.7)' }}>{p.tiltRaw || '—'}</span>
            </button>
          ))}
        </div>
      </div>

      {selectedPitch && <PitchDetail3D pitch={selectedPitch} onClose={() => setSelectedPitch(null)} />}
    </div>
  )
}
