"""Build the UI-only icon font from lucide-static 0.468.0/font/lucide.ttf.

Usage: python3 scripts/build-watercolor-symbols.py <lucide.ttf>
Requires fontTools and skia-pathops. The game uses the checked-in WOFF without a network request.
"""
import sys
from pathlib import Path
import pathops
from fontTools import subset
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

# Each key is a Lucide glyph name. Match the game's existing text in both
# languages so stored logs, localized labels and card effects use the same key.
SYMBOLS = {
    'sword': '⚔🗡', 'heart': '❤♡💚', 'zap': '⚡', 'crosshair': '🎯',
    'book-open': '📖', 'library-big': '📚', 'notebook': '📗📙', 'scroll-text': '📜',
    'leaf': '🌱🌿', 'dna': '🧬', 'biohazard': '🦠☣', 'flask-conical': '⚗',
    'test-tube-diagonal': '🧪', 'circle-dot-dashed': '🧫', 'microscope': '🔬',
    'shield': '🛡', 'syringe': '💉', 'brain': '🧠', 'lightbulb': '💡', 'sparkles': '✨',
    'rotate-ccw': '🔄', 'skull': '💀☠', 'layers-2': '🎴🃏', 'circle': '🔴🟢🔵',
    'asterisk': '💥', 'swords': '👹', 'user-round': '👦', 'search': '🔍',
    'circle-help': '❓🤔', 'volume-x': '🔇', 'volume-2': '🔊', 'door-open': '🚪',
    'hourglass': '⏳', 'lock-keyhole': '🔒', 'earth': '🌍', 'x': '❌',
    'smartphone': '📱', 'star': '⭐🌟', 'circle-check': '✅', 'coins': '🪙💰',
    'gem': '💎', 'ticket': '🎫🎟', 'moon': '💤😴', 'clock-3': '🕐', 'badge-plus': '🆕',
    'map-pin': '📍', 'flame': '🔥', 'gift': '🎁', 'timer': '⏱', 'alarm-clock': '⏰',
    'party-popper': '🎉', 'puzzle': '🧩', 'biceps-flexed': '💪', 'triangle-alert': '⚠',
    'info': 'ℹ', 'message-circle': '💬', 'trophy': '🏆', 'tree-deciduous': '🌳',
    'crown': '👑', 'globe': '🌐', 'pencil': '✏', 'house': '🏠', 'ghost': '👻',
    'shield-plus': '🦸', 'trash-2': '🗑', 'droplet': '💧', 'battery-charging': '🔋',
    'pill': '💊', 'landmark': '🏛', 'waves': '🌊', 'award': '🎖', 'graduation-cap': '🎓',
    'badge-check': '💯', 'house-plus': '🏘', 'trees': '🌲', 'bot': '🤖', 'droplets': '🩸',
    'rainbow': '🌈', 'sun': '🌞☀', 'utensils': '🍽', 'bone': '🦴', 'hand': '🧤',
    'worm': '🪱', 'wrench': '🔧', 'package': '📦', 'thermometer': '🌡', 'cloud-rain': '🌧',
    'flower-2': '🌸', 'factory': '🏭', 'handshake': '🤝', 'footprints': '🏃', 'heart-pulse': '💓',
    'stethoscope': '🩺', 'satellite-dish': '📡', 'scissors': '✂', 'shell': '🐚',
    'arrow-down': '⬇', 'eye': '👁', 'heart-crack': '💔', 'circle-off': '😵', 'wind': '💨',
    'arrow-up': '⬆', 'megaphone': '📣', 'inbox': '📥', 'cloud-fog': '🌫', 'recycle': '♻',
    'orbit': '💫', 'snowflake': '🧊', 'tornado': '🌀', 'users-round': '👨', 'settings-2': '⚙',
    'save': '💾', 'folder-open': '📂', 'notebook-pen': '📝', 'chart-no-axes-column': '📊',
    'calendar-days': '📅', 'plus': '➕', 'arrow-right': '➡', 'gamepad-2': '🎮',
    'skip-forward': '⏭', 'clipboard-list': '📋', 'bandage': '🩹', 'link-2': '🔗',
    'layers': '🎰', 'grape': '🫧', 'fish': '🐟', 'bird': '🦅',
    'move-horizontal': '↔', 'arrow-left': '◀', 'play': '▶', 'triangle': '🔱',
    'circle-minus': '🧛', 'rotate-cw': '🧟', 'network': '🕸', 'slice': '🔪',
}

