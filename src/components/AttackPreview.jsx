import React from 'react'
import './attack-preview.css'

const warnings = {
  dodge: ['可能闪避', 'May dodge'],
  convert: ['可能转化', 'May convert'],
  confuse: ['可能混乱', 'May confuse'],
  relay: ['随机迅击', 'Random swift'],
}

export default function AttackPreview({ slot, forecast, lang }) {
  const en = lang === 'en'
  const { redirected, loss, remaining, lethal, risks } = forecast
  return <span data-attack-preview={slot} id={`attack-preview-${slot}`}>
    {redirected ? <strong>{en ? 'Hits ally' : '会打队友'}</strong> : <>
      <span>{en ? 'Deal' : '打掉'} <b>{loss}</b></span>
      <span data-falls={!remaining || undefined}>{en ? 'HP left' : '自己剩'} <b>{remaining}</b></span>
      {lethal && <strong>{en ? 'KO' : '可击倒'}</strong>}
      {risks.map(key => <strong key={key}>{warnings[key][en ? 1 : 0]}</strong>)}
    </>}
  </span>
}
