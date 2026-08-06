import Papa from 'papaparse'

/**
 * Rebuilds a downloadable CSV per source file, writing the corrected pitch
 * type back into the original TaggedPitchType/PitchType column (whichever
 * the file used) and preserving every other original column untouched.
 * Adds one new column, OriginalTaggedPitchType, as an audit trail.
 */
export function exportCleanedCsvs(rows) {
  const byFile = new Map()
  rows.forEach((row) => {
    if (!byFile.has(row.sourceFile)) byFile.set(row.sourceFile, [])
    byFile.get(row.sourceFile).push(row)
  })

  const files = []
  byFile.forEach((fileRows, sourceFile) => {
    const fields = fileRows[0].headerFields
    const tagCol =
      fields.find((f) => f === 'TaggedPitchType') || fields.find((f) => f === 'PitchType') || 'TaggedPitchType'
    const outputFields = fields.includes(tagCol) ? fields : [...fields, tagCol]
    const finalFields = outputFields.includes('OriginalTaggedPitchType')
      ? outputFields
      : [...outputFields, 'OriginalTaggedPitchType']

    const data = fileRows.map((row) => ({
      ...row.raw,
      [tagCol]: row.pitchType,
      OriginalTaggedPitchType: row.originalTag,
    }))

    const csv = Papa.unparse({ fields: finalFields, data })
    const cleanedName = sourceFile.replace(/\.csv$/i, '') + '_cleaned.csv'
    files.push({ name: cleanedName, csv })
  })

  return files
}

export function downloadCsv(name, csv) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', name)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