# Original 24-unit specimen drawings for subjects outside the UI library.
SPECIMENS = {
    '🦈': ('shark', 'M2 14 Q6 11 10 10 L12 4 L15 10 Q20 10 22 13 Q19 16 13 16 L10 20 L10 16 L5 15 L2 18 L3 14 L2 10 Z M16 12 l-.7 2 M19 12.5 h.1'),
    '🐋': ('whale', 'M2 9 Q5 11 7 10 L5 6 Q8 6 10 10 Q16 6 20 10 Q24 15 18 18 Q8 22 5 13 Q3 12 2 9 Z M18 12 h.2 M14 8 Q15 6 13 4 M15 7 Q17 4 19 5'),
    '🐺': ('wolf', 'M4 3 L10 7 L14 7 L20 3 L19 13 L15 17 L12 21 L9 17 L5 13 Z M7 11 l3 2 M17 11 l-3 2 M10.5 16 h3 L12 18 Z'),
    '🌋': ('volcano', 'M2 20 L8 12 L10 8 L14 8 L17 14 L22 20 Z M8 12 L11 13 L13 11 L16 13 M10 5 Q8 4 10 2 M14 5 Q16 3 14 2'),
    '🦑': ('squid', 'M12 2 Q7 7 8 13 Q12 16 16 13 Q17 7 12 2 Z M8 9 L5 13 L8 13 M16 9 L19 13 L16 13 M9 15 Q10 18 6 20 M12 16 Q10 20 12 22 M15 15 Q14 18 18 20'),
    '🦟': ('mosquito', 'M6 18 L15 9 L21 6 M13 11 Q4 12 4 6 Q8 5 13 11 Z M14 10 Q12 2 16 3 Q19 5 14 10 Z M11 13 l4 2 l3 5 M9 15 l-4 -1 l-3 3 M15 9 l3 1 l2 3'),
    '🐘': ('elephant', 'M2 15 V10 Q2 5 8 6 H12 Q17 3 20 8 L21 14 Q22 18 20 18 Q18 18 18 15 V12 L16 13 V19 H13 V15 H8 V19 H5 V14 M15 7 Q11 5 11 10 Q12 14 15 13 Q17 10 15 7 Z M18 9 h.1'),
    '🐬': ('dolphin', 'M2 16 Q6 9 11 8 L12 4 L15 7 Q19 6 20 10 L22 11 L19 12 Q16 12 13 15 L10 17 L10 14 Q6 14 5 17 L6 20 L3 18 L1.5 19 Z M17.5 9.5 h.1'),
    '🍄': ('mushroom', 'M2 13 Q3 5 12 4 Q20 5 22 13 Q13 16 2 13 Z M9.5 15 L9 19 Q12 21 15 19 L14.5 15 M8 10 h.3 M14 8 h.3 M17 11 h.3'),
    '🐻': ('bear', 'M5 9 Q2 9 3 5 Q5 2 8 6 Q12 4 16 6 Q19 2 21 5 Q22 8 19 9 Q23 19 15 21 Q5 23 4 15 Q4 11 5 9 Z M8 11 h.2 M16 11 h.2 M10 15 h4 L12 17 Z'),
    '🦁': ('lion', 'M5 6 L8 3 L12 4 L16 3 L20 7 L19 11 L21 14 L17 18 L12 22 L7 19 L3 14 L5 11 Z M7 8 L10 9 H14 L17 8 L16 14 L12 18 L8 14 Z M10.5 13 H13.5 L12 15 Z'),
    '🦎': ('lizard', 'M3 19 Q5 20 9 16 Q12 14 11 12 Q11 10 14 9 L17 6 Q20 3 21 5 Q23 8 19 9 L16 11 Q15 15 11 16 Q6 22 3 19 Z M13 10 L10 7 L8 8 M15 13 L18 15 L20 14 M10 16 L10 19 L12 20'),
    '🐜': ('ant', 'M2 14 Q2 10 6 10 Q10 10 9 14 Q8 18 4 17 Q2 16 2 14 Z M9 12 Q11 8 14 11 Q16 15 12 15 Q10 15 9 12 Z M14 10 Q14 6 18 6 Q22 7 20 10 Q18 13 15 11 Z M16 6 L15 3 M19 6 L21 3 M10 10 L8 6 M12 15 L13 19 M14 13 L18 16'),
    '🐙': ('octopus', 'M6 12 Q3 3 12 3 Q20 3 18 12 M6 12 Q3 17 2 13 M8 13 Q6 21 3 18 M10 14 Q10 22 7 21 M14 14 Q14 22 17 21 M16 13 Q18 21 21 18 M18 12 Q21 17 22 13 M9 10 h.1 M15 10 h.1'),
    '🫁': ('lungs', 'M12 2 V9 M12 8 L9 12 M12 8 L15 12 M9 6 Q7 5 5 10 Q2 15 3 20 Q6 22 10 17 V10 M15 6 Q17 5 19 10 Q22 15 21 20 Q18 22 14 17 V10'),
    '🦖': ('theropod', 'M2 15 Q7 16 10 12 Q13 9 15 6 L16 3 L21 4 L22 8 L18 8 L18 11 L15 11 Q14 15 11 16 L12 20 L9 21 L8 17 Q4 18 2 15 Z M15 12 L17 14 L18 13 M19 5.8 h.1'),
}

