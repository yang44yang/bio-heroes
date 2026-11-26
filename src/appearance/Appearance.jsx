import React, { createContext, useContext, useEffect, useState } from 'react'
import { getAppearanceId, setAppearanceId } from '../utils/settings.js'

export const classic = { id: 'classic', label: '经典', labelEn: 'Classic', browserColor: '#F59E0B', art: {} }
const Appearance = createContext({ theme: classic })

export function AppearanceProvider({ themes, initialId = classic.id, children }) {
  const [themeId, setThemeId] = useState(() => getAppearanceId() ?? initialId)
  const theme = themes.find(option => option.id === themeId) ?? classic

  useEffect(() => {
    const root = document.documentElement
    root.dataset.uiTheme = theme.id
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.browserColor || classic.browserColor)
    return () => { delete root.dataset.uiTheme }
  }, [theme])

  function selectTheme(id) {
    if (!themes.some(option => option.id === id)) return
    setAppearanceId(id)
    setThemeId(id)
  }

  return <Appearance.Provider value={{ theme, themes, selectTheme }}>{children}</Appearance.Provider>
}

export function useAppearance() {
  return useContext(Appearance)
}
