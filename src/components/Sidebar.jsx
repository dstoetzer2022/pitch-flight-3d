import React, { useMemo } from 'react'
import { formatHandedness } from '../lib/csvParser'

export default function Sidebar({ sessions, activeKey, onSelect, onExport }) {
  const curatedCount = sessions.filter((s) => s.curated).length

  const groups = useMemo(() => {
    const map = new Map()
    sessions.forEach((s) => {
      const team = s.pitcherTeam || 'No Team Listed'
      if (!map.has(team)) map.set(team, [])
      map.get(team).push(s)
    })
    return Array.from(map.entries())
  }, [sessions])

  return (
    <aside
      className="w-72 shrink-0 flex flex-col h-screen"
      style={{ background: '#0a1826', borderRight: '1px solid rgba(255,255,255,0.08)' }}
    >
      <div className="p-4 shrink-0" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <h2 className="text-sm font-extrabold tracking-tight" style={{ color: '#f0ece0' }}>
          Pitcher Outings
        </h2>
        <p className="mt-1 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          {curatedCount}/{sessions.length} curated
        </p>
      </div>

      <div className="flex-1 overflow-y-auto py-1">
        {groups.map(([team, teamSessions]) => (
          <div key={team}>
            <div
              className="px-4 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider sticky top-0"
              style={{ color: '#c6b583', background: '#0a1826' }}
            >
              {team}
            </div>
            {teamSessions.map((s) => {
              const hand = formatHandedness(s.pitcherHand)
              return (
                <button
                  key={s.key}
                  onClick={() => onSelect(s.key)}
                  className="w-full text-left px-4 py-2.5 flex items-center gap-3 transition-colors"
                  style={{
                    borderLeft: `3px solid ${s.key === activeKey ? '#c6b583' : 'transparent'}`,
                    background: s.key === activeKey ? 'rgba(255,255,255,0.06)' : 'transparent',
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ background: s.curated ? '#0F6E56' : 'rgba(255,255,255,0.2)' }}
                    title={s.curated ? 'Saved' : 'Not yet curated'}
                  />
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="text-sm font-bold truncate" style={{ color: '#f0ece0' }}>
                        {s.pitcher}
                      </span>
                      {hand && (
                        <span
                          className="text-[9px] font-bold px-1 rounded shrink-0"
                          style={{ color: '#c6b583', background: 'rgba(198,181,131,0.15)' }}
                        >
                          {hand}
                        </span>
                      )}
                    </span>
                    <span className="block text-xs truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>
                      {s.date || 'no date'} · {s.rowIds.length} pitches
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <div className="p-4 shrink-0" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <button
          onClick={onExport}
          className="w-full rounded-md text-sm font-bold py-2.5 transition-colors"
          style={{ background: '#c6b583', color: '#0e253a' }}
        >
          Export cleaned CSV
        </button>
      </div>
    </aside>
  )
}
