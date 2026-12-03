import { classic } from './Appearance'
import { ALL_DEX_CARDS } from '../data/dexSets'
import SpecimenCard from './watercolor/SpecimenCard'
import CardVitals from './watercolor/CardVitals'
import CardNotes from './watercolor/CardNotes'
import GraduationPage from './watercolor/GraduationPage'
import { fieldGuideLayout } from './watercolor/BattleLayout'
import campaignArt from './watercolor/art/campaign.webp'
import trainingArt from './watercolor/chapters/training.webp'
import ecologyArt from './watercolor/chapters/ecology.webp'
import medicineArt from './watercolor/chapters/medicine.webp'
import './watercolor/watercolor.css'
import './watercolor/palette.css'
import './watercolor/screens.css'
import './watercolor/card-surfaces.css'
import './watercolor/encounters.css'

const images = import.meta.glob('./watercolor/art/*.webp', { eager: true, import: 'default' })
const subjects = {
  norovirus_storm: '淡紫色的诺如病毒颗粒，衣壳表面有浅杯状凹陷',
  spore_token: '真菌的孢子与菌柄',
  tutorial_soldier: '圆形的教学陪练兵',
  tutorial_sandbag: '悬挂的练习沙袋',
  ant_soldier: '兵蚁沿着叶片爬行',
  bee_worker: '工蜂在三叶草的花冠上采蜜',
  tut_weak_训练假人: '草扎训练假人的胸前缝着圆形靶心',
  tut_weak_守卫兵: '守卫木桩的正面架着圆盾',
  red_blood_cell: '中央凹陷的红细胞沿着血流转弯',
  platelet_guardian: '血小板在伤口处聚拢',
  neuron_messenger: '神经元的枝状突起连接相邻细胞',
  antibody_missile: 'Y 形抗体的两臂向外伸展',
  cheetah_sprinter: '四肢腾空的猎豹横穿草原',
  venus_flytrap: '捕蝇草张开两片边缘带齿的叶片',
  jellyfish_stealth: '水母的触手垂在伞状身体下方',
  slime_mold: '黏菌的分枝铺开形成网络',
  microscope_eye: '显微镜的镜臂和物镜围出一块空隙',
  stethoscope_listener: '听诊器的软管连接听头与耳管',
  bandaid_helper: '带有吸收垫的创可贴',
  xray_vision: 'X 光下显出骨骼轮廓',
  cavity_bacteria: '珠链状的蛀牙菌贴着牙釉质排列',
  ecoli_thug: '圆头短杆状的大肠杆菌',
  covid_invader: '病毒表面的刺突向外伸出',
  flu_virus: '流感病毒的球状外壳',
  bacteriophage_killer: '带有几何头部和细长尾部的噬菌体',
}
const names = new Map(ALL_DEX_CARDS.map(card => [card.id, card.name]))
const art = Object.fromEntries(Object.entries(images).filter(([path]) => !path.endsWith('/campaign.webp')).map(([path, src]) => {
  const id = path.slice(path.lastIndexOf('/') + 1, -'.webp'.length)
  return [id, { src, alt: subjects[id] || names.get(id) }]
}))
art.cheetah_sprinter.focus = '56% 38%'
export { art as watercolorArt }

export const chapterArt = { ch1: trainingArt, ch2: campaignArt, ch3: ecologyArt, ch4: medicineArt, ch5: art.sperm_whale.src }

export const themes = [classic, {
  id: 'watercolor', label: '浅色水彩', labelEn: 'Watercolor', browserColor: '#f8f6ed', art,
  campaignArt, chapterArt,
  CatalogCard: SpecimenCard, CardVitals, CardNotes, GraduationPage, collectionArchive: true, battleLayout: fieldGuideLayout,
}]
