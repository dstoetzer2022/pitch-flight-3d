import { degreesToTilt } from './csvParser'

function mean(values) {
  const clean = values.filter((v) => typeof v === 'number' && !Number.isNaN(v))
  if (!clean.length) return null
  return clean.reduce((a, b) => a + b, 0) / clean.length
}

// Circular mean for clock-face tilt, so 11:45 and 12:15 average to 12:00
// rather than 6:00.
function circularMeanTilt(degreesList) {
  const clean = degreesList.filter((v) => typeof v === 'number' && !Number.isNaN(v))
  if (!clean.length) return null
  const rad = clean.map((d) => (d * Math.PI) / 180)
  const sumSin = rad.reduce((a, r) => a + Math.sin(r), 0)
  const sumCos = rad.reduce((a, r) => a + Math.cos(r), 0)
  const avgRad = Math.atan2(sumSin / clean.length, sumCos / clean.length)
  let avgDeg = (avgRad * 180) / Math.PI
  if (avgDeg < 0) avgDeg += 360
  return avgDeg
}

/** Builds one summary row per pitch type present in a set of pitches. */
export function summarizeByPitchType(pitches) {
  const total = pitches.length
  const groups = new Map()

  pitches.forEach((p) => {
    if (!groups.has(p.pitchType)) groups.set(p.pitchType, [])
    groups.get(p.pitchType).push(p)
  })

  const summary = Array.from(groups.entries()).map(([pitchType, group]) => ({
    pitchType,
    count: group.length,
    usagePct: total ? (group.length / total) * 100 : 0,
    avgVelo: mean(group.map((p) => p.relSpeed)),
    avgSpin: mean(group.map((p) => p.spinRate)),
    avgIVB: mean(group.map((p) => p.inducedVertBreak)),
    avgHB: mean(group.map((p) => p.horzBreak)),
    avgTilt: degreesToTilt(circularMeanTilt(group.map((p) => p.tiltDeg))),
  }))

  return summary.sort((a, b) => b.count - a.count)
}

/**
 * Aggregates velo/spin/movement/tilt averages across an arbitrary batch of
 * pitches — used by the drag-select panel so a coach can eyeball the
 * combined profile of everything currently selected on the movement plot,
 * regardless of pitch type.
 */
export function summarizeSelection(pitches) {
  return {
    count: pitches.length,
    avgVelo: mean(pitches.map((p) => p.relSpeed)),
    avgSpin: mean(pitches.map((p) => p.spinRate)),
    avgIVB: mean(pitches.map((p) => p.inducedVertBreak)),
    avgHB: mean(pitches.map((p) => p.horzBreak)),
    avgTilt: degreesToTilt(circularMeanTilt(pitches.map((p) => p.tiltDeg))),
  }
}
