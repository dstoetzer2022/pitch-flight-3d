// Ported verbatim from the Saints Data Matrix's src/lib/ds.js — single
// source of truth for pitch colors, kept in exact sync so this standalone
// tool's color coding never drifts from the main app's.
export const PITCH_COLORS = {
  'Four-Seam':   '#E24B4A',
  Sinker:        '#BA7517',
  Cutter:        '#EF9F27',
  Slider:        '#D4537E',
  Sweeper:       '#534AB7',
  Curveball:     '#1D9E75',
  Knucklecurve:  '#0F6E56',
  ChangeUp:      '#378ADD',
  Splitter:      '#993C1D',
  Undefined:     '#888780',
  Other:         '#888780',
}

// Canonical display/legend + reassignment order — drops the two fallback
// labels (Undefined/Other), which aren't real pitch calls a coach would
// deliberately tag a corrected point as.
export const PITCH_TYPES = Object.keys(PITCH_COLORS).filter((t) => t !== 'Undefined' && t !== 'Other')

// Separator-stripping canonicalization map — same TYPE_MAP as ds.js's
// canonPitchType, so "FourSeamFastBall", "four seam", "ff", etc. all
// resolve to the same canonical key (and therefore the same color) as the
// main app.
const TYPE_MAP = {
  fourseamfastball: 'Four-Seam', fourseam: 'Four-Seam', '4seam': 'Four-Seam', fastball: 'Four-Seam', ff: 'Four-Seam',
  oneseamfastball: 'Sinker', twoseamfastball: 'Sinker', twoseam: 'Sinker', '2seam': 'Sinker', sinker: 'Sinker', si: 'Sinker',
  cutter: 'Cutter', fc: 'Cutter',
  slider: 'Slider', sl: 'Slider',
  sweeper: 'Sweeper', st: 'Sweeper',
  curveball: 'Curveball', curve: 'Curveball', cb: 'Curveball', cu: 'Curveball',
  knucklecurve: 'Knucklecurve', kc: 'Knucklecurve',
  knuckleball: 'Knucklecurve', knuckle: 'Knucklecurve',
  changeup: 'ChangeUp', change: 'ChangeUp', ch: 'ChangeUp', cho: 'ChangeUp',
  splitter: 'Splitter', splitfinger: 'Splitter', split: 'Splitter', fs: 'Splitter',
}

function canonPitchType(raw) {
  if (!raw) return null
  const key = String(raw).replace(/[\s_-]/g, '').toLowerCase()
  return TYPE_MAP[key] || String(raw).trim()
}

/**
 * Normalizes a raw TaggedPitchType/AutoPitchType/PitchType string to one of
 * the canonical PITCH_COLORS keys — same TYPE_MAP lookup ds.js's
 * normalizePitch uses, so an unrecognized-but-present tag is kept verbatim
 * (matching ds.js's fallback) rather than collapsed to "Unknown".
 */
export function normalizePitchType(raw) {
  if (!raw) return 'Undefined'
  return canonPitchType(raw) || 'Undefined'
}

// Universal color lookup — normalizes first, then looks up. Matches
// ds.js's getPitchColor exactly.
export function getPitchColor(type) {
  if (!type) return PITCH_COLORS.Other
  return PITCH_COLORS[normalizePitchType(type)] || PITCH_COLORS.Other
}

// Alias kept for other modules that import colorFor().
export const colorFor = getPitchColor
