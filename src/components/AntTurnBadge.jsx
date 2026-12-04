import React from 'react'
import { useLanguage } from '../i18n/LanguageContext'

export default function AntTurnBadge({ state, reminded, onCheck }) {
  const { t } = useLanguage()
  if (!state) return null
  return <>
    <span className="ant-turn-badge" data-ant-state={state}>{t(state === 'joined' ? 'tutorial.antJoined' : 'tutorial.antReady')}</span>
    {state === 'joined' && <>
      <button type="button" className="ant-check" aria-label={t('tutorial.antCheck')}
        onClick={event => { event.stopPropagation(); onCheck() }}/>
      {reminded && <span className="ant-reminder" role="status">{t('tutorial.antWait')}</span>}
    </>}
  </>
}
