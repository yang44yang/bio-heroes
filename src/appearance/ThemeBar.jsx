import React from 'react'
import { useAppearance } from './Appearance'
import { useLanguage } from '../i18n/LanguageContext'
import HelpButton from '../components/HelpButton'

export function AppearanceOptions() {
  const { theme, themes, selectTheme } = useAppearance()
  const { lang } = useLanguage()
  const en = lang === 'en'
  return <div className="appearance-options" role="group" aria-label={en ? 'Appearance' : '外观'}>
        {themes.map(item => <button type="button" key={item.id}
          aria-pressed={theme.id === item.id} onClick={() => selectTheme(item.id)}>
          {en ? item.labelEn : item.label}
        </button>)}
      </div>
}

export default function ThemeBar({ screen, onPractice }) {
  const { lang } = useLanguage()
  return <header className="game-topbar">
    <div className="game-topbar-inner">
      <span className="game-wordmark">{lang === 'en' ? 'Bio Heroes' : '生物英雄传'}</span>
      <HelpButton key={screen} topic={screen} onPractice={onPractice} contextual />
      <AppearanceOptions />
    </div>
  </header>
}
