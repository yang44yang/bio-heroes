import './watercolor.css'
import { fieldGuideLayout } from './BattleLayout'
import { classic } from '../../src/appearance/Appearance'
import blood from './art/red_blood_cell.webp'
import cat from './art/cheetah_sprinter.webp'
import scope from './art/microscope_eye.webp'
import cavity from './art/cavity_bacteria.webp'

export const themes = [classic, {
  id: 'watercolor',
  label: '浅色水彩',
  battleLayout: fieldGuideLayout,
  art: {
    red_blood_cell: { src: blood, focus: '50% 49%', alt: '中央凹陷的红细胞沿血流转弯' },
    cheetah_sprinter: { src: cat, focus: '56% 38%', alt: '四肢腾空的猎豹横穿草原' },
    microscope_eye: { src: scope, focus: '50% 48%', alt: '显微镜的镜臂和物镜围出一块空隙' },
    cavity_bacteria: { src: cavity, focus: '53% 51%', alt: '珠链状的蛀牙菌贴着牙釉质排列' },
  },
}]
