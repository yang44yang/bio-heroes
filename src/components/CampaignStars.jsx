import React from 'react'

// 主题的符号字体把星星画成空心。让得分决定填充，避免依赖字形或滤镜。
export function Star({ earned }) {
  return <svg aria-hidden="true" width="1.1em" height="1.1em" viewBox="0 0 24 24">
    <path d="M12 2 15.1 8.4 22 9.4 17 14.3 18.2 21.3 12 18 5.8 21.3 7 14.3 2 9.4 8.9 8.4Z"
      fill={earned ? '#ffc733' : 'none'} stroke={earned ? '#975d09' : '#7d8989'}
      strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
}

export default function CampaignStars({ stars, label }) {
  return <span className="inline-flex shrink-0 gap-0.5 align-middle" data-stage-stars={stars}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={!label || undefined}>
    {[1, 2, 3].map(n => <Star key={n} earned={n <= stars} />)}
  </span>
}
