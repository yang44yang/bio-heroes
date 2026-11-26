import React from 'react'
import { useAppearance } from './Appearance'
import { getCardArt } from './cardArt'

// Compact lists show the card name next to this decorative portrait.
export default function CardPortrait({ card, children }) {
  const { theme } = useAppearance()
  const art = getCardArt(theme, card)
  return art ? <img className="card-portrait" data-portrait={card.id} src={art.src} alt="" /> : children
}
