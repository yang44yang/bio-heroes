import React from 'react'

const symbols = {
  feedback: 'M6 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4zM12 7v4m0 2v.2',
  settings: 'M10 2h4l.6 2.4 2 .9 2.2-.8 2 3.5-1.8 1.7.2 2.3 1.8 1.6-2 3.5-2.4-.6-1.9 1.2-.7 2.5h-4l-.7-2.5-1.9-1.2-2.4.6-2-3.5 1.8-1.6.2-2.3L3.2 8l2-3.5 2.2.8 2-.9zM15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  decks: 'M8 3h12v16H8zM5 7l-2 1 2 13 10-1M14 7l2 3-2 3-2-3z',
  book: 'M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1zm0 0v15',
  battle: 'm4 3 4 1 11 14-2 2L4 7zm16 0-4 1-3 4m-3 5-5 6 2 2 5-6M4 16l4 4m8-4 4 4',
  play: 'm7 4 13 8-13 8z',
  leaflet: 'M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21zM9 3v15.5M15 5.5V21',
  lesson: 'm2 9 10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5m4-2v7',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20Z',
  sound: 'M3 9h4l5-4v14l-5-4H3zM16 8c2.3 2.3 2.3 5.7 0 8m3-11c4 4 4 10 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  home: 'm3 11 9-8 9 8M5 10v11h5v-7h4v7h5V10',
  family: 'M14 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM2.5 20v-2a6 6 0 0 1 10-4.5M20.5 11a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM13 20v-1a4.5 4.5 0 0 1 9 0v1',
  flask: 'M9 3h6m-5 0v6l-6 9a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3l-6-9V3M7.5 14.5h9',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  upload: 'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6',
  quiz: 'M8 5H5v16h14V5h-3m-8-2h8v4H8zM8 12h8m-8 4h5',
  close: 'm6 6 12 12m0-12L6 18',
}
export default function MenuIcon({ name, size = 24 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="shrink-0"><path d={symbols[name]}/></svg>
}
