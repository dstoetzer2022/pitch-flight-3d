import React, { useCallback, useRef, useState } from 'react'

/**
 * Landing screen: drag-and-drop or browse for one or more Trackman CSV
 * exports. Reads each File as text and hands { name, text } pairs up to
 * App, which runs them through lib/csvParser.
 */
export default function UploadScreen({ onFilesLoaded }) {
  const inputRef = useRef(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isReading, setIsReading] = useState(false)

  const readFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList).filter((f) => f.name.toLowerCase().endsWith('.csv'))
      if (!files.length) return
      setIsReading(true)
      const fileTexts = await Promise.all(
        files.map(
          (file) =>
            new Promise((resolve, reject) => {
              const reader = new FileReader()
              reader.onload = () => resolve({ name: file.name, text: reader.result })
              reader.onerror = reject
              reader.readAsText(file)
            })
        )
      )
      setIsReading(false)
      onFilesLoaded(fileTexts)
    },
    [onFilesLoaded]
  )

  return (
    <div className="flex h-screen items-center justify-center" style={{ background: '#07111c' }}>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setIsDragging(false)
          readFiles(e.dataTransfer.files)
        }}
        onClick={() => inputRef.current?.click()}
        className="card w-full max-w-md cursor-pointer px-8 py-14 text-center transition-colors"
        style={{
          borderColor: isDragging ? '#c6b583' : 'rgba(255,255,255,0.08)',
          background: isDragging ? 'rgba(198,181,131,0.06)' : 'rgba(255,255,255,0.04)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          multiple
          className="hidden"
          onChange={(e) => readFiles(e.target.files)}
        />
        <div className="text-sm font-extrabold tracking-tight" style={{ color: '#f0ece0' }}>
          {isReading ? 'Reading files…' : 'Drop Trackman CSV files here'}
        </div>
        <p className="mt-2 text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>
          or click to browse — one or more exports at once
        </p>
      </div>
    </div>
  )
}
