import React, { useMemo, useState } from 'react'
import UploadScreen from './components/UploadScreen'
import Sidebar from './components/Sidebar'
import PitchListView from './components/PitchListView'
import { parseTrackmanFiles, buildSessions } from './lib/csvParser'
import { exportCleanedCsvs, downloadCsv } from './lib/exportCsv'

export default function App() {
  const [rows, setRows] = useState([])
  const [sessions, setSessions] = useState([])
  const [activeKey, setActiveKey] = useState(null)
  const [warnings, setWarnings] = useState([])

  const rowsByKey = useMemo(() => {
    const map = new Map()
    rows.forEach((r) => map.set(r.rowId, r))
    return map
  }, [rows])

  const handleFilesLoaded = (fileTexts) => {
    const { rows: parsedRows, warnings: parseWarnings } = parseTrackmanFiles(fileTexts)
    if (!parsedRows.length) {
      setWarnings(parseWarnings.length ? parseWarnings : ['No readable pitches found in the uploaded file(s).'])
      return
    }
    const built = buildSessions(parsedRows)
    setRows(parsedRows)
    setSessions(built)
    setActiveKey(built[0]?.key || null)
    setWarnings(parseWarnings)
  }

  const activeSession = sessions.find((s) => s.key === activeKey)
  const activePitches = activeSession ? activeSession.rowIds.map((id) => rowsByKey.get(id)).filter(Boolean) : []

  const handleSave = (key) => {
    setSessions((prev) => prev.map((s) => (s.key === key ? { ...s, curated: !s.curated } : s)))
  }

  const handleExport = () => {
    const files = exportCleanedCsvs(rows)
    files.forEach((f) => downloadCsv(f.name, f.csv))
  }

  if (!rows.length) {
    return (
      <>
        <UploadScreen onFilesLoaded={handleFilesLoaded} />
        {warnings.length > 0 && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 card px-4 py-3 max-w-md shadow-md">
            {warnings.map((w, i) => (
              <div key={i} className="text-xs" style={{ color: '#c6b583' }}>
                {w}
              </div>
            ))}
          </div>
        )}
      </>
    )
  }

  return (
    <div className="flex h-screen" style={{ background: '#07111c' }}>
      <Sidebar sessions={sessions} activeKey={activeKey} onSelect={setActiveKey} onExport={handleExport} />
      {activeSession && (
        <PitchListView key={activeSession.key} session={activeSession} pitches={activePitches} onSave={handleSave} />
      )}
    </div>
  )
}
