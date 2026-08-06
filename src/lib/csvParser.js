import Papa from 'papaparse'
import { normalizePitchType } from './pitchTypes'

// Trackman header variants we tolerate. First match wins.
const HEADER_MAP = {
  pitcher: ['Pitcher'],
  pitcherId: ['PitcherId', 'PitcherID'],
  pitcherTeam: ['PitcherTeam'],
  pitcherHand: ['PitcherThrows', 'PitcherHand'],
  date: ['Date'],
  gameId: ['GameID', 'GameUID', 'GameId'],
  taggedPitchType: ['TaggedPitchType', 'PitchType'],
  autoPitchType: ['AutoPitchType'],
  relSpeed: ['RelSpeed'],
  spinRate: ['SpinRate'],
  inducedVertBreak: ['InducedVertBreak', 'InducedVertBreak (in)', 'VertBreak'],
  horzBreak: ['HorzBreak', 'HorzBreak (in)'],
  tilt: ['Tilt'],
  // Raw Trackman spin-axis degrees (0-360, 180=12:00) — when present this
  // drives the 3D engine's spin visualization directly instead of the
  // coarser clock-string-derived estimate.
  spinAxis: ['SpinAxis'],
  pitchUID: ['PitchUID', 'PitchUUID'],
  relHeight: ['RelHeight'],
  relSide: ['RelSide'],
  extension: ['Extension'],
  plateLocHeight: ['PlateLocHeight'],
  plateLocSide: ['PlateLocSide'],
}

function buildColumnIndex(fields) {
  const index = {}
  for (const [key, variants] of Object.entries(HEADER_MAP)) {
    const found = variants.find((v) => fields.includes(v))
    if (found) index[key] = found
  }
  return index
}

// Tilt arrives as clock-face text, e.g. "1:30" or "01:30". Convert to degrees
// (12:00 = 0deg / top, clockwise) so we can average it circularly.
export function tiltToDegrees(tilt) {
  if (!tilt) return null
  const match = String(tilt).match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return null
  const hour = parseInt(match[1], 10) % 12
  const minute = parseInt(match[2], 10)
  return (hour + minute / 60) * 30 // 360deg / 12h
}

export function degreesToTilt(deg) {
  if (deg == null || Number.isNaN(deg)) return '—'
  let d = ((deg % 360) + 360) % 360
  let totalMinutes = Math.round((d / 30) * 60)
  let hour = Math.floor(totalMinutes / 60) % 12
  const minute = totalMinutes % 60
  if (hour === 0) hour = 12
  return `${hour}:${String(minute).padStart(2, '0')}`
}

export function formatHandedness(raw) {
  if (!raw) return null
  const s = String(raw).trim().toLowerCase()
  if (['r', 'right', 'rhp', 'rh'].includes(s)) return 'RHP'
  if (['l', 'left', 'lhp', 'lh'].includes(s)) return 'LHP'
  return null
}

let rowCounter = 0

/**
 * Parses one or more raw Trackman CSV files (as text) into a flat array of
 * normalized pitch rows, each carrying its full original row so nothing is
 * lost on export.
 */
export function parseTrackmanFiles(fileTexts) {
  const rows = []
  const warnings = []

  fileTexts.forEach(({ name, text }) => {
    const parsed = Papa.parse(text, { header: true, skipEmptyLines: true })
    if (parsed.errors?.length) {
      warnings.push(`${name}: ${parsed.errors.length} row(s) had parse issues and were skipped where unreadable.`)
    }
    const fields = parsed.meta.fields || []
    const cols = buildColumnIndex(fields)

    if (!cols.pitcher || !cols.horzBreak || !cols.inducedVertBreak) {
      warnings.push(`${name}: missing required columns (Pitcher / HorzBreak / InducedVertBreak). File skipped.`)
      return
    }

    parsed.data.forEach((raw) => {
      const pitcher = (raw[cols.pitcher] || '').trim()
      if (!pitcher) return

      const horzBreak = parseFloat(raw[cols.horzBreak])
      const inducedVertBreak = parseFloat(raw[cols.inducedVertBreak])
      if (Number.isNaN(horzBreak) || Number.isNaN(inducedVertBreak)) return

      const originalTag = raw[cols.taggedPitchType] || raw[cols.autoPitchType] || ''
      const normalizedTag = normalizePitchType(originalTag)

      rowCounter += 1
      rows.push({
        rowId: cols.pitchUID && raw[cols.pitchUID] ? raw[cols.pitchUID] : `row-${rowCounter}`,
        sourceFile: name,
        pitcher,
        pitcherId: cols.pitcherId ? raw[cols.pitcherId] : null,
        pitcherTeam: cols.pitcherTeam ? raw[cols.pitcherTeam] : null,
        pitcherHand: cols.pitcherHand ? raw[cols.pitcherHand] : null,
        date: cols.date ? raw[cols.date] : null,
        gameId: cols.gameId ? raw[cols.gameId] : null,
        originalTag: originalTag || 'Unknown',
        pitchType: normalizedTag,
        relSpeed: cols.relSpeed ? parseFloat(raw[cols.relSpeed]) : null,
        spinRate: cols.spinRate ? parseFloat(raw[cols.spinRate]) : null,
        horzBreak,
        inducedVertBreak,
        tiltRaw: cols.tilt ? raw[cols.tilt] : null,
        tiltDeg: cols.tilt ? tiltToDegrees(raw[cols.tilt]) : null,
        spinAxis: cols.spinAxis ? parseFloat(raw[cols.spinAxis]) : null,
        relHeight: cols.relHeight ? parseFloat(raw[cols.relHeight]) : null,
        relSide: cols.relSide ? parseFloat(raw[cols.relSide]) : null,
        extension: cols.extension ? parseFloat(raw[cols.extension]) : null,
        plateLocHeight: cols.plateLocHeight ? parseFloat(raw[cols.plateLocHeight]) : null,
        plateLocSide: cols.plateLocSide ? parseFloat(raw[cols.plateLocSide]) : null,
        raw,
        headerFields: fields,
      })
    })
  })

  return { rows, warnings }
}

/** Groups pitch rows into pitcher-outing "sessions" (Pitcher + GameID/Date). */
export function buildSessions(rows) {
  const sessions = new Map()

  rows.forEach((row) => {
    const outingKey = row.gameId || row.date || 'unknown-outing'
    const key = `${row.pitcher}||${outingKey}`
    if (!sessions.has(key)) {
      sessions.set(key, {
        key,
        pitcher: row.pitcher,
        pitcherTeam: row.pitcherTeam,
        pitcherHand: row.pitcherHand,
        date: row.date,
        gameId: row.gameId,
        rowIds: [],
        curated: false,
      })
    }
    sessions.get(key).rowIds.push(row.rowId)
  })

  return Array.from(sessions.values()).sort((a, b) => {
    const teamCmp = (a.pitcherTeam || 'zzz').localeCompare(b.pitcherTeam || 'zzz')
    if (teamCmp !== 0) return teamCmp
    if (a.pitcher === b.pitcher) return (a.date || '').localeCompare(b.date || '')
    return a.pitcher.localeCompare(b.pitcher)
  })
}
