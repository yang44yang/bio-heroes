import { classic } from './Appearance'
import { fieldGuideLayout } from './watercolor/BattleLayout'
import campaignArt from './watercolor/art/campaign.webp'
import './watercolor/watercolor.css'
import './watercolor/palette.css'
import './watercolor/screens.css'

const images = import.meta.glob('./watercolor/art/*.webp', { eager: true, import: 'default' })
const subjects = {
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
const art = Object.fromEntries(Object.entries(subjects).map(([id, alt]) =>
  [id, { src: images[`./watercolor/art/${id}.webp`], alt }]
))
art.cheetah_sprinter.focus = '56% 38%'

export const themes = [classic, {
  id: 'watercolor', label: '浅色水彩', labelEn: 'Watercolor', browserColor: '#f8f6ed', art,
  campaignArt, collectionArchive: true, battleLayout: fieldGuideLayout,
}]
