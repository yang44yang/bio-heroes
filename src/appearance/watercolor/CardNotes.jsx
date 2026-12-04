import { useLanguage } from '../../i18n/LanguageContext'

function Entry({ label, children }) {
  return <section className="field-note-entry">
    <h4>{label}</h4>
    <div className="field-note-copy">{children}</div>
  </section>
}

export default function CardNotes({ card, detailed = false }) {
  const { lang, skillName, gameText } = useLanguage()
  const en = lang === 'en'
  const { observation, scienceCard, skills, effectDescription } = card
  if (!skills?.length && !effectDescription && !scienceCard && !observation) return null

  return <div className="field-notes" lang={lang}>
    {!!skills?.length && <Entry label={en ? 'Skills' : '技能'}>
      {skills.map((skill, index) => <div key={skill.nameEn || index}>
        <h5>{skillName(skill)}</h5>
        <p>{gameText((en && skill.descriptionEn) || skill.detailDescription || skill.description)}</p>
        {detailed && skill.scienceNote && <p>{skill.scienceNote}</p>}
      </div>)}
    </Entry>}
    {effectDescription && <Entry label={en ? 'Effect' : '效果'}>
      <p>{gameText((en && card.effectDescriptionEn) || effectDescription)}</p>
    </Entry>}
    {(scienceCard || observation) && <Entry label={en ? 'Observe' : '观察'}>
      <h5>{observation ? (en ? observation.titleEn : observation.title) : (en ? 'Did you know?' : '你知道吗？')}</h5>
      <p>{observation ? (en ? observation.textEn : observation.text) : scienceCard}</p>
      {observation && scienceCard && <details>
        <summary>{en ? 'More about this card' : '更多科学知识'}</summary>
        <p>{scienceCard}</p>
      </details>}
    </Entry>}
  </div>
}
