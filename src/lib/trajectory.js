import { getPitchColor } from './pitchTypes'

// Builds a { path, tflight } pair in pitch3dEngine's own coordinate
// convention — path points are { d: distance-from-plate, h: height,
// s: side } — using the exact same constants and formulas as
// pitch3dEngine.js's pathFromRow, so a reconstructed trajectory here lands
// identically to one built from a live TrackmanPitch row in the main app.
//
// This is the ONLY trajectory source: the main app's pitch3dEngine.js never
// uses Trackman's polynomial trajectory-fit coefficients (PitchTrajectoryXc0
// etc.) even when a CSV carries them — it always reconstructs from release
// point + plate location + break. An earlier version of this adapter tried
// to use those coefficients when present, converting them into this same
// {d,h,s} space, but that conversion was never verified against a real
// trajCoef-bearing export and produced visibly wrong flight paths. Matching
// the main app's actual (coefficient-free) behavior exactly is both simpler
// and correct.
function kinematicPath(pitch, steps = 90) {
  const sp = pitch.relSpeed ?? 88
  const ext = pitch.extension
  const ivb = pitch.inducedVertBreak
  const hb = pitch.horzBreak
  const z0 = pitch.relHeight ?? 6.0
  const x0 = pitch.relSide ?? 0
  const plateSide = pitch.plateLocSide
  const plateHeight = pitch.plateLocHeight

  const relY = ext != null ? 60.5 - ext : 54
  const vy0 = -sp * 1.467
  const ay = 10.0
  const dsc = vy0 * vy0 - 4 * (0.5 * ay) * relY
  let tflight = dsc > 0 ? (-vy0 - Math.sqrt(dsc)) / ay : 0.45
  if (!(tflight > 0 && tflight < 1.2)) tflight = 0.45

  const ax = hb != null ? (2 * (hb / 12)) / (tflight * tflight) : 0
  const az = -32.174 + (ivb != null ? (2 * (ivb / 12)) / (tflight * tflight) : 0)

  const targetZ = plateHeight ?? 2.5
  const vz0 = (targetZ - z0 - 0.5 * az * tflight * tflight) / tflight

  const targetX = plateSide ?? x0 + (hb != null ? hb / 12 : 0)
  const vx0 = (targetX - x0 - 0.5 * ax * tflight * tflight) / tflight

  const path = []
  for (let i = 0; i <= steps; i++) {
    const t = (tflight * i) / steps
    path.push({
      d: relY + vy0 * t,
      h: z0 + vz0 * t + 0.5 * az * t * t,
      s: x0 + vx0 * t + 0.5 * ax * t * t,
    })
  }
  return { path, tflight: +tflight.toFixed(3) }
}

/**
 * Adapts one parsed pitch row into the shape pitch3dEngine.buildScene's
 * `pitcher.pitches` entries need: { type, path, tflight, spin, spinAxis,
 * displayColor }.
 */
export function buildEnginePitch(pitch) {
  const built = kinematicPath(pitch)

  // spinAxis feeds pitch3dEngine's ball-spin visualization, which expects
  // raw Trackman spin-axis degrees (180 = 12:00). The CSV's human-readable
  // Tilt column uses a different convention (0 = 12:00), so convert it when
  // a raw SpinAxis column wasn't present.
  const spinAxis =
    pitch.spinAxis != null ? pitch.spinAxis : pitch.tiltDeg != null ? (pitch.tiltDeg + 180) % 360 : null

  return {
    type: pitch.pitchType,
    path: built.path,
    tflight: built.tflight,
    spin: pitch.spinRate ?? 2000,
    spinAxis,
    displayColor: getPitchColor(pitch.pitchType),
  }
}