def specimen_glyph(drawing):
    outline = pathops.Path()
    parse_path(drawing, outline.getPen())
    outline.stroke(1.8, pathops.LineCap.ROUND_CAP, pathops.LineJoin.ROUND_JOIN, 4)
    outline.convertConicsToQuads(0.01)
    outline.simplify()
    glyph = TTGlyphPen(None)
    outline.draw(TransformPen(Cu2QuPen(glyph, 1, reverse_direction=True), (42, 0, 0, -42, 0, 972)))
    return glyph.glyph()

def build(source):
    font = TTFont(source, recalcTimestamp=False)
    charmap = {ord(char): name for name, chars in SYMBOLS.items() for char in chars}
    missing = set(charmap.values()) - set(font.getGlyphOrder())
    if missing:
        raise ValueError(f'Unknown Lucide glyph names: {sorted(missing)}')
    options = subset.Options()
    options.layout_features = []
    options.glyph_names = True
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(glyphs=set(charmap.values()))
    subsetter.subset(font)

    order = font.getGlyphOrder()[:]
    for symbol, (slug, drawing) in SPECIMENS.items():
        name = 'specimen-' + slug
        font['glyf'][name] = specimen_glyph(drawing)
        font['hmtx'][name] = (1000, 0)
        order.append(name)
        charmap[ord(symbol)] = name
    # The family mark is a single icon in both localized parent-zone labels.
    font['glyf']['joiner'] = TTGlyphPen(None).glyph()
    font['hmtx']['joiner'] = (0, 0)
    order.append('joiner')
    charmap[0x200d] = 'joiner'
    font.setGlyphOrder(order)
    if 'GSUB' in font:
        del font['GSUB']
    addOpenTypeFeaturesFromString(font, 'feature rlig { sub users-round joiner user-round by users-round; } rlig;')

    tables = []
    for fmt, platform, encoding in [(4, 3, 1), (12, 3, 10), (12, 0, 4)]:
        table = CmapSubtable.newSubtable(fmt)
        table.platformID, table.platEncID, table.language = platform, encoding, 0
        table.cmap = {cp: name for cp, name in charmap.items() if fmt == 12 or cp <= 0xffff}
        tables.append(table)
    # Honor both text and emoji presentation in source strings such as ⚔︎ and ⚔️.
    variants = CmapSubtable.newSubtable(14)
    variants.platformID, variants.platEncID, variants.language = 0, 5, 0xff
    variants.cmap = {}
    variants.uvsDict = {selector: [(cp, None) for cp in sorted(charmap)] for selector in [0xfe0e, 0xfe0f]}
    font['cmap'].tables = tables + [variants]
    dest = Path(__file__).resolve().parents[1] / 'src/appearance/watercolor/symbols'
    for name_id, value in [(1, 'Bio Field Symbols'), (2, 'Regular'), (3, 'BioFieldSymbols-Lucide0468'),
                           (4, 'Bio Field Symbols'), (6, 'BioFieldSymbols'),
                           (13, (dest / 'LICENSE.txt').read_text())]:
        font['name'].setName(value, name_id, 3, 1, 0x409)
    font.flavor = 'woff'
    font.save(dest / 'field-symbols.woff')
    print(f'{len(charmap)} code points, {len(set(charmap.values()))} glyphs')

if __name__ == '__main__':
    build(sys.argv[1])
