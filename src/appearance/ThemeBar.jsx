import React from 'react'
import { useAppearance } from './Appearance'
import { useLanguage } from '../i18n/LanguageContext'

export default function ThemeBar() {
  const { theme, themes, selectTheme } = useAppearance()
  const { lang } = useLanguage()
  const en = lang === 'en'
  return <header className="game-topbar">
    <div className="game-topbar-inner">
      <span className="game-wordmark">{en ? 'Bio Heroes' : '生物英雄传'}</span>
      <div className="appearance-options" role="group" aria-label={en ? 'Appearance' : '外观'}>
        {themes.map(item => <button type="button" key={item.id}
          aria-pressed={theme.id === item.id} onClick={() => selectTheme(item.id)}>
          {en ? item.labelEn : item.label}
        </button>)}
      </div>
    </div>
  </header>
}
