// Bio Heroes 生物英雄传 - 卡牌数据 v2
// Updated: 2026-03-16
// Total: 104 cards (40 original + 64 Sprint 18) (4 factions × 10 cards)
// 最小数值变动幅度: 500
// v2 变更: 新增 factionRequirement 字段（阵营标记需求）
// v3 变更: 新增 subType/set/tags 字段 + 胃酸改名为胃 + 噬菌体归virus

const cards = [

  // ============================================================
  // 🌱 自然系 (nature) - 10 张
  // ============================================================

  {
    id: "ant_soldier",
    name: "蚂蚁·微型战士",
    nameEn: "Ant: Micro Warrior",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1500,
    hp: 1000,
    factionRequirement: null,
    skills: [
      {
        name: "信息素召集",
        nameEn: "Pheromone Rally",
        type: "unique",
        description: "出场时，如果手牌中有其他蚂蚁卡，可以免费召唤一张",
        scienceNote: "蚂蚁通过释放信息素建立化学通讯网络，能在几秒内召集大量同伴"
      }
    ],
    scienceCard: "一只蚂蚁能举起自身体重50倍的东西，相当于你举起一辆卡车！全世界蚂蚁的总重量和全人类差不多重。它们还会\"种地\"——切叶蚁会把树叶搬回家种蘑菇吃！",
    evolutionFrom: null,
    evolutionTo: "蚁群·百万军团",
    tags: ["insect", "social"],
  },

  {
    id: "mimosa_timid",
    name: "含羞草·胆小勇士",
    nameEn: "Mimosa: Timid Warrior",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1000,
    hp: 2500,
    factionRequirement: null,
    skills: [
      {
        name: "叶片闭合",
        nameEn: "Leaf Fold",
        type: "unique",
        description: "被攻击时，本次受到的伤害 -50%（每场限触发2次）",
        scienceNote: "含羞草叶片受到触碰时会迅速闭合下垂，这是由叶枕细胞失水引起的防御反应"
      }
    ],
    scienceCard: "含羞草一碰就会\"害羞\"地把叶子合起来！其实它不是害羞，而是在装死——让想吃它的虫子以为它枯萎了。更神奇的是，如果你反复碰它，它会\"学会\"不再合拢，好像知道你不是真正的危险！",
    evolutionFrom: null,
    evolutionTo: "捕蝇草·猎杀陷阱",
    tags: [],
  },

  {
    id: "bee_worker",
    name: "蜜蜂·勤劳酿造师",
    nameEn: "Bee: Diligent Brewer",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 2000,
    hp: 1500,
    factionRequirement: null,
    skills: [
      {
        name: "蜂毒尾刺",
        nameEn: "Venom Sting",
        type: "unique",
        description: "攻击使目标中毒1回合（每回合-500HP），自身-500HP",
        scienceNote: "蜜蜂的蜂刺有倒钩，蜇人后刺和毒囊会留在对方体内持续释放毒素，但蜜蜂自己也会因内脏拉出而死亡"
      }
    ],
    scienceCard: "蜜蜂蜇人后自己也会死，所以它们只有在保护蜂巢时才会蜇人——这是用生命在战斗！一只蜜蜂一辈子只能酿一茶匙蜂蜜，但一个蜂群一年能酿30公斤。它们还会跳\"8字舞\"告诉同伴花在哪里！",
    evolutionFrom: null,
    evolutionTo: "蜂群·万刺风暴",
    tags: ["insect", "pollinator"],
  },

  {
    id: "jellyfish_stealth",
    name: "水母·透明刺客",
    nameEn: "Jellyfish: Transparent Assassin",
    type: "character",
    faction: "nature",
    subType: "invertebrate_other",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2000,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "触手毒刺",
        nameEn: "Tentacle Venom",
        type: "unique",
        description: "攻击使目标中毒：每回合-500HP，持续2回合",
        scienceNote: "箱形水母的触手含有数十亿个刺细胞，接触猎物后会以700纳秒的速度射出毒针，是自然界最快的细胞反应之一"
      }
    ],
    scienceCard: "水母没有大脑、没有心脏、没有骨头，身体95%都是水！但有些水母的毒液超级厉害，箱形水母是世界上最毒的动物之一。还有一种叫\"灯塔水母\"的小家伙，能把自己变回婴儿重新长大，理论上可以永生！",
    evolutionFrom: null,
    evolutionTo: "箱形水母·致命蓝焰",
    tags: ["cnidarian", "venomous", "marine"],
  },

  {
    id: "sunflower_charger",
    name: "向日葵·阳光充能站",
    nameEn: "Sunflower: Solar Charger",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1000,
    hp: 4000,
    factionRequirement: null,
    skills: [
      {
        name: "光合补给",
        nameEn: "Photosynthesis Supply",
        type: "unique",
        description: "每回合开始时，为己方回复 1 点能量",
        scienceNote: "向日葵通过光合作用将阳光转化为化学能，是自然界最高效的能量转换者之一"
      }
    ],
    scienceCard: "向日葵会追着太阳转，是为了让叶子和花盘尽可能多地接收阳光——这就是光合作用：植物用阳光+水+空气里的二氧化碳，造出糖和氧气。地球上几乎所有生命的能量，都是从植物的这一步开始的！（附加趣事：向日葵的种子排列符合斐波那契数列，大自然也懂数学！）",
    evolutionFrom: null,
    evolutionTo: "世界树·生命之源",
    tags: [],
  },

  {
    id: "electric_eel_battery",
    name: "电鳗·活体电池",
    nameEn: "Electric Eel: Living Battery",
    type: "character",
    faction: "nature",
    subType: "fish",
    set: "BASE",
    cost: 2,
    rarity: "SR",
    atk: 3000,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "放电打击",
        nameEn: "Discharge Strike",
        type: "unique",
        description: "攻击后，对相邻一张敌方卡造成 1000 点伤害",
        scienceNote: "电鳗能释放高达860伏特的电击，足以击晕水中附近的多个猎物"
      }
    ],
    scienceCard: "电鳗其实不是鳗鱼，而是一种南美洲的裸背电鱼！它的身体80%都是发电器官，就像一节超级大电池。它在浑浊的亚马逊河里靠放电来探路和捕猎。",
    evolutionFrom: null,
    evolutionTo: "电鳗·雷霆之王",
    tags: ["fish", "electric", "freshwater"],
  },

  {
    id: "cheetah_sprinter",
    name: "猎豹·闪电猎手",
    nameEn: "Cheetah: Lightning Hunter",
    type: "character",
    faction: "nature",
    subType: "mammal",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 5000,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "迅击",
        nameEn: "Swift Attack",
        type: "generic",
        description: "出场当回合可攻击（无召唤疲劳）",
        scienceNote: "猎豹是陆地最快动物，从静止到时速100公里只需3秒"
      },
      {
        name: "极速冲刺",
        nameEn: "Hyperspeed Dash",
        type: "unique",
        description: "首次攻击伤害 ×1.5，之后每回合 ATK -500（最低降至 2000）",
        scienceNote: "猎豹只能维持约30秒的高速奔跑，之后体温过高必须停下休息"
      }
    ],
    scienceCard: "猎豹是地球上跑得最快的动物，3秒就能加速到时速100公里，比大部分跑车还快！但它有个弱点：跑太快身体会过热，所以它必须在30秒内抓到猎物，否则就只能放弃。猎豹跑步时尾巴像方向盘一样帮它转弯！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["mammal", "predator"],
  },

  {
    id: "venus_flytrap",
    name: "捕蝇草·猎杀陷阱",
    nameEn: "Venus Flytrap: Kill Trap",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 3500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "夹击陷阱",
        nameEn: "Snap Trap",
        type: "unique",
        description: "出场时消灭一张敌方 cost≤1 的昆虫/蛛形卡；无合法目标时改为对 cost 最低的敌方卡造成 1500 伤害",
        scienceNote: "捕蝇草的叶片在0.1秒内合拢，主动捕食小昆虫来补充氮元素——因为它生长在贫瘠沼泽地"
      }
    ],
    scienceCard: "捕蝇草是会\"吃肉\"的植物！它的叶子像长满牙齿的大嘴巴，虫子碰到里面的小毛毛两次，'啪'地合上！它生长在贫瘠的沼泽地，土壤缺氮和磷，所以通过捕食昆虫来补充营养——这就是为什么它出场时能吞掉小虫子！",
    evolutionFrom: "含羞草·胆小勇士",
    evolutionTo: null,
    tags: ["carnivorous", "carnivorous_plant"],
  },

  {
    id: "orca_alpha",
    name: "虎鲸·深海霸主",
    nameEn: "Orca: Apex of the Abyss",
    type: "character",
    faction: "nature",
    subType: "mammal",
    set: "BASE",
    cost: 7,
    rarity: "SSR",
    atk: 8500,
    hp: 9500,
    factionRequirement: {
      faction: "nature",
      count: 2,
      type: "check",
      scienceNote: "顶级掠食者需要完整食物链支撑"
    },
    skills: [
      {
        name: "协同猎杀",
        nameEn: "Coordinated Hunt",
        type: "unique",
        description: "攻击时，场上每有一个其他自然系卡牌，本次攻击额外 +1500 ATK",
        scienceNote: "虎鲸家族成员协同围猎，使用旋转鱼饵球等复杂战术合作捕食"
      },
      {
        name: "破浪冲击",
        nameEn: "Wave Wash",
        type: "unique",
        description: "出场时，对对方 HP 最低的一张卡造成 3000 点伤害",
        scienceNote: "虎鲸会制造浪涌把浮冰上的海豹冲入水中，是罕见的工具性捕猎智慧"
      }
    ],
    scienceCard: "虎鲸其实是海豚科中体型最大的成员，不是鲸！它们的大脑非常发达，不同家族有自己独特的\"方言\"。虎鲸是母系社会，妈妈会带着孩子一辈子。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["mammal", "predator", "marine"],
  },

  {
    id: "blue_whale_titan",
    name: "蓝鲸·深海巨灵",
    nameEn: "Blue Whale: Abyssal Titan",
    type: "character",
    faction: "nature",
    subType: "mammal",
    set: "BASE",
    cost: 8,
    rarity: "SSR",
    atk: 6000,
    hp: 12000,
    factionRequirement: {
      faction: "nature",
      count: 3,
      type: "check",
      scienceNote: "地球最大生物需要丰富的海洋生态系统支撑"
    },
    skills: [
      {
        name: "声纳震荡",
        nameEn: "Sonar Shockwave",
        type: "unique",
        description: "出场时对所有敌方卡牌造成 3000 点伤害",
        scienceNote: "蓝鲸的叫声可达188分贝，能传播上千公里"
      },
      {
        name: "守护",
        nameEn: "Guard",
        type: "generic",
        description: "在场时对手只能攻击该卡",
        scienceNote: "蓝鲸是地球上最大的动物，几乎没有天敌"
      }
    ],
    scienceCard: "蓝鲸是地球有史以来最大的动物——比最大的恐龙还大！它的叫声可达188分贝，能传播上千公里，是动物界最响亮的声音——这就是'声纳震荡'的来源！蓝鲸深潜时心跳能降到每分钟只有2次，节省氧气在水下待更长时间。最不可思议的是：这么大的动物，吃的却是海里最小的磷虾——一天要吃4吨！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["mammal", "marine", "filter_feeder"],
  },

  // ============================================================
  // 🧬 人体系 (body) - 10 张
  // ============================================================

  {
    id: "platelet_guardian",
    name: "血小板·伤口小卫士",
    nameEn: "Platelet: Wound Guardian",
    type: "character",
    faction: "body",
    subType: "circulatory",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "凝血屏障",
        nameEn: "Clotting Shield",
        type: "unique",
        description: "出场给一张友方卡加1500点护盾",
        scienceNote: "血小板在伤口处聚集形成血栓，配合纤维蛋白构建\"止血网\"，是人体受伤后第一道修复防线"
      }
    ],
    scienceCard: "血小板其实不是完整的细胞，而是骨髓里的巨核细胞碎裂出来的小碎片！虽然个头最小，但没有它们你流血就停不下来。它们会成群结队地冲到伤口，手拉手堵住破洞，就像一群小工人在修水管！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "red_blood_cell",
    name: "红细胞·氧气快递员",
    nameEn: "Red Blood Cell: Oxygen Courier",
    type: "character",
    faction: "body",
    subType: "circulatory",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1000,
    hp: 2500,
    factionRequirement: null,
    skills: [
      {
        name: "氧气输送",
        nameEn: "Oxygen Delivery",
        type: "unique",
        description: "出场时，为一张友方卡回复 1000 HP",
        scienceNote: "红细胞通过血红蛋白携带氧气，每天在全身血管中循环约1500次"
      }
    ],
    scienceCard: "你的身体里有大约25万亿个红细胞！它们长得像中间凹下去的小圆饼，没有细胞核，这样就能装更多氧气。每秒钟你的骨髓会制造大约200万个新的红细胞。",
    evolutionFrom: null,
    evolutionTo: "血红蛋白·超级载体",
    tags: [],
  },

  {
    id: "stomach_acid",
    name: "胃·消化熔炉",
    nameEn: "Stomach: Digestive Furnace",
    type: "character",
    faction: "body",
    subType: "digestive",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 3000,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "强酸腐蚀",
        nameEn: "Acid Corrosion",
        type: "unique",
        description: "对病原系卡牌伤害 +50%",
        scienceNote: "胃酸pH值约1.5-3.5，强度接近盐酸，能溶解大部分进入体内的细菌和病原体"
      }
    ],
    scienceCard: "你的胃里装着超级强酸，酸到可以溶解金属！那为什么胃不会把自己消化掉呢？因为胃壁有一层厚厚的黏液保护层，而且胃壁细胞每3-4天就全部更新一次，比你换衣服还勤快！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "white_blood_cell",
    name: "白细胞·免疫尖兵",
    nameEn: "White Blood Cell: Immune Vanguard",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 2,
    rarity: "SR",
    atk: 3000,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "吞噬攻击",
        nameEn: "Phagocytosis",
        type: "unique",
        description: "击杀病原系卡牌时，ATK 永久 +500",
        scienceNote: "中性粒细胞能直接吞噬入侵的细菌，一个白细胞可以吃掉5-20个细菌"
      }
    ],
    scienceCard: "白细胞是你身体里的\"警察\"和\"士兵\"！当你受伤发炎、伤口变红变肿的时候，其实就是大量白细胞赶到现场在打仗。它们能穿过血管壁，跑到需要的地方去消灭坏蛋。",
    evolutionFrom: null,
    evolutionTo: "巨噬细胞·终极吞噬者",
    tags: ["immune"],
  },

  {
    id: "skin_barrier",
    name: "皮肤·第一道防线",
    nameEn: "Skin: First Line of Defense",
    type: "character",
    faction: "body",
    subType: "integument",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 1500,
    hp: 5000,
    factionRequirement: null,
    skills: [
      {
        name: "守护",
        nameEn: "Guard",
        type: "generic",
        description: "在场时对手只能攻击该卡",
        scienceNote: "皮肤是人体最大的器官，构成抵御外界病原体的第一道物理屏障"
      }
    ],
    scienceCard: "皮肤是你身体最大的器官，也是免疫系统的第一道防线——像城墙一样把细菌和病毒挡在外面！只有皮肤破损（伤口）时，病原体才有机会进入身体。皮肤每27天全部换新一次，你一辈子大约会掉40公斤的死皮。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "neuron_messenger",
    name: "神经元·闪电信使",
    nameEn: "Neuron: Lightning Messenger",
    type: "character",
    faction: "body",
    subType: "nervous",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 4000,
    hp: 3500,
    factionRequirement: null,
    skills: [
      {
        name: "突触传递",
        nameEn: "Synaptic Relay",
        type: "unique",
        description: "攻击后，随机一张友方卡获得\"迅击\"效果（下回合可立即行动）",
        scienceNote: "神经元通过突触释放神经递质传递信号，信号传导速度可达每秒120米"
      }
    ],
    scienceCard: "你的大脑里有大约860亿个神经元，比银河系的星星还多！每个神经元可以和一万个其他神经元连接，它们之间传递消息的速度比眨眼还快。你现在能看懂这段话，就是因为亿万个神经元正在疯狂\"打电话\"！",
    evolutionFrom: null,
    evolutionTo: "大脑皮层·意识之海",
    tags: [],
  },

  {
    id: "antibody_missile",
    name: "抗体·精确制导弹",
    nameEn: "Antibody: Guided Missile",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 4500,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "锁定标记",
        nameEn: "Target Lock",
        type: "unique",
        description: "出场时选定一张敌方卡牌，所有友方卡攻击该卡时伤害 +50%",
        scienceNote: "抗体与抗原精确结合，像给病原体贴上\"消灭我\"的标签，引导免疫细胞集中攻击"
      }
    ],
    scienceCard: "抗体就像你免疫系统的\"导弹\"！每种抗体只能对付一种敌人，形状刚好像钥匙配锁一样。你的身体能造出超过10亿种不同的抗体，几乎能对付任何入侵者。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune"],
  },

  {
    id: "lung_engine",
    name: "肺·呼吸引擎",
    nameEn: "Lung: Breathing Engine",
    type: "character",
    faction: "body",
    subType: "respiratory",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 2000,
    hp: 5500,
    factionRequirement: null,
    skills: [
      {
        name: "深呼吸",
        nameEn: "Deep Breath",
        type: "unique",
        description: "每回合为所有友方人体系卡牌回复 500 HP",
        scienceNote: "肺部有约3亿个肺泡，展开总面积相当于一个网球场，每天交换约1万升空气"
      }
    ],
    scienceCard: "你的两个肺不一样大——左肺比右肺小一点，因为要给心脏留位置！肺里面有3亿个小气球叫\"肺泡\"，如果全部展开铺平，面积比一个网球场还大。你每天呼吸大约2万次！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "skeleton_frame",
    name: "骨骼·钢铁支架",
    nameEn: "Skeleton: Steel Frame",
    type: "character",
    faction: "body",
    subType: "skeletal",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 1500,
    hp: 7000,
    factionRequirement: null,
    skills: [
      {
        name: "守护",
        nameEn: "Guard",
        type: "generic",
        description: "在场时对手只能攻击该卡",
        scienceNote: "骨骼系统保护内脏器官免受外部冲击"
      },
      {
        name: "骨髓造血",
        nameEn: "Marrow Hematopoiesis",
        type: "unique",
        description: "每回合结束时，召唤一张随机的1费人体系卡牌（红细胞或血小板）",
        scienceNote: "骨骼内部的红骨髓是造血干细胞的家，每天生产约2000亿个血液细胞"
      }
    ],
    scienceCard: "你出生时有300多块骨头，但长大后只剩206块，因为很多小骨头长着长着就合并了！骨头看起来硬邦邦的，但里面其实是活的——骨髓每天都在造血。人的大腿骨比同样粗细的钢筋还结实！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "heart_engine",
    name: "心脏·永动引擎",
    nameEn: "Heart: Perpetual Engine",
    type: "character",
    faction: "body",
    subType: "circulatory",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 3000,
    hp: 8000,
    factionRequirement: {
      faction: "body",
      count: 2,
      type: "check",
      scienceNote: "心脏需要其他器官和细胞协同才能发挥作用"
    },
    skills: [
      {
        name: "心跳脉冲",
        nameEn: "Heartbeat Pulse",
        type: "unique",
        description: "每回合为所有友方卡回复 1000 HP",
        scienceNote: "心脏平均每天跳动10万次，一生泵送约2亿升血液"
      },
      {
        name: "生命核心",
        nameEn: "Core of Life",
        type: "unique",
        description: "该卡被击杀时，所有友方人体系卡牌 ATK 和 HP -50%（失去心脏）",
        scienceNote: "心脏是人体唯一终生不休息的器官，一旦停止跳动则全身器官迅速衰竭"
      }
    ],
    scienceCard: "你的心脏从妈妈肚子里就开始跳了，到现在一秒都没停过！它每天跳10万次，一辈子能跳25亿次。心脏泵出的血液如果接成一条线，能绕地球两圈半！而且心脏有自己的\"发电站\"，就算脱离身体也能继续跳一小会儿。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  // ============================================================
  // 🦠 病原系 (pathogen) - 10 张
  // ============================================================

  {
    id: "flu_virus",
    name: "流感病毒·变异入侵者",
    nameEn: "Influenza: Mutation Invader",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 2000,
    hp: 1500,
    factionRequirement: null,
    skills: [
      {
        name: "快速变异",
        nameEn: "Rapid Mutation",
        type: "unique",
        description: "每回合开始时，随机获得 +500 ATK 或 +500 HP",
        scienceNote: "流感病毒变异速度极快，表面蛋白不断改变，所以每年的流感疫苗都不一样"
      }
    ],
    scienceCard: "流感病毒特别\"狡猾\"，它的外壳蛋白质一直在变化，就像不断换衣服的小偷，让你的免疫系统认不出它。这就是为什么你打了流感疫苗，第二年可能还会感冒！",
    evolutionFrom: null,
    evolutionTo: "H5N1·超级毒株",
    tags: ["RNA_virus", "vaccine_preventable"],
  },

  {
    id: "cavity_bacteria",
    name: "蛀牙菌·甜蜜破坏王",
    nameEn: "Cavity Bacteria: Sweet Destroyer",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 2000,
    hp: 1500,
    factionRequirement: null,
    skills: [
      {
        name: "酸蚀瓦解",
        nameEn: "Acid Erosion",
        type: "unique",
        description: "攻击人体系卡牌时，对方永久 -500 HP",
        scienceNote: "变异链球菌将食物中的糖转化为酸，持续侵蚀牙齿的珐琅质"
      }
    ],
    scienceCard: "蛀牙菌最爱吃糖！它们住在你的牙齿上，吃完糖后会\"吐酸水\"，把坚硬的牙齿慢慢溶化出洞来。所以吃完甜食一定要刷牙，不然就是在请蛀牙菌吃大餐！",
    evolutionFrom: null,
    evolutionTo: "牙周病菌·骨骼侵蚀者",
    tags: [],
  },

  {
    id: "rabies_virus",
    name: "狂犬病毒·神经入侵者",
    nameEn: "Rabies: Neural Invader",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 2,
    rarity: "SR",
    atk: 3500,
    hp: 1500,
    factionRequirement: null,
    skills: [
      {
        name: "神经劫持",
        nameEn: "Neural Hijack",
        type: "unique",
        description: "攻击时劫持目标神经，使其 ATK -1000，持续 2 回合",
        scienceNote: "狂犬病毒沿着外周神经逆向传播到大脑，劫持神经系统改变宿主行为——游戏里化作攻击时削弱对手"
      }
    ],
    scienceCard: "狂犬病毒会沿着神经\"爬\"到大脑，让被感染的动物变得暴躁爱咬人，这样病毒就能通过唾液传给下一个受害者。感染后如果不及时打疫苗，致死率几乎100%！好在现在有疫苗可以预防。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus", "zoonotic"],
  },

  {
    id: "ecoli_thug",
    name: "大肠杆菌·肠道暴徒",
    nameEn: "E. Coli: Gut Thug",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2500,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "疯狂分裂",
        nameEn: "Rapid Fission",
        type: "unique",
        description: "每回合结束50%概率召唤1张1000/500分裂体",
        scienceNote: "大肠杆菌在适宜条件下每20分钟分裂一次，8小时后可繁殖到1700万个"
      }
    ],
    scienceCard: "大肠杆菌其实大部分是好的！你的肠子里住着几万亿个，帮你消化食物和制造维生素K。但有少数坏的品种跑到不该去的地方就会让你拉肚子。一个细菌20分钟就能变成两个，一天就能变出几十亿个！",
    evolutionFrom: null,
    evolutionTo: "超级细菌·耐药终结者",
    tags: [],
  },

  {
    id: "tapeworm_lurker",
    name: "绦虫·寄生潜伏者",
    nameEn: "Tapeworm: Parasitic Lurker",
    type: "character",
    faction: "pathogen",
    subType: "parasite",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2000,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "吸取养分",
        nameEn: "Nutrient Drain",
        type: "unique",
        description: "每回合从对方主人处偷取 500 生命值加到自身HP上",
        scienceNote: "绦虫寄生在宿主肠道内，完全通过体表吸收宿主已消化的营养"
      }
    ],
    scienceCard: "绦虫是世界上最长的寄生虫，最长能到20米——比一辆公交车还长！它没有嘴巴也没有胃，全靠身体表面\"偷吃\"你已经消化好的食物。它的头上有钩子和吸盘，牢牢勾住你的肠壁，很难弄掉。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["flatworm"],
  },

  {
    id: "bacteriophage_killer",
    name: "噬菌体·细菌杀手",
    nameEn: "Bacteriophage: Bacteria Killer",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 4500,
    hp: 2500,
    factionRequirement: null,
    skills: [
      {
        name: "注入劫持",
        nameEn: "Injection Hijack",
        type: "unique",
        description: "击杀对方卡牌时，召唤一张 1000/1000 的\"噬菌体副本\"",
        scienceNote: "噬菌体侵入细菌后劫持其复制机器大量复制自己，一个细菌可以释放出200个新噬菌体"
      }
    ],
    scienceCard: "噬菌体是专门吃细菌的病毒！它长得像一个登月飞船，有头部、尾巴和脚。它会把脚插进细菌身体里，把自己的基因注射进去，然后细菌就变成了噬菌体工厂，最后\"砰\"一声炸开，放出几百个新的噬菌体宝宝！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["bacteriophage"],
  },

  {
    id: "plasmodium_parasite",
    name: "疟原虫·热血寄生王",
    nameEn: "Plasmodium: Blood Parasite King",
    type: "character",
    faction: "pathogen",
    subType: "parasite",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 4000,
    hp: 3500,
    factionRequirement: null,
    skills: [
      {
        name: "寄生入侵",
        nameEn: "Parasitic Invasion",
        type: "unique",
        description: "击杀人体系卡牌时，回复自身全部 HP",
        scienceNote: "疟原虫入侵红细胞后大量繁殖，吃光营养后破壁而出再入侵新的红细胞"
      }
    ],
    scienceCard: "疟原虫是通过蚊子叮咬传播的小寄生虫，它会钻进你的红细胞里\"安家\"，吃掉红细胞的营养，然后像小炸弹一样让红细胞爆炸，跑出来再入侵新的红细胞。疟疾在人类历史上杀死的人比任何战争都多！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["protist"],
  },

  {
    id: "botulinum_chef",
    name: "肉毒杆菌·致命厨师",
    nameEn: "Botulinum: Deadly Chef",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 5500,
    hp: 2000,
    factionRequirement: null,
    skills: [
      {
        name: "神经毒素",
        nameEn: "Neurotoxin",
        type: "unique",
        description: "攻击后，目标下回合无法攻击（麻痹1回合）",
        scienceNote: "肉毒毒素是已知最强的生物毒素，通过阻断神经信号导致肌肉麻痹"
      }
    ],
    scienceCard: "肉毒毒素阻断神经末梢释放信号，让肌肉接收不到'收缩'的指令，所以会麻痹！它是世界上最毒的东西——比眼镜蛇毒强一百万倍。但科学家把它变成了美容神器：微量注射能让皱纹的肌肉'安静'下来，这就是肉毒素（Botox）！同一种东西，用多了是毒药，用少了是药物。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["toxin"],
  },

  {
    id: "hiv_hunter",
    name: "艾滋病毒·免疫猎手",
    nameEn: "HIV: Immune Hunter",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 4,
    rarity: "SSR",
    atk: 5000,
    hp: 4000,
    factionRequirement: {
      faction: "body",
      count: 1,
      type: "consume",
      scienceNote: "HIV需要劫持辅助T细胞才能复制，消灭一个人体细胞"
    },
    skills: [
      {
        name: "免疫瓦解",
        nameEn: "Immune Collapse",
        type: "unique",
        description: "在场时，对方人体系卡牌 ATK 和 HP 各 -20%",
        scienceNote: "HIV攻击辅助T细胞，逐步摧毁免疫系统"
      },
      {
        name: "逆转录潜伏",
        nameEn: "Retroviral Latency",
        type: "unique",
        description: "被击杀时，50%概率以 2000/1500 的状态复活一次",
        scienceNote: "HIV的逆转录酶将RNA转为DNA整合进宿主基因组，极难被彻底清除"
      }
    ],
    scienceCard: "艾滋病毒专门攻击保护你的白细胞——就像小偷专门打警察！它会把自己的基因偷偷塞进白细胞的DNA里，藏起来很久都发现不了。现在虽然还没有疫苗能完全消灭它，但药物已经能让感染者像健康人一样生活。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["retrovirus"],
  },

  {
    id: "covid_invader",
    name: "新冠病毒·全球入侵者",
    nameEn: "COVID-19: Global Invader",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 4000,
    hp: 5000,
    factionRequirement: {
      faction: "body",
      count: 2,
      type: "consume",
      scienceNote: "SARS-CoV-2需要劫持大量宿主细胞来复制和传播"
    },
    skills: [
      {
        name: "刺突蛋白",
        nameEn: "Spike Protein",
        type: "unique",
        description: "攻击人体系卡牌时，无视护盾直接扣HP",
        scienceNote: "SARS-CoV-2通过刺突蛋白与人体ACE2受体结合入侵细胞"
      },
      {
        name: "超级传播",
        nameEn: "Super Spread",
        type: "unique",
        description: "击杀对方卡牌时，对相邻两张卡各造成 1500 伤害",
        scienceNote: "新冠病毒传播力极强，单个感染者平均传染3-5人"
      }
    ],
    scienceCard: "新冠病毒表面有很多像皇冠一样的凸起，所以叫\"冠状病毒\"。它用这些凸起当\"钥匙\"，打开人体细胞的\"门锁\"钻进去。科学家用创纪录的速度研制出了mRNA疫苗来对付它。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus", "coronavirus"],
  },

  // ============================================================
  // ⚗️ 科技系 (tech) - 10 张
  // ============================================================

  {
    id: "bandaid_helper",
    name: "创可贴·急救小帮手",
    nameEn: "Band-Aid: First Aid Helper",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "紧急包扎",
        nameEn: "Emergency Bandage",
        type: "unique",
        description: "出场时为一名队友回复最多1500点生命，并给予500点护盾。",
        scienceNote: "创可贴通过隔绝外界细菌、保持伤口湿润来加速愈合"
      }
    ],
    scienceCard: "创可贴是1920年厄尔·迪克森发明的，因为他太太总是在厨房切菜切到手！他把纱布粘在胶带上，这样她一个人也能贴。后来强生公司把它变成了全世界最常见的急救用品。",
    evolutionFrom: null,
    evolutionTo: "青霉素·抗菌先驱",
    tags: [],
  },

  {
    id: "thermometer_alarm",
    name: "体温计·发烧警报器",
    nameEn: "Thermometer: Fever Alarm",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "体温监测",
        nameEn: "Temperature Monitor",
        type: "unique",
        description: "出场揭示对方最贵手牌；清除敌方一个增益/免疫/护盾",
        scienceNote: "体温计检测体温异常来发现感染——任何躲在护盾/免疫后的敌人都会被揭穿"
      }
    ],
    scienceCard: "最早的体温计是伽利略发明的，有一米多长！你发烧时体温升高，其实是身体在\"开暖气\"对抗病菌——因为大部分细菌在高温下会变弱。所以适度发烧是你的免疫系统在努力工作！体温计帮医生发现你有没有发烧——就像帮你看到对手最危险的底牌！",
    evolutionFrom: null,
    evolutionTo: "MRI·全身透视仪",
    tags: [],
  },

  {
    id: "stethoscope_listener",
    name: "听诊器·心声聆听者",
    nameEn: "Stethoscope: Heart Listener",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "诊断分析",
        nameEn: "Diagnostic Analysis",
        type: "unique",
        description: "出场：循环/呼吸卡+1000HP+500ATK，无则友方回血",
        scienceNote: "听诊器通过放大心肺肠声音诊断疾病——检测异常才能对症增强"
      }
    ],
    scienceCard: "听诊器是因为一个尴尬的故事发明的！医生雷奈克需要听一位女病人的心跳，但直接把耳朵贴上去太不礼貌了，于是他卷了一筒纸当\"传声筒\"，发现效果特别好！听诊器能听到心跳、呼吸和肠道蠕动声——医生通过这些声音判断你的身体状况，就像给身体做'声音体检'！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "xray_vision",
    name: "X光·骨骼透视眼",
    nameEn: "X-Ray: Bone Vision",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1500,
    hp: 3500,
    factionRequirement: null,
    skills: [
      {
        name: "透视扫描",
        nameEn: "Penetrating Scan",
        type: "unique",
        description: "出场揭示对方2张手牌，对所有敌方守护卡造成2000伤害",
        scienceNote: "X射线能穿透软组织但被骨骼阻挡，让医生看穿身体内部——也能看穿守护卡的弱点"
      }
    ],
    scienceCard: "X光是1895年伦琴意外发现的神秘射线！它能穿透皮肤和肌肉，清楚显示骨头和硬组织——这就是为什么X光能看穿对方的防线，找到守护卡的弱点！伦琴因此获得了第一届诺贝尔物理学奖。",
    evolutionFrom: "体温计·发烧警报器",
    evolutionTo: null,
    tags: [],
  },

  {
    id: "microscope_eye",
    name: "显微镜·微观之眼",
    nameEn: "Microscope: Micro Eye",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1000,
    hp: 4500,
    factionRequirement: null,
    skills: [
      {
        name: "微观洞察",
        nameEn: "Micro Insight",
        type: "unique",
        description: "出场揭示对方手牌，对所有敌方微生物卡造成1500伤害",
        scienceNote: "显微镜让人类第一次看到了微生物的世界——发现微生物才能精准打击"
      }
    ],
    scienceCard: "第一个用显微镜看到细菌的人叫列文虎克，他是一个荷兰的布料商人！他自己磨镜片做了几百台显微镜，发现水滴里竟然住着无数\"小动物\"。没有显微镜，我们根本不知道世界上还有细菌和病毒！列文虎克第一次在显微镜下看到细菌时，整个世界都被打开了——知道敌人长什么样，才能更好地对付它！",
    evolutionFrom: null,
    evolutionTo: "电子显微镜·纳米之眼",
    tags: [],
  },

  {
    id: "anesthesia_fog",
    name: "麻醉剂·沉睡之雾",
    nameEn: "Anesthesia: Sleep Fog",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 2,
    rarity: "SR",
    atk: 2000,
    hp: 3500,
    factionRequirement: null,
    skills: [
      {
        name: "全身麻醉",
        nameEn: "General Anesthesia",
        type: "unique",
        description: "出场时，使对方一张卡牌\"沉睡\"2回合（无法攻击和使用技能）",
        scienceNote: "全身麻醉药通过抑制中枢神经系统让患者失去意识和痛觉"
      }
    ],
    scienceCard: "在麻醉药发明之前，做手术就像酷刑！1846年一个牙医用乙醚让病人睡着后拔了牙，全场震惊——从此手术再也不用\"硬扛\"了。到今天科学家还没完全搞清楚麻醉药为什么能让人失去意识！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "penicillin_pioneer",
    name: "青霉素·抗菌先驱",
    nameEn: "Penicillin: Antibacterial Pioneer",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 4000,
    hp: 3500,
    factionRequirement: null,
    skills: [
      {
        name: "抗菌光环",
        nameEn: "Antibacterial Aura",
        type: "unique",
        description: "在场时，所有友方卡受到病原系卡牌的伤害 -30%",
        scienceNote: "青霉素通过破坏细菌的细胞壁来杀灭细菌，是人类第一种广泛使用的抗生素"
      }
    ],
    scienceCard: "青霉素是弗莱明在1928年\"不小心\"发现的！他度假回来发现实验皿上长了一块霉菌，霉菌周围的细菌全死了。这个\"偷懒\"的发现后来拯救了几亿人的生命！",
    evolutionFrom: "创可贴·急救小帮手",
    evolutionTo: "抗生素注射器·终极武器",
    tags: ["antibiotic"],
  },

  {
    id: "vaccine_trainer",
    name: "疫苗·免疫训练营",
    nameEn: "Vaccine: Immune Training Camp",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 2500,
    hp: 6500,
    factionRequirement: null,
    skills: [
      {
        name: "免疫记忆",
        nameEn: "Immune Memory",
        type: "unique",
        description: "在场时，所有友方人体系卡牌获得\"被击杀后以50% HP复活一次\"效果",
        scienceNote: "疫苗训练免疫系统产生记忆细胞，下次遇到病原体时能快速响应"
      }
    ],
    scienceCard: "疫苗就像给你的免疫系统请了一个\"陪练\"！它把弱化的病菌送进你身体，让白细胞练习打仗。天花曾经杀死了几亿人，但因为疫苗，它成了人类消灭的第一种传染病！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["preventive"],
  },

  {
    id: "scalpel_blade",
    name: "手术刀·精准之刃",
    nameEn: "Scalpel: Precision Blade",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 5500,
    hp: 3000,
    factionRequirement: null,
    skills: [
      {
        name: "精准切除",
        nameEn: "Precision Excision",
        type: "unique",
        description: "可以选择攻击对方任意一张卡（无视守护）",
        scienceNote: "现代手术刀配合无菌技术，能精准切除病变组织"
      },
      {
        name: "无菌操作",
        nameEn: "Sterile Procedure",
        type: "unique",
        description: "攻击病原系卡牌时伤害 +50%",
        scienceNote: "李斯特发明无菌手术后，手术致死率从近50%降到不足1%"
      }
    ],
    scienceCard: "古代的\"手术\"超级可怕，没有麻药也没有消毒！最快的医生能在28秒内截掉一条腿。直到李斯特医生发明了无菌手术，手术才变得安全。现在最厉害的手术刀是激光刀，切口比头发丝还细！",
    evolutionFrom: null,
    evolutionTo: "达芬奇机器人·全自动手术台",
    tags: [],
  },

  {
    id: "antibiotic_ultimate",
    name: "抗生素注射器·终极武器",
    nameEn: "Antibiotic Syringe: Ultimate Weapon",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 6000,
    hp: 5000,
    factionRequirement: {
      faction: "pathogen",
      count: 2,
      type: "consume",
      scienceNote: "抗生素的使命就是消灭病原体，需要有目标才能发挥作用"
    },
    skills: [
      {
        name: "广谱歼灭",
        nameEn: "Broad Spectrum Annihilation",
        type: "unique",
        description: "对病原系卡牌伤害 ×2",
        scienceNote: "广谱抗生素能杀灭多种细菌"
      },
      {
        name: "耐药危机",
        nameEn: "Resistance Crisis",
        type: "unique",
        description: "每使用一回合，自身 ATK -1000（最低 2000）（代表耐药性上升）",
        scienceNote: "过度使用抗生素导致耐药菌出现，是21世纪最严峻的公共卫生危机之一"
      }
    ],
    scienceCard: "抗生素曾经是人类最强大的武器——一针下去细菌全军覆没！但因为太多人乱用抗生素，有些细菌\"学会了\"抵抗，变成了\"超级细菌\"。所以医生总是说\"不要随便吃抗生素\"，就是为了不让细菌变得更强！",
    evolutionFrom: "青霉素·抗菌先驱",
    evolutionTo: null,
    tags: ["antibiotic"],
  },

  // ============================================================
  // 🌱 自然系新卡 (Sprint 18) - 16 张
  // ============================================================

  {
    id: "moss_pioneer",
    name: "苔藓·绿色先锋",
    nameEn: "Moss: Green Pioneer",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 0,
    rarity: "R",
    atk: 500,
    hp: 1000,
    factionRequirement: null,
    skills: [
          {
                "name": "孢子散播",
                "nameEn": "Spore Spread",
                "type": "unique",
                "description": "死亡时为己方主人恢复 500 HP",
                "scienceNote": "苔藓通过孢子繁殖，死后释放孢子继续传播生命"
          }
    ],
    scienceCard: "苔藓是最早登上陆地的植物之一，已经存在了4亿多年！它们没有根，通过全身吸收水分，是生态系统的拓荒者。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["bryophyte", "terrestrial", "ancient"],
  },

  {
    id: "amoeba_shapeshifter",
    name: "变形虫·千面伪装者",
    nameEn: "Amoeba: Shapeshifter",
    type: "character",
    faction: "nature",
    subType: "microbe",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1500,
    hp: 1500,
    factionRequirement: null,
    skills: [
          {
                "name": "伪足变形",
                "nameEn": "Pseudopod Morph",
                "type": "unique",
                "description": "受到攻击时，30% 概率闪避",
                "scienceNote": "变形虫通过伸出伪足不断改变形状，让捕食者难以捕捉"
          }
    ],
    scienceCard: "变形虫没有固定形状，靠伸出'伪足'来移动和捕食。它把食物整个包裹住再消化，就像一个会变形的小气球！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["protist","unicellular"],
  },

  {
    id: "spider_trapper",
    name: "蜘蛛·织网猎手",
    nameEn: "Spider: Web Trapper",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 2000,
    hp: 1500,
    factionRequirement: null,
    skills: [
          {
                "name": "蛛丝陷阱",
                "nameEn": "Silk Trap",
                "type": "unique",
                "description": "攻击后使目标下回合 ATK -500",
                "scienceNote": "蜘蛛丝的强度是同等粗细钢丝的5倍，猎物一旦粘上就很难挣脱"
          }
    ],
    scienceCard: "蜘蛛不是昆虫！它们有8条腿，属于蛛形纲。蜘蛛用比钢丝还结实的丝织出网来黏住猎物，猎物越挣扎被缠得越紧——这就是为什么被蜘蛛丝缠住后攻击力会变弱！科学家正在研究用蜘蛛丝做防弹衣呢。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["arachnid"],
  },

  {
    id: "firefly_signal",
    name: "萤火虫·暗夜信号",
    nameEn: "Firefly: Night Signal",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1000,
    hp: 2000,
    factionRequirement: null,
    skills: [
          {
                "name": "生物发光",
                "nameEn": "Bioluminescence",
                "type": "unique",
                "description": "出场时揭示对手一张手牌信息",
                "scienceNote": "萤火虫通过腹部的发光器官产生冷光，用于求偶和警告天敌"
          }
    ],
    scienceCard: "萤火虫的光是'冷光'，效率高达95%——电灯泡只有10%的能量变成光！在完全黑暗的夜晚，萤火虫的光是唯一的'通讯信号'——它们用闪光来寻找伴侣。就像它帮你看到了对手最危险的底牌！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["insect","bioluminescent","aerial"],
  },

  {
    id: "sea_turtle_navigator",
    name: "海龟·古老航海家",
    nameEn: "Sea Turtle: Ancient Navigator",
    type: "character",
    faction: "nature",
    subType: "reptile_amphib",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1500,
    hp: 3500,
    factionRequirement: null,
    skills: [
          {
                "name": "龟甲防御",
                "nameEn": "Shell Defense",
                "type": "generic",
                "description": "守护：在场时对手只能攻击该卡",
                "scienceNote": "海龟的壳由60多块骨头组成，是天然的防御盔甲"
          }
    ],
    scienceCard: "海龟能活100多年，每年游数千公里回到出生的海滩产卵。它们靠地球磁场导航，从不迷路！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["reptile","endangered","marine"],
  },

  {
    id: "cactus_guard",
    name: "仙人掌·沙漠守卫",
    nameEn: "Cactus: Desert Guard",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1000,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "针刺反击",
                "nameEn": "Thorn Counter",
                "type": "unique",
                "description": "被攻击时对攻击者造成 500 伤害",
                "scienceNote": "仙人掌的刺其实是叶子变的，既能防止动物啃食，又能减少水分蒸发"
          }
    ],
    scienceCard: "仙人掌能在沙漠里活几百年！它的茎能储存大量水分，有的大仙人掌里存了上吨的水。它的刺其实是变形的叶子。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["succulent","desert"],
  },

  {
    id: "rafflesia_stink",
    name: "大花草·恶臭之花",
    nameEn: "Rafflesia: Stink Bloom",
    type: "character",
    faction: "nature",
    subType: "plant",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 2500,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "恶臭弥漫",
                "nameEn": "Foul Stench",
                "type": "unique",
                "description": "出场时使所有敌方卡 ATK -500，持续 1 回合",
                "scienceNote": "大花草散发腐肉般的恶臭吸引苍蝇来传粉，方圆几百米都能闻到"
          }
    ],
    scienceCard: "大花草是世界上最大的花，直径可达1米！它散发腐肉般的恶臭，不是为了驱赶敌人，而是为了吸引苍蝇来帮它传粉——这就是植物跟动物'合作'的方式。它没有根也没有叶子，寄生在其他植物身上，是一种非常独特的寄生植物！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["parasitic_plant"],
  },

  {
    id: "chameleon_stealth",
    name: "变色龙·隐匿大师",
    nameEn: "Chameleon: Stealth Master",
    type: "character",
    faction: "nature",
    subType: "reptile_amphib",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 3500,
    hp: 3500,
    factionRequirement: null,
    skills: [
          {
                "name": "色彩伪装",
                "nameEn": "Color Camouflage",
                "type": "unique",
                "description": "出场后第 1 回合不可被选为攻击目标",
                "scienceNote": "变色龙通过控制皮肤中的纳米晶体改变颜色，用于伪装和交流"
          }
    ],
    scienceCard: "变色龙变色不只是为了隐藏！它们还用颜色表达心情——生气变深色，开心变浅色。它的眼睛能各自独立转动360度！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["reptile"],
  },

  {
    id: "shark_hunter",
    name: "鲨鱼·深海追踪者",
    nameEn: "Shark: Deep Sea Tracker",
    type: "character",
    faction: "nature",
    subType: "fish",
    set: "BASE",
    cost: 4,
    rarity: "R",
    atk: 5500,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "电感猎杀",
                "nameEn": "Electroreception Hunt",
                "type": "unique",
                "description": "攻击 HP 低于 50% 的目标时，ATK +2000",
                "scienceNote": "鲨鱼能感应其他生物肌肉运动产生的微弱电场，受伤猎物无处可逃"
          }
    ],
    scienceCard: "鲨鱼鼻子上有特殊的电感受器，能探测到百万分之一伏特的电场！受伤的鱼会产生更强的电信号，所以鲨鱼总能找到最弱的猎物。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["cartilaginous_fish","predator","marine"],
  },

  {
    id: "octopus_genius",
    name: "章鱼·九脑智者",
    nameEn: "Octopus: Nine-Brain Genius",
    type: "character",
    faction: "nature",
    subType: "invertebrate_other",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 3000,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "墨汁逃生",
                "nameEn": "Ink Escape",
                "type": "unique",
                "description": "首次被击杀时，50% 概率复活并恢复 2000 HP（触发一次）",
                "scienceNote": "章鱼有三颗心脏、九个大脑（1个中央+8个手臂各1个），喷墨后能瞬间逃脱"
          }
    ],
    scienceCard: "章鱼有3颗心脏和9个大脑！每只触手都有自己的'小脑'可以独立思考。它们还会用椰子壳当盔甲，是无脊椎动物里最聪明的！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["cephalopod","invertebrate","marine"],
  },

  {
    id: "owl_night_hunter",
    name: "猫头鹰·暗夜猎手",
    nameEn: "Owl: Night Hunter",
    type: "character",
    faction: "nature",
    subType: "bird",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 5000,
    hp: 4500,
    factionRequirement: null,
    skills: [
          {
                "name": "无声俯冲",
                "nameEn": "Silent Dive",
                "type": "unique",
                "description": "迅击：出场当回合可攻击。首次攻击为暴击（伤害 ×1.5）",
                "scienceNote": "猫头鹰翅膀边缘有特殊锯齿结构，飞行时几乎无声，猎物完全听不到"
          }
    ],
    scienceCard: "猫头鹰的听力超级强——它们的两只耳朵一高一低，能精确定位声音来源。在完全黑暗中也能抓住老鼠！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["bird","raptor","nocturnal"],
  },

  {
    id: "mantis_shrimp_punch",
    name: "螳螂虾·超音速拳",
    nameEn: "Mantis Shrimp: Sonic Punch",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 5,
    rarity: "SR",
    atk: 8000,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "音爆冲拳",
                "nameEn": "Cavitation Punch",
                "type": "unique",
                "description": "攻击时额外对目标相邻的一张卡造成 2000 伤害",
                "scienceNote": "螳螂虾的拳速度达到子弹的速度，击打时产生的冲击波能击晕周围的鱼"
          }
    ],
    scienceCard: "螳螂虾拥有动物界最强的一拳！出拳速度达到80公里/小时，产生的冲击波能让水瞬间沸腾。它的眼睛还能看到16种颜色（人类只能看3种）！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["crustacean","marine"],
  },

  {
    id: "elephant_elder",
    name: "大象·记忆长者",
    nameEn: "Elephant: Memory Elder",
    type: "character",
    faction: "nature",
    subType: "mammal",
    set: "BASE",
    cost: 6,
    rarity: "SR",
    atk: 5500,
    hp: 10000,
    factionRequirement: {"faction":"nature","count":1,"type":"check","scienceNote":"大象是群居动物，需要族群支持才能发挥领导力"},
    skills: [
          {
                "name": "长者记忆",
                "nameEn": "Elder Memory",
                "type": "unique",
                "description": "出场时从弃牌堆随机取回一张自然系卡到手牌",
                "scienceNote": "大象的记忆力极强，年长母象能记住几十年前的水源位置，带领族群度过旱季"
          }
    ],
    scienceCard: "大象是地球上最大的陆地动物，一头成年非洲象重达6吨！象群由最年长的母象领导，她能记住几百公里内所有水源的位置。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["mammal","endangered","terrestrial"],
  },

  {
    id: "ant_queen_colony",
    name: "蚁后·殖民女王",
    nameEn: "Ant Queen: Colony Ruler",
    type: "character",
    faction: "nature",
    subType: "arthropod",
    set: "BASE",
    cost: 7,
    rarity: "SSR",
    atk: 6000,
    hp: 12000,
    factionRequirement: {"faction":"nature","count":2,"type":"check","scienceNote":"蚁后需要足够的工蚁支持才能建立殖民地"},
    skills: [
          {
                "name": "蚁群召唤",
                "nameEn": "Colony Summon",
                "type": "unique",
                "description": "每回合开始时，召唤一只蚂蚁·微型战士到随机空位（如果场上有空位）",
                "scienceNote": "一只蚁后一天可以产下上千颗卵，通过信息素指挥整个蚁群"
          }
    ],
    scienceCard: "蚁后是蚁群的核心，有的蚁后能活30年！一个成熟蚁巢可能有上百万只蚂蚁，它们通过化学信号协同工作，就像一个超级有机体。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["insect","social","eusocial"],
  },

  {
    id: "paramecium_swarm",
    name: "草履虫·微观军团",
    nameEn: "Paramecium: Micro Swarm",
    type: "character",
    faction: "nature",
    subType: "microbe",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 4000,
    hp: 6500,
    factionRequirement: {"faction":"nature","count":2,"type":"consume","scienceNote":"草履虫通过分裂繁殖，需要消耗大量有机物质作为营养"},
    skills: [
          {
                "name": "二分裂",
                "nameEn": "Binary Fission",
                "type": "unique",
                "description": "被击杀时，分裂为两只 ATK 2000 / HP 3000 的草履虫分身",
                "scienceNote": "草履虫通过二分裂无性繁殖，一个变两个，条件好时几小时就能翻倍"
          }
    ],
    scienceCard: "草履虫形状像一只小草鞋，是最经典的单细胞生物。它的繁殖方式超简单——直接从中间一分为二，一个变两个！条件好的时候几小时就能翻一倍。这就是'二分裂'——地球上最古老、最高效的生命延续方式！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["protist","ciliate","unicellular"],
  },

  {
    id: "whale_shark_wall",
    name: "鲸鲨·深海巨墙",
    nameEn: "Whale Shark: Ocean Wall",
    type: "character",
    faction: "nature",
    subType: "fish",
    set: "BASE",
    cost: 8,
    rarity: "SSR",
    atk: 5000,
    hp: 20000,
    factionRequirement: {"faction":"nature","count":3,"type":"check","scienceNote":"鲸鲨需要丰富的海洋生态系统支撑（浮游生物食物链）"},
    skills: [
          {
                "name": "滤食守护",
                "nameEn": "Filter-Feed Guard",
                "type": "unique",
                "description": "守护 + 每回合自动恢复 1500 HP",
                "scienceNote": "鲸鲨是世界最大的鱼类，通过滤食浮游生物获取源源不断的能量"
          }
    ],
    scienceCard: "鲸鲨是世界上最大的鱼，体长可达12米！虽然体型巨大，但它们性格温和，只吃浮游生物。每只鲸鲨身上的斑点图案都是独一无二的，就像人类的指纹。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["cartilaginous_fish","endangered","filter_feeder","marine"],
  },

  // ============================================================
  // 🧬 人体系新卡 (Sprint 18) - 16 张
  // ============================================================

  {
    id: "tear_drop_lysozyme",
    name: "泪滴·溶菌先锋",
    nameEn: "Tear Drop: Lysozyme Scout",
    type: "character",
    faction: "body",
    subType: "integument",
    set: "BASE",
    cost: 0,
    rarity: "R",
    atk: 1000,
    hp: 500,
    factionRequirement: null,
    skills: [
          {
                "name": "溶菌攻击",
                "nameEn": "Lysozyme Attack",
                "type": "unique",
                "description": "攻击病原系卡牌时 ATK +500",
                "scienceNote": "眼泪含有溶菌酶，能分解细菌的细胞壁，是身体的第一道化学防线"
          }
    ],
    scienceCard: "你知道吗？眼泪不只是用来哭的！眼泪里含有溶菌酶，能杀死细菌保护眼睛。这就是为什么眼睛虽然暴露在空气中却很少感染。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["innate_immunity"],
  },

  {
    id: "eyelash_interceptor",
    name: "睫毛·灰尘拦截者",
    nameEn: "Eyelash: Dust Interceptor",
    type: "character",
    faction: "body",
    subType: "integument",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "物理屏障",
                "nameEn": "Physical Barrier",
                "type": "unique",
                "description": "守护：在场时对手只能攻击该卡",
                "scienceNote": "睫毛是眼睛的物理屏障，挡住灰尘和汗水"
          }
    ],
    scienceCard: "睫毛不只是为了好看！每根睫毛的寿命大约3-5个月，掉了会再长。上眼皮大约有150根睫毛，它们像小刷子一样挡住灰尘。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "sweat_gland_cooler",
    name: "汗腺·温度管家",
    nameEn: "Sweat Gland: Temperature Manager",
    type: "character",
    faction: "body",
    subType: "integument",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1500,
    hp: 2000,
    factionRequirement: null,
    skills: [
          {
                "name": "散热调节",
                "nameEn": "Heat Regulation",
                "type": "unique",
                "description": "为一个友方卡清除一个负面状态（中毒/灼烧/削弱）",
                "scienceNote": "汗液蒸发带走热量，帮助身体维持37°C的恒定体温"
          }
    ],
    scienceCard: "人体有200-400万个汗腺！出汗是身体最重要的降温方式。汗水蒸发时会带走热量，就像给身体装了空调。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "small_intestine_absorber",
    name: "小肠·营养吸收站",
    nameEn: "Small Intestine: Nutrient Station",
    type: "character",
    faction: "body",
    subType: "digestive",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1000,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "营养吸收",
                "nameEn": "Nutrient Absorption",
                "type": "unique",
                "description": "每回合为己方主人恢复 500 HP",
                "scienceNote": "小肠内壁有数百万个绒毛，展开面积相当于一个网球场，最大化吸收营养"
          }
    ],
    scienceCard: "小肠是消化系统的明星！它有6-7米长，内壁布满了数百万个微小的绒毛。如果把所有绒毛展开铺平，面积相当于一个网球场！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "lymph_node_filter",
    name: "淋巴结·过滤站",
    nameEn: "Lymph Node: Filter Station",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2000,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "免疫激活",
                "nameEn": "Immune Activation",
                "type": "unique",
                "description": "场上每有一个其他人体系·血液免疫卡，该卡 HP +500",
                "scienceNote": "淋巴结是免疫细胞的集合地，病原体到达时会激活大量免疫细胞"
          }
    ],
    scienceCard: "你生病时脖子上会摸到肿起来的小疙瘩，那就是淋巴结在战斗！人体有大约600个淋巴结，它们是免疫系统的'过滤器'和'军事基地'。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune"],
  },

  {
    id: "kidney_filter",
    name: "肾脏·毒素过滤器",
    nameEn: "Kidney: Toxin Filter",
    type: "character",
    faction: "body",
    subType: "urinary",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 2000,
    hp: 5500,
    factionRequirement: null,
    skills: [
          {
                "name": "毒素过滤",
                "nameEn": "Toxin Filtration",
                "type": "unique",
                "description": "出场时清除己方所有卡的中毒状态",
                "scienceNote": "肾脏每天过滤约180升血液，把废物变成尿液排出体外"
          }
    ],
    scienceCard: "你的两个肾脏每天要过滤180升血液——相当于把全身的血过滤40遍！肾脏还能调节血压和酸碱平衡，是身体的'净化工厂'。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "bone_marrow_forge",
    name: "骨髓·造血工坊",
    nameEn: "Bone Marrow: Blood Forge",
    type: "character",
    faction: "body",
    subType: "circulatory",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 2500,
    hp: 5000,
    factionRequirement: null,
    skills: [
          {
                "name": "造血增援",
                "nameEn": "Hematopoiesis",
                "type": "unique",
                "description": "每 2 回合从卡组顶部抽 1 张卡",
                "scienceNote": "骨髓每秒产生数百万个新的血细胞，是身体的造血中心"
          }
    ],
    scienceCard: "骨头里面不是空的！骨髓每秒钟能制造几百万个新的血细胞。红骨髓负责造血，黄骨髓储存脂肪。所有血细胞都是从骨髓里的干细胞变来的。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "stem_cell_morph",
    name: "干细胞·万能变身者",
    nameEn: "Stem Cell: Universal Morpher",
    type: "character",
    faction: "body",
    subType: "cellular",
    set: "BASE",
    cost: 4,
    rarity: "R",
    atk: 3000,
    hp: 5000,
    factionRequirement: null,
    skills: [
          {
                "name": "分化变身",
                "nameEn": "Differentiation",
                "type": "unique",
                "description": "死亡时变为弃牌堆随机一张人体系R卡复活（HP50%）",
                "scienceNote": "干细胞能分化成身体需要的任何类型的细胞"
          }
    ],
    scienceCard: "干细胞是身体里的'万能细胞'！它们还没有决定自己要变成什么，可以变成心脏细胞、神经细胞、血细胞……科学家正在研究用干细胞修复受损的器官。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["pluripotent"],
  },

  {
    id: "liver_detox",
    name: "肝脏·解毒工厂",
    nameEn: "Liver: Detox Factory",
    type: "character",
    faction: "body",
    subType: "digestive",
    set: "BASE",
    cost: 4,
    rarity: "R",
    atk: 3500,
    hp: 6500,
    factionRequirement: null,
    skills: [
          {
                "name": "解毒代谢",
                "nameEn": "Detoxification",
                "type": "unique",
                "description": "己方回合开始时，移除己方所有卡的一个随机负面效果",
                "scienceNote": "肝脏有500多种功能，最重要的是分解毒素，保护身体免受有害物质伤害"
          }
    ],
    scienceCard: "肝脏是人体最大的内脏器官，重约1.5公斤，有500多种功能！最厉害的是它能'再生'——切掉一半后几个月就能长回来。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "dendrite_scout",
    name: "树突细胞·免疫情报员",
    nameEn: "Dendritic Cell: Immune Scout",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 2,
    rarity: "SR",
    atk: 1500,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "抗原呈递",
                "nameEn": "Antigen Presentation",
                "type": "unique",
                "description": "出场时标记一个敌方卡，该卡受到所有人体系卡的伤害 +1000",
                "scienceNote": "树突细胞捕获病原体后，将抗原呈递给T细胞，激活精准免疫应答"
          }
    ],
    scienceCard: "树突细胞是免疫系统的'侦察兵'！它们在全身巡逻，一旦发现入侵者就把敌人的'身份证'（抗原）展示给T细胞，帮助免疫系统精准攻击。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune","antigen_presenting"],
  },

  {
    id: "spleen_recycler",
    name: "脾脏·血液回收站",
    nameEn: "Spleen: Blood Recycler",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 3000,
    hp: 4500,
    factionRequirement: null,
    skills: [
          {
                "name": "细胞回收",
                "nameEn": "Cell Recycling",
                "type": "unique",
                "description": "击杀敌方卡时，恢复自身 2000 HP",
                "scienceNote": "脾脏负责清除老化的红血球，回收其中的铁元素重新造血"
          }
    ],
    scienceCard: "脾脏是人体最大的淋巴器官，藏在左边肋骨下面。它的工作是'回收'老化的红血球——把里面的铁取出来，送回骨髓重新造血。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "macrophage_tank",
    name: "巨噬细胞·吞噬战车",
    nameEn: "Macrophage: Engulf Tank",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 4500,
    hp: 5500,
    factionRequirement: null,
    skills: [
          {
                "name": "吞噬强化",
                "nameEn": "Phagocytosis Power",
                "type": "unique",
                "description": "每击杀一个敌方卡，永久 ATK +1000",
                "scienceNote": "巨噬细胞吞噬病原体后会'记住'它们的特征，变得越来越高效"
          }
    ],
    scienceCard: "巨噬细胞就像身体里的'吃豆人'——它们把细菌整个吞进去消化掉！一个巨噬细胞能吞掉上百个细菌，是免疫系统的主力清道夫。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune","innate_immunity"],
  },

  {
    id: "dna_repair_crew",
    name: "DNA修复·基因维修队",
    nameEn: "DNA Repair: Gene Fix Crew",
    type: "character",
    faction: "body",
    subType: "cellular",
    set: "BASE",
    cost: 6,
    rarity: "SR",
    atk: 4000,
    hp: 11000,
    factionRequirement: {"faction":"body","count":1,"type":"check","scienceNote":"DNA修复需要细胞内其他分子的配合才能执行"},
    skills: [
          {
                "name": "基因修复",
                "nameEn": "Gene Repair",
                "type": "unique",
                "description": "从弃牌堆复活一张人体系卡到场上，恢复 50% HP",
                "scienceNote": "DNA修复酶每天要修复人体细胞中数万次的DNA损伤"
          }
    ],
    scienceCard: "你的DNA每天会被损伤数万次（紫外线、自由基等），但DNA修复系统能找到并修好大部分错误。如果修不好，细胞就会'自杀'（细胞凋亡）来保护身体。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "antibody_precision_ssr",
    name: "抗体·精确制导弹·觉醒",
    nameEn: "Antibody: Precision Missile Awakened",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 7000,
    hp: 4500,
    factionRequirement: {"faction":"body","count":2,"type":"check","scienceNote":"抗体由B细胞产生，需要免疫系统的协调配合"},
    skills: [
          {
                "name": "抗原锁定",
                "nameEn": "Antigen Lock-on",
                "type": "unique",
                "description": "攻击被树突细胞标记的目标时，无视守护直接攻击且 ATK ×2",
                "scienceNote": "抗体与特定抗原的结合就像钥匙和锁，精确度极高"
          }
    ],
    scienceCard: "抗体是Y形的蛋白质，每种抗体只能识别一种特定的病原体。人体能产生超过10亿种不同的抗体，几乎能识别地球上所有的病原体！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune","adaptive_immunity"],
  },

  {
    id: "thymus_academy",
    name: "胸腺·免疫学院",
    nameEn: "Thymus: Immune Academy",
    type: "character",
    faction: "body",
    subType: "immune",
    set: "BASE",
    cost: 8,
    rarity: "SSR",
    atk: 5000,
    hp: 18000,
    factionRequirement: {"faction":"body","count":3,"type":"check","scienceNote":"胸腺是T细胞的培训基地，需要完整的免疫系统支持"},
    skills: [
          {
                "name": "T细胞培训",
                "nameEn": "T-Cell Training",
                "type": "unique",
                "description": "每 2 回合抽 1 张牌（胸腺源源不断产出新的免疫细胞）",
                "scienceNote": "胸腺'教育'T细胞识别自己和敌人，只有通过考试的T细胞才能毕业——胸腺每天产出大量新的免疫细胞"
          }
    ],
    scienceCard: "胸腺是T细胞的'学校'！未成熟的T细胞在这里'学习'如何区分自己人和入侵者。考试不及格的T细胞会被淘汰——淘汰率高达95%！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["immune"],
  },

  {
    id: "mitochondria_powerhouse",
    name: "线粒体·能量发电站",
    nameEn: "Mitochondria: Powerhouse",
    type: "character",
    faction: "body",
    subType: "cellular",
    set: "BASE",
    cost: 6,
    rarity: "SSR",
    atk: 3500,
    hp: 10000,
    factionRequirement: {"faction":"body","count":2,"type":"check","scienceNote":"线粒体存在于几乎所有人体细胞中，需要细胞系统配合"},
    skills: [
          {
                "name": "ATP爆发",
                "nameEn": "ATP Burst",
                "type": "unique",
                "description": "己方回合开始时获得 +1 能量（Power Bank 不受影响）",
                "scienceNote": "线粒体通过氧化磷酸化产生ATP，是细胞的能量货币工厂"
          }
    ],
    scienceCard: "线粒体被称为'细胞的发电站'！它们把食物中的能量转化为ATP（细胞的'电池'）。有趣的是，线粒体有自己的DNA，科学家认为它们远古时是独立的细菌。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["organelle","endosymbiosis"],
  },

  // ============================================================
  // 🦠 病原系新卡 (Sprint 18) - 16 张
  // ============================================================

  {
    id: "common_cold_virus",
    name: "普通感冒·低调入侵者",
    nameEn: "Common Cold: Subtle Invader",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 0,
    rarity: "R",
    atk: 1000,
    hp: 500,
    factionRequirement: null,
    skills: [
          {
                "name": "飞沫传播",
                "nameEn": "Droplet Spread",
                "type": "unique",
                "description": "死亡时对敌方随机一张卡造成 500 伤害",
                "scienceNote": "感冒病毒通过飞沫传播，一个喷嚏能喷出4万个飞沫颗粒"
          }
    ],
    scienceCard: "感冒是最常见的病！有超过200种病毒能引起感冒，所以你才会反复感冒。一个喷嚏的速度可达160公里/小时，能把病毒喷到8米远！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus","rhinovirus"],
  },

  {
    id: "hookworm_sucker",
    name: "钩虫·血液吸取者",
    nameEn: "Hookworm: Blood Sucker",
    type: "character",
    faction: "pathogen",
    subType: "parasite",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1500,
    hp: 2000,
    factionRequirement: null,
    skills: [
          {
                "name": "吸血",
                "nameEn": "Blood Drain",
                "type": "unique",
                "description": "攻击时恢复自身等于造成伤害 30% 的 HP",
                "scienceNote": "钩虫用钩状口器附着在肠壁上吸血，每天能吸0.5ml血"
          }
    ],
    scienceCard: "钩虫幼虫能从脚底的皮肤钻进人体！它们用嘴巴上的'小钩子'挂在肠壁上吸血。全世界有5亿人感染钩虫，大多在热带地区。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["roundworm","nematode"],
  },

  {
    id: "norovirus_storm",
    name: "诺如病毒·胃肠风暴",
    nameEn: "Norovirus: Gut Storm",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 2000,
    hp: 1000,
    factionRequirement: null,
    skills: [
          {
                "name": "剧烈呕吐",
                "nameEn": "Violent Vomit",
                "type": "unique",
                "description": "出场时使敌方一张随机卡 ATK -1000，持续 1 回合",
                "scienceNote": "诺如病毒感染后会剧烈呕吐和腹泻，极少量病毒就能致病"
          }
    ],
    scienceCard: "诺如病毒是传播力最恐怖的病毒之一——只需要18个病毒颗粒就能让你病倒（大多数病毒需要上千个）！感染后会剧烈呕吐和腹泻，一次呕吐就能释放上百万个病毒颗粒。冬天的学校食堂和游轮上最容易爆发。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus"],
  },

  {
    id: "ringworm_itch",
    name: "癣菌·皮肤骚扰者",
    nameEn: "Ringworm: Skin Irritant",
    type: "character",
    faction: "pathogen",
    subType: "fungus",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1000,
    hp: 2500,
    factionRequirement: null,
    skills: [
          {
                "name": "持续瘙痒",
                "nameEn": "Persistent Itch",
                "type": "unique",
                "description": "攻击后使目标每回合损失 500 HP，持续 2 回合",
                "scienceNote": "癣菌感染皮肤后引起环状红斑和持续瘙痒"
          }
    ],
    scienceCard: "虽然叫'癣'但其实不是虫子——是真菌感染！癣菌喜欢温暖潮湿的环境，所以脚趾缝（脚气）和腹股沟最容易感染。保持干燥就能预防。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["dermatophyte"],
  },

  {
    id: "salmonella_poison",
    name: "沙门氏菌·食物破坏者",
    nameEn: "Salmonella: Food Poisoner",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2500,
    hp: 2500,
    factionRequirement: null,
    skills: [
          {
                "name": "食物中毒",
                "nameEn": "Food Poisoning",
                "type": "unique",
                "description": "攻击人体系卡时 ATK +1000",
                "scienceNote": "沙门氏菌主要通过不洁食物传播，攻击消化系统"
          }
    ],
    scienceCard: "沙门氏菌是食物中毒最常见的元凶！它们藏在没煮熟的鸡蛋和鸡肉里，通过消化道直接攻击肠胃——这就是为什么食物中毒总是肚子疼、拉肚子、发烧。所以鸡蛋和肉一定要完全煮熟哦！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["gram_negative"],
  },

  {
    id: "roundworm_thief",
    name: "蛔虫·肠道偷食者",
    nameEn: "Roundworm: Gut Thief",
    type: "character",
    faction: "pathogen",
    subType: "parasite",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2000,
    hp: 3500,
    factionRequirement: null,
    skills: [
          {
                "name": "营养劫持",
                "nameEn": "Nutrient Hijack",
                "type": "unique",
                "description": "每回合吸敌方主人500HP，并回己方主人500HP",
                "scienceNote": "蛔虫寄生在小肠内抢夺宿主的营养自己长大，导致宿主营养不良、日渐虚弱"
          }
    ],
    scienceCard: "蛔虫是最常见的肠道寄生虫，全球有10亿人感染！成虫有15-35厘米长，住在小肠里偷吃你的食物。一只母蛔虫每天能产20万颗卵。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["nematode"],
  },

  {
    id: "cordyceps_zombie",
    name: "冬虫夏草·僵尸操控者",
    nameEn: "Cordyceps: Zombie Master",
    type: "character",
    faction: "pathogen",
    subType: "fungus",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 3500,
    hp: 3500,
    factionRequirement: null,
    skills: [
          {
                "name": "心智操控",
                "nameEn": "Mind Control",
                "type": "unique",
                "description": "击杀敌方卡时25%概率将其变为我方1000/1000卡",
                "scienceNote": "冬虫夏草感染蚂蚁后操控其行为，让蚂蚁爬到高处后死亡释放孢子"
          }
    ],
    scienceCard: "冬虫夏草是一种'僵尸真菌'！它感染蚂蚁后能控制蚂蚁的大脑，命令蚂蚁爬到树叶高处，然后从蚂蚁头部长出来释放孢子。《最后生还者》游戏的灵感就来自它！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["ascomycete","entomopathogenic"],
  },

  {
    id: "prion_folder",
    name: "朊病毒·疯狂折叠者",
    nameEn: "Prion: Mad Folder",
    type: "character",
    faction: "pathogen",
    subType: "other",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 4000,
    hp: 2500,
    factionRequirement: null,
    skills: [
          {
                "name": "错误折叠",
                "nameEn": "Misfolding",
                "type": "unique",
                "description": "攻击时使目标永久 ATK -500（不可恢复）",
                "scienceNote": "朊病毒是错误折叠的蛋白质，它能让正常蛋白质也跟着折叠错误，形成连锁反应"
          }
    ],
    scienceCard: "朊病毒不是真正的病毒——它是一种折叠错误的蛋白质！它能像'坏老师'一样让周围正常的蛋白质也跟着折叠错误。疯牛病就是朊病毒引起的，目前没有药物能治。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["protein","not_a_virus"],
  },

  {
    id: "cholera_wave",
    name: "霍乱弧菌·水源污染者",
    nameEn: "Cholera: Water Polluter",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 4,
    rarity: "R",
    atk: 4500,
    hp: 5000,
    factionRequirement: null,
    skills: [
          {
                "name": "脱水攻击",
                "nameEn": "Dehydration Strike",
                "type": "unique",
                "description": "攻击时对敌方主人额外造成 1000 伤害",
                "scienceNote": "霍乱毒素导致剧烈腹泻和脱水，是致死的主要原因"
          }
    ],
    scienceCard: "霍乱弧菌长得像个小逗号！它通过被污染的水传播，感染后几小时就会剧烈腹泻，一天可以失去20升水。干净的饮用水是预防霍乱最好的方法。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["gram_negative","waterborne"],
  },

  {
    id: "dengue_mosquito",
    name: "登革热·蚊媒杀手",
    nameEn: "Dengue: Mosquito Killer",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 3,
    rarity: "SR",
    atk: 3000,
    hp: 4500,
    factionRequirement: null,
    skills: [
          {
                "name": "骨痛热浪",
                "nameEn": "Breakbone Fever",
                "type": "unique",
                "description": "攻击后使目标 ATK 和 HP 各 -1000，持续 2 回合",
                "scienceNote": "登革热又叫'断骨热'因为浑身关节极度疼痛，通过蚊子叮咬传播"
          }
    ],
    scienceCard: "登革热被称为'断骨热'因为感染后浑身骨头和关节剧痛！它由蚊子传播，全球每年有3.9亿人感染。最好的预防方法就是消灭蚊子的繁殖地。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus","arbovirus","mosquito_borne"],
  },

  {
    id: "anthrax_spore",
    name: "炭疽孢子·沉睡死神",
    nameEn: "Anthrax: Dormant Reaper",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 4000,
    hp: 6000,
    factionRequirement: null,
    skills: [
          {
                "name": "孢子休眠",
                "nameEn": "Spore Dormancy",
                "type": "unique",
                "description": "被击杀时必定立即以满 HP 复活到场上（复活体不再带技能，每场限一次）",
                "scienceNote": "炭疽杆菌能形成极其耐久的孢子，在土壤中存活数十年后仍有致命性——再恶劣也'死不透'，一有机会就复活"
          }
    ],
    scienceCard: "炭疽杆菌的孢子是自然界最顽强的生存者——能在土壤中沉睡100年以上！即使经过高温、干燥和化学消毒，它们也不死。一旦条件合适就'复活'致病。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["gram_positive","spore_forming"],
  },

  {
    id: "ebola_terror",
    name: "埃博拉·出血恐怖",
    nameEn: "Ebola: Hemorrhagic Terror",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 5,
    rarity: "SR",
    atk: 7500,
    hp: 4500,
    factionRequirement: null,
    skills: [
          {
                "name": "出血热",
                "nameEn": "Hemorrhagic Fever",
                "type": "unique",
                "description": "攻击后使目标每回合损失 1500 HP，持续 2 回合（不可叠加）",
                "scienceNote": "埃博拉病毒破坏血管内壁，导致全身出血"
          }
    ],
    scienceCard: "埃博拉是最致命的病毒之一，死亡率可达90%！但它传播效率不高（需要直接接触体液），所以不会像流感那样大规模爆发。2014年西非爆发是最严重的一次。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["RNA_virus","filovirus"],
  },

  {
    id: "toxoplasma_controller",
    name: "弓形虫·心智操控者",
    nameEn: "Toxoplasma: Mind Controller",
    type: "character",
    faction: "pathogen",
    subType: "parasite",
    set: "BASE",
    cost: 5,
    rarity: "SR",
    atk: 5000,
    hp: 7500,
    factionRequirement: null,
    skills: [
          {
                "name": "行为改写",
                "nameEn": "Behavior Override",
                "type": "unique",
                "description": "攻击敌方卡时，25% 概率使目标下回合攻击自己的友方卡",
                "scienceNote": "弓形虫能改变老鼠大脑，让老鼠不怕猫，方便弓形虫完成生命周期"
          }
    ],
    scienceCard: "弓形虫是最聪明的寄生虫！它感染老鼠后，会改变老鼠大脑里的化学物质，让老鼠不再怕猫——反而被猫的气味吸引。这样猫就容易抓住老鼠，弓形虫也完成了传播。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["protist","apicomplexan"],
  },

  {
    id: "mrsa_superbug",
    name: "MRSA·金色无敌菌",
    nameEn: "MRSA: Golden Invincible",
    type: "character",
    faction: "pathogen",
    subType: "bacteria",
    set: "BASE",
    cost: 6,
    rarity: "SSR",
    atk: 6000,
    hp: 9500,
    factionRequirement: {"faction":"pathogen","count":2,"type":"check","scienceNote":"超级细菌的耐药性来自与其他细菌的基因交换"},
    skills: [
          {
                "name": "耐药壁垒",
                "nameEn": "Antibiotic Resistance",
                "type": "unique",
                "description": "免疫科技系卡牌的伤害。被科技系攻击时反弹 50% 伤害",
                "scienceNote": "MRSA对几乎所有常规抗生素免疫，是医院感染的噩梦"
          }
    ],
    scienceCard: "MRSA（耐甲氧西林金黄色葡萄球菌）是最可怕的超级细菌之一！大多数抗生素都对它无效。它在医院里最危险，因为那里有很多抵抗力弱的病人。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["gram_positive","antibiotic_resistant"],
  },

  {
    id: "smallpox_ghost",
    name: "天花幽灵·远古瘟神",
    nameEn: "Smallpox: Ancient Plague Ghost",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 7,
    rarity: "SSR",
    atk: 8000,
    hp: 12000,
    factionRequirement: {"faction":"pathogen","count":2,"type":"check","scienceNote":"天花需要其他病原体制造的混乱环境才能重新出现"},
    skills: [
          {
                "name": "远古瘟疫",
                "nameEn": "Ancient Plague",
                "type": "unique",
                "description": "出场时对所有敌方卡造成 3000 伤害",
                "scienceNote": "天花是人类历史上最致命的传染病，曾在一个世纪内杀死5亿人"
          }
    ],
    scienceCard: "天花是人类唯一完全消灭的传染病——靠的就是疫苗！英国医生詹纳发现牛痘能预防天花，开创了疫苗接种。1980年WHO宣布天花被根除，这是医学史上最伟大的胜利。在游戏里，如果对方有疫苗卡，天花就会受到巨大打击——这就是疫苗的威力！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["DNA_virus","eradicated","vaccine_preventable"],
  },

  {
    id: "pandemic_ultimate",
    name: "大流行病毒·终极瘟疫",
    nameEn: "Pandemic Virus: Ultimate Plague",
    type: "character",
    faction: "pathogen",
    subType: "virus",
    set: "BASE",
    cost: 10,
    rarity: "SSR",
    atk: 15000,
    hp: 15000,
    factionRequirement: {"faction":"pathogen","count":4,"type":"consume","scienceNote":"终极大流行需要多种病原体基因重组，消耗大量病原资源"},
    skills: [
          {
                "name": "全球大流行",
                "nameEn": "Global Pandemic",
                "type": "unique",
                "description": "出场时对敌方主人直接造成 5000 伤害，且所有敌方卡 ATK -2000 持续 3 回合",
                "scienceNote": "假想的终极病毒结合了高传播力和高致死率，是人类最大的生物威胁"
          }
    ],
    scienceCard: "科学家最担心的'X疾病'——一种尚未出现的、结合了高传播力和高致死率的终极大流行病原体。这就是为什么全球疾病监测网络如此重要！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["hypothetical","pandemic"],
  },

  // ============================================================
  // ⚗️ 科技系新卡 (Sprint 18) - 16 张
  // ============================================================

  {
    id: "hand_sanitizer",
    name: "洗手液·速效清洁者",
    nameEn: "Hand Sanitizer: Quick Cleanser",
    type: "character",
    faction: "tech",
    subType: "prevention",
    set: "BASE",
    cost: 0,
    rarity: "R",
    atk: 1000,
    hp: 500,
    factionRequirement: null,
    skills: [
          {
                "name": "酒精消毒",
                "nameEn": "Alcohol Disinfect",
                "type": "unique",
                "description": "出场时对一个敌方病原系卡造成 1000 伤害",
                "scienceNote": "含65%以上酒精的洗手液能在20秒内杀死大多数细菌和病毒"
          }
    ],
    scienceCard: "洗手是预防传染病最简单有效的方法！用肥皂洗手20秒能去除99%的细菌。酒精洗手液也很有效，但对诺如病毒等少数病毒效果差。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["preventive"],
  },

  {
    id: "surgical_mask",
    name: "口罩·空气过滤盾",
    nameEn: "Surgical Mask: Air Filter Shield",
    type: "character",
    faction: "tech",
    subType: "prevention",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 500,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "飞沫过滤",
                "nameEn": "Droplet Filter",
                "type": "unique",
                "description": "在场时，敌方病原系卡 ATK -500",
                "scienceNote": "医用口罩能过滤95%以上的飞沫，减少呼吸道病原体传播"
          }
    ],
    scienceCard: "口罩不是万能的，但非常有用！N95口罩能过滤95%的微小颗粒。口罩最大的作用是阻止你把病毒传给别人——保护别人就是保护自己。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["preventive"],
  },

  {
    id: "bandage_wrap",
    name: "纱布·止血缠绕者",
    nameEn: "Bandage: Wound Wrapper",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 1,
    rarity: "R",
    atk: 1000,
    hp: 2500,
    factionRequirement: null,
    skills: [
          {
                "name": "止血包扎",
                "nameEn": "Hemostasis Wrap",
                "type": "unique",
                "description": "为一个友方卡恢复 1500 HP",
                "scienceNote": "纱布通过压迫和吸收血液来促进凝血，是最基础的急救工具"
          }
    ],
    scienceCard: "纱布是最古老的医疗用品之一，埃及人4000年前就在用了！现代纱布有的含银离子（抗菌）、有的含药物（止痛），比古代先进多了。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "aspirin_pill",
    name: "阿司匹林·万能小药片",
    nameEn: "Aspirin: Wonder Pill",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 2000,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "消炎镇痛",
                "nameEn": "Anti-inflammatory",
                "type": "unique",
                "description": "清除一个友方卡的所有负面状态，并恢复 1000 HP",
                "scienceNote": "阿司匹林抑制前列腺素合成，同时具有退烧、消炎、镇痛作用"
          }
    ],
    scienceCard: "阿司匹林是100多年前发明的，至今仍是世界上用得最多的药之一！它来自柳树皮。除了止痛退烧，还能预防心脏病——小小一片药，大大的作用。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["NSAID"],
  },

  {
    id: "blood_test_kit",
    name: "血液检测盒·快速诊断",
    nameEn: "Blood Test Kit: Quick Diagnosis",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1500,
    hp: 3500,
    factionRequirement: null,
    skills: [
          {
                "name": "快速检测",
                "nameEn": "Rapid Test",
                "type": "unique",
                "description": "出场揭示对方手牌；标记敌方最强病原卡，攻击它+1000伤害",
                "scienceNote": "一滴血能检测出感染——标记病原体让全队精准打击"
          }
    ],
    scienceCard: "验血是医生了解你身体状况最快的方法之一！一滴血就能检测出几百种信息：有没有感染、血糖高不高、肝肾功能好不好。一滴血就能告诉医生几百种信息——就像一次看穿了对手所有的底牌！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "probiotics_ally",
    name: "益生菌·肠道好帮手",
    nameEn: "Probiotics: Gut Ally",
    type: "character",
    faction: "tech",
    subType: "prevention",
    set: "BASE",
    cost: 2,
    rarity: "R",
    atk: 1500,
    hp: 4000,
    factionRequirement: null,
    skills: [
          {
                "name": "微生态调节",
                "nameEn": "Microbiome Balance",
                "type": "unique",
                "description": "在场时，己方人体系卡每回合恢复 500 HP",
                "scienceNote": "益生菌帮助维持肠道菌群平衡，增强免疫力和消化功能"
          }
    ],
    scienceCard: "你的肠道里住着上万亿个细菌——比全身的人体细胞还多！大部分是'好细菌'（益生菌），帮你消化食物、制造维生素、训练免疫系统。酸奶里就有很多益生菌。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["probiotic"],
  },

  {
    id: "pcr_machine",
    name: "PCR检测仪·基因放大器",
    nameEn: "PCR Machine: Gene Amplifier",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 2500,
    hp: 5000,
    factionRequirement: null,
    skills: [
          {
                "name": "核酸扩增",
                "nameEn": "Nucleic Acid Amplification",
                "type": "unique",
                "description": "攻击病原卡时 +2000 ATK",
                "scienceNote": "PCR技术能将微量DNA放大数百万倍，让任何病原体都无所遁形"
          }
    ],
    scienceCard: "PCR（聚合酶链式反应）是新冠检测的核心技术！它能把一小段DNA复制几百万份，像放大镜一样让微量病毒无处藏身。发明者穆利斯因此获得了诺贝尔奖。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["molecular_biology"],
  },

  {
    id: "robotic_surgery",
    name: "机器人手术刀·精准切割",
    nameEn: "Robotic Scalpel: Precision Cut",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 3,
    rarity: "R",
    atk: 4500,
    hp: 3000,
    factionRequirement: null,
    skills: [
          {
                "name": "精准穿透",
                "nameEn": "Precision Pierce",
                "type": "generic",
                "description": "穿透：攻击守护卡时溢出伤害穿透到主人",
                "scienceNote": "手术机器人的精度可达0.1毫米，远超人手极限"
          }
    ],
    scienceCard: "达芬奇手术机器人能做比人手更精确的手术！医生坐在控制台前操作，机器人的'手'在病人体内工作，切口只有几毫米大，病人恢复得更快。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["robotics"],
  },

  {
    id: "defibrillator_restart",
    name: "除颤器·心跳重启者",
    nameEn: "Defibrillator: Heart Restarter",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 4,
    rarity: "R",
    atk: 3000,
    hp: 7000,
    factionRequirement: null,
    skills: [
          {
                "name": "电击重启",
                "nameEn": "Electric Restart",
                "type": "unique",
                "description": "从弃牌堆复活一张费用 ≤3 的人体系卡到场上（HP 30%）",
                "detailDescription": "登场时，若我方有空位，让弃牌堆里一张费用不超过 3 的人体系卡回到场上。它恢复到生命上限的 30%。\n有多张符合条件时，选攻击最高的一张。",
                "descriptionEn": "On entry, if you have an empty slot, revive a Body card costing 3 or less from your discard pile at 30% of its maximum HP. If several qualify, choose the one with the highest attack.",
                "scienceNote": "除颤器通过电击让心脏恢复正常节律，是心脏骤停时的救命神器"
          }
    ],
    observation: {
      title: "找找电极贴片", titleEn: "Find the electrode pads",
      text: "AED 是自动体外除颤器的简称。沿着画里的导线看，你能找到两片电极贴片吗？",
      textEn: "AED stands for automated external defibrillator. Follow the wires in the picture. Can you find both electrode pads?",
    },
    scienceCard: "除颤器（AED）是真正的'救命神器'！心脏骤停后，每延迟1分钟使用AED，存活率就下降10%。现在很多商场和学校都配备了AED，你见过吗？",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "ct_scanner_reveal",
    name: "CT扫描仪·透视全身",
    nameEn: "CT Scanner: Full Body Reveal",
    type: "character",
    faction: "tech",
    subType: "diagnostic",
    set: "BASE",
    cost: 4,
    rarity: "SR",
    atk: 3500,
    hp: 6000,
    factionRequirement: null,
    skills: [
          {
                "name": "三维透视",
                "nameEn": "3D Scan",
                "type": "unique",
                "description": "出场时揭示对手全部手牌和卡组顶部 3 张卡",
                "scienceNote": "CT用X射线从多角度拍摄，计算机重建出身体内部的三维图像"
          }
    ],
    scienceCard: "CT扫描仪像给身体拍'切片照'——它绕着你转一圈，拍几百张X光片，然后电脑把这些切片拼成3D图像。医生就能看到你身体里面的每个角落！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "gene_therapy_fix",
    name: "基因治疗·修复密码",
    nameEn: "Gene Therapy: Code Fix",
    type: "character",
    faction: "tech",
    subType: "genetech",
    set: "BASE",
    cost: 5,
    rarity: "SR",
    atk: 4000,
    hp: 8000,
    factionRequirement: null,
    skills: [
          {
                "name": "基因修正",
                "nameEn": "Gene Correction",
                "type": "unique",
                "description": "登场时为场上 ATK 最高的友方卡永久 +1500 ATK 和 +3000 HP",
                "scienceNote": "基因治疗通过修正缺陷基因或引入功能基因来治疗遗传病——升级身体的'源代码'"
          }
    ],
    scienceCard: "基因治疗是用正确的基因替换有问题的基因——就像修改电脑程序里的bug！2017年首个基因治疗药物获批，治好了一种会导致失明的遗传病。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "dialysis_machine",
    name: "透析机·血液净化器",
    nameEn: "Dialysis Machine: Blood Purifier",
    type: "character",
    faction: "tech",
    subType: "equipment",
    set: "BASE",
    cost: 5,
    rarity: "SR",
    atk: 3500,
    hp: 9000,
    factionRequirement: null,
    skills: [
          {
                "name": "血液透析",
                "nameEn": "Hemodialysis",
                "type": "unique",
                "description": "己方回合开始时，清除所有友方卡和主人的负面状态，并恢复主人 1000 HP",
                "scienceNote": "透析机代替肾脏过滤血液中的废物和多余水分"
          }
    ],
    scienceCard: "透析机就是'人工肾脏'！它把血液从身体里引出来，通过一层特殊的膜过滤掉废物和毒素，再把干净的血送回去。全球有300多万人靠透析维持生命。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: [],
  },

  {
    id: "mrna_vaccine",
    name: "mRNA疫苗·适应性免疫",
    nameEn: "mRNA Vaccine: Adaptive Shield",
    type: "character",
    faction: "tech",
    subType: "medicine",
    set: "BASE",
    cost: 6,
    rarity: "SR",
    atk: 5000,
    hp: 10500,
    factionRequirement: {"faction":"pathogen","count":1,"type":"check","scienceNote":"mRNA疫苗需要分析病原体的基因序列才能设计"},
    skills: [
          {
                "name": "免疫编程",
                "nameEn": "Immune Programming",
                "type": "unique",
                "description": "出场时使所有己方卡获得'免疫标记'：下次受到病原系伤害减半",
                "scienceNote": "mRNA疫苗教会免疫系统识别特定病原体的蛋白质，无需使用活病毒"
          }
    ],
    scienceCard: "mRNA疫苗是医学革命！它不用灭活病毒，而是给身体发一条'指令'（mRNA），让细胞自己制造病毒的一小部分蛋白质，免疫系统认识后就能对付真病毒了。新冠疫苗就是这样做的！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["vaccine","mRNA"],
  },

  {
    id: "nanobot_warrior",
    name: "纳米机器人·微型战士",
    nameEn: "Nanobot: Micro Warrior",
    type: "character",
    faction: "tech",
    subType: "genetech",
    set: "BASE",
    cost: 5,
    rarity: "SSR",
    atk: 5500,
    hp: 5500,
    factionRequirement: {"faction":"tech","count":2,"type":"consume","scienceNote":"纳米机器人的制造需要消耗先进科技资源"},
    skills: [
          {
                "name": "微型精准打击",
                "nameEn": "Nano Precision Strike",
                "type": "unique",
                "description": "攻击时无视守护直接攻击指定目标。攻击病原系卡时 ATK ×1.5",
                "scienceNote": "纳米机器人能在血管中精准定位病原体或癌细胞，执行靶向攻击"
          }
    ],
    scienceCard: "纳米机器人是比细胞还小的微型机器！科学家正在研究让它们在血管里巡逻，精准找到癌细胞并投放药物。虽然还在实验阶段，但未来可能彻底改变医学！",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["nanotechnology","experimental"],
  },

  {
    id: "crispr_editor",
    name: "CRISPR·基因剪刀手",
    nameEn: "CRISPR: Gene Scissors",
    type: "character",
    faction: "tech",
    subType: "genetech",
    set: "BASE",
    cost: 8,
    rarity: "SSR",
    atk: 8000,
    hp: 14000,
    factionRequirement: {"faction":"tech","count":3,"type":"check","scienceNote":"CRISPR基因编辑需要成熟的科技体系支撑"},
    skills: [
          {
                "name": "基因编辑",
                "nameEn": "Gene Edit",
                "type": "unique",
                "description": "将一个敌方卡的 ATK 变为它当前的 HP 值（高攻卡瞬间变弱）",
                "scienceNote": "CRISPR能精确剪切和编辑任何生物的DNA，像Word编辑文档一样修改基因"
          }
    ],
    scienceCard: "CRISPR是2020年诺贝尔化学奖的发明！它就像DNA的'剪刀'和'胶水'——能精确剪掉有问题的基因片段，换上正确的。科学家已经用它治好了镰刀细胞贫血症。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["gene_editing","nobel_prize"],
  },

  {
    id: "ai_doctor",
    name: "AI医生·智慧诊疗",
    nameEn: "AI Doctor: Intelligent Healer",
    type: "character",
    faction: "tech",
    subType: "genetech",
    set: "BASE",
    cost: 9,
    rarity: "SSR",
    atk: 10000,
    hp: 15000,
    factionRequirement: {"faction":"tech","count":3,"type":"check","scienceNote":"AI医疗系统需要大量科技基础设施和数据支撑"},
    skills: [
          {
                "name": "智能诊疗",
                "nameEn": "AI Diagnosis & Treatment",
                "type": "unique",
                "description": "出场时为所有己方卡选择最优行动：ATK 最高的获得迅击，HP 最低的恢复 5000 HP",
                "scienceNote": "AI能在几秒内分析数百万份病例数据，给出最优治疗方案"
          }
    ],
    scienceCard: "AI已经在很多方面超越了人类医生！Google DeepMind的AI能在眼底照片中发现50多种眼病，准确率超过眼科专家。未来AI和人类医生合作，能拯救更多生命。",
    evolutionFrom: null,
    evolutionTo: null,
    tags: ["artificial_intelligence","future_tech"],
  },

  // ============================================================
  // 🌊 Phase 2 能量主线（OCEAN 海洋深渊 / 🔬 MICRO 微观战场）
  //    自养 vs 异养第一性原理：蓝细菌→叶绿体→线粒体→眼虫→深海管虫
  // ============================================================
  {
    id: "tube_worm_vent", name: "深海管虫·热泉炼金师", nameEn: "Giant Tube Worm: Vent Alchemist",
    type: "character", faction: "nature", subType: "invertebrate_other", set: "OCEAN",
    cost: 5, rarity: "SSR", atk: 1500, hp: 8000,
    factionRequirement: { faction: "nature", count: 2, type: "check", scienceNote: "深海热泉的化能合成生态需要稳定的环境基础支撑——身边得有其他自然系生命，才撑得起这片黑暗里的绿洲" },
    skills: [
      { name: "细菌厨房", nameEn: "Chemosynthetic Bounty", type: "unique", description: "回合结束时，自身回复 2000 HP，并为其他自然系友方卡各回复 1000 HP", scienceNote: "管虫体内住着细菌，它们靠海底硫化氢里的化学能造食物（化能合成），不靠阳光。化能合成是整个深海热泉生态的能量起点，所以表现为持续滋养自然系队友" },
    ],
    scienceCard: "在两千米深的海底，太阳光一点都照不到，却有一片热闹的'绿洲'——深海管虫就住在这里。它没有嘴也没有肚子，全靠体内住着的细菌！海底裂缝会喷出一种叫硫化氢、有臭鸡蛋味的气体，这些细菌不晒太阳，而是把硫化氢当作'电池'，从里面取出能量来造食物，喂饱管虫。我们常说'万物生长靠太阳'，但管虫证明：能量不一定来自阳光，化学反应也能养活生命！",
    evolutionFrom: null, evolutionTo: null,
    tags: ["marine", "deep_sea", "annelid", "chemosynthesis", "symbiosis"],
  },
  {
    id: "cyanobacteria_oxygen", name: "蓝细菌·地球第一口氧气", nameEn: "Cyanobacteria: Oxygen Pioneer",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 4, rarity: "SSR", atk: 1500, hp: 6000,
    factionRequirement: { faction: "nature", count: 2, type: "check", scienceNote: "蓝细菌产生的氧气让需氧生命成为可能，它的力量需要一个有生命的生态系统才能发挥——所以要求弃牌堆中已有 2 张自然系卡曾经存在" },
    skills: [
      { name: "大氧化事件", nameEn: "Great Oxidation Event", type: "unique", description: "出场时，己方最多 3 张自然系卡永久 ATK +1000", scienceNote: "蓝细菌很早就会产氧光合作用，到约24亿年前氧气在海洋和大气里大量积累，史称'大氧化事件'。氧气让靠呼吸获能的生物可以爆发出更大能量，整个生命世界从此变强——这正是全体自然系永久增益的科学原型" },
      { name: "阳光造氧", nameEn: "Oxygenic Photosynthesis", type: "unique", description: "每回合结束时，为己方所有自然系卡回复 500 HP", scienceNote: "蓝细菌是地球上最早会'产氧光合作用'的生物：用阳光+水+二氧化碳造糖，同时放出氧气。它持续不断地为整个生态供氧供能，所以表现为每回合给自然系队友回血" },
    ],
    scienceCard: "蓝细菌（旧称蓝藻）是地球上的第一台'造氧小机器'。第一件大事：它很早（早到约25–30亿年前）就学会了用阳光造糖、放出氧气——这叫'产氧光合作用'。在它出现之前，空气里几乎没有氧气；是它把氧气一点点灌满了海洋和天空，不过氧气真正灌满是更晚的事，大约24亿年前才发生，科学家叫它'大氧化事件'，从此靠呼吸氧气获得能量的动物才有可能出现。第二件更神奇的事：很久以后，一个大细胞吞下了一只蓝细菌却没消化它，这只蓝细菌就住了下来，变成了植物细胞里负责光合作用的'叶绿体'！所以今天每一片绿叶里，都藏着蓝细菌的后代。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["bacteria", "prokaryote", "photosynthesis", "unicellular", "cyanobacteria"],
  },
  {
    id: "chloroplast_solar_forge", name: "叶绿体·阳光熔炉", nameEn: "Chloroplast: Solar Forge",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 6, rarity: "SSR", atk: 2000, hp: 10000,
    factionRequirement: { faction: "nature", count: 2, type: "check", scienceNote: "叶绿体只存在于植物和藻类的细胞里，需要场上有自然系生命才能发挥光合作用" },
    skills: [
      { name: "光合爆发", nameEn: "Photosynthesis Burst", type: "unique", description: "出场时，本回合立即获得 +2 能量（不进 Power Bank）", scienceNote: "叶绿体把阳光的能量装进糖分子里，是植物给整个细胞供能的源头——它一上场就把储备的阳光能量释放出来" },
      { name: "糖分供养", nameEn: "Sugar Provision", type: "unique", description: "每回合结束时，为所有自然系友方卡回复 500 HP", scienceNote: "叶绿体造出的糖会运送到植物全身，养活根、茎、花——所以它喂养的是整株植物，而不只是自己" },
    ],
    scienceCard: "叶绿体是植物细胞里的绿色小工厂！里面的叶绿素像无数张小手，抓住阳光，把阳光+水+空气里的二氧化碳变成糖和氧气——这就是光合作用。你吃的米饭、动物吃的草，能量都是从这一步开始的。最神奇的是：很久很久以前，叶绿体本来是一只会晒太阳造糖的小细菌（蓝细菌），被大细胞一口吞下却没被消化，反而住下来一起干活，直到今天——这叫'内共生'。植物细胞里的线粒体也是这样被吞下来的另一种细菌哦！",
    evolutionFrom: null, evolutionTo: null,
    tags: ["organelle", "endosymbiosis", "plant", "photosynthesis"],
  },
  {
    id: "euglena", name: "眼虫·两边都占的小机灵", nameEn: "Euglena: The Fence-Sitter",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 3, rarity: "SSR", atk: 2000, hp: 4000,
    factionRequirement: { faction: "nature", count: 1, type: "check", scienceNote: "眼虫的光合模式需要有阳光的生态环境——身边得有其他自然系生命，它才能安心晒太阳自给自足" },
    skills: [
      { name: "晒太阳回血", nameEn: "Photosynthesis Recovery", type: "unique", description: "回合结束时，自己回复 1000 HP（自养：用阳光自己造食物）", scienceNote: "眼虫体内有叶绿体，有光时就像植物一样进行光合作用，用阳光+水+二氧化碳自己造出糖，不靠吃别人也能活" },
      { name: "缺光开饭", nameEn: "Engulf Mode", type: "unique", description: "攻击 HP 低于一半的敌方卡时，额外造成 1500 伤害（异养：缺光时去吸食养分）", scienceNote: "没光的时候眼虫就切换成'异养'：甩动长鞭毛游过去，吸收水里溶解的有机养分，也能吞下小颗粒当饭吃" },
    ],
    scienceCard: "眼虫是个'两边都占'的小机灵鬼（大人叫它'骑墙派'）：有阳光时，它用身体里的叶绿体光合作用，像植物一样自己造食物（这叫'自养'）；天一黑没光了，它就甩动一根长鞭毛游来游去，把水里能吃的小碎渣和更小的微生物吸收、吞下来当饭吃（这叫'异养'）。它头上还有个红色的'眼点'专门感光，帮它找到亮的地方。植物只会自养、动物只会异养，眼虫却两样都行——它就站在'自养'和'异养'这条大分界线上，是研究生命怎么获取能量的活教材。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["protist", "unicellular", "flagellate", "mixotroph", "euglenid"],
  },

  // ============================================================
  // 🌊🔬 Phase 2 第二批（OCEAN 海洋深渊 / MICRO 微观战场）
  // ============================================================
  {
    id: "anglerfish", name: "安康鱼·深海钓灯", nameEn: "Anglerfish: Abyssal Lantern",
    type: "character", faction: "nature", subType: "fish", set: "OCEAN",
    cost: 3, rarity: "SR", atk: 2000, hp: 4500, factionRequirement: null,
    skills: [
      { name: "诱饵钓灯", nameEn: "Luring Lantern", type: "unique", description: "守护：本卡在场时，对手只能攻击本卡（头顶发光小灯笼吸引所有目光）", scienceNote: "安康鱼头顶有一根像钓竿的小灯笼（叫做拟饵 esca），里面住着会发光的共生细菌。在漆黑的深海里，这盏灯会把好奇的小鱼引到它嘴边——所有注意力都被那点光吸过去，所以表现为守护：敌人只盯着它打。" },
      { name: "一口吞噬", nameEn: "Gulp Trap", type: "unique", description: "攻击时，使被攻击的敌方卡陷入沉睡 1 回合（被灯光迷住、一口被吞，下回合无法行动）", scienceNote: "猎物被灯光引到跟前的一瞬间，安康鱼张开巨口、制造强大水流把猎物连水一起吸进嘴里，整个过程快到猎物来不及反应。游戏里表现为：被它咬中的敌人像被定住一样，下回合动不了。" },
    ],
    scienceCard: "我们说的是住在深海里的安康鱼（学名鮟鱇，属于角鮟鱇一类），和你在菜市场见到的安康鱼是亲戚，但本领很不一样！深海两千米下一片漆黑，它却自带一盏小灯笼。这盏灯长在它头顶，像一根钓鱼竿。灯里住着一群会发光的细菌。细菌用一种叫荧光素酶的特殊蛋白发光。这种不靠发热就能发出的光，叫做生物发光。鱼给细菌住的地方和食物，细菌帮鱼发光引猎物——这种互相帮忙叫共生。它还能控制送给灯笼的氧气多少，像开关一样让灯一闪一闪。小鱼好奇地游过来，安康鱼张开大嘴咕咚一口就吞下去！还有个深海冷知识：因为深海又黑又空旷，同伴太难遇到了，所以小小的雄鱼一旦找到雌鱼，就会一辈子挂在雌鱼身上、和她长在一起，再也不分开——这是动物界最特别的相处方式之一。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["fish", "deep_sea", "bioluminescent", "symbiosis", "marine", "predator"],
  },
  {
    id: "sperm_whale", name: "抹香鲸·深渊潜猎者", nameEn: "Sperm Whale: Abyss Stalker",
    type: "character", faction: "nature", subType: "mammal", set: "OCEAN",
    cost: 6, rarity: "SSR", atk: 6000, hp: 8000,
    factionRequirement: { faction: "nature", count: 2, type: "check", scienceNote: "抹香鲸是深海食物链顶端的猎手，需要一个完整的海洋生态（大王乌贼等猎物）才能存活" },
    skills: [
      { name: "极限深潜", nameEn: "Abyssal Dive", type: "unique", description: "出场时潜入漆黑深渊，1 回合内不能被选为攻击目标（隐身）", scienceNote: "抹香鲸是潜得最深的哺乳动物，能一口气下潜超过 2000 米、屏息约 90 分钟。它的身体像装了很多小氧气罐，把氧气慢慢省着用，还会放慢心跳——所以能在黑暗深海待很久" },
      { name: "回声定位猎杀", nameEn: "Echo Hunt Strike", type: "unique", description: "出场时对敌方 HP 最低的一张卡造成 2500 点伤害", scienceNote: "漆黑深海里看不见，抹香鲸就用头部发出'咔哒'声——动物界最响的声音，比喷气式飞机起飞还响——声音碰到猎物弹回来，它就靠回声锁定并猎杀大王乌贼" },
    ],
    scienceCard: "抹香鲸是潜得最深的哺乳动物，能一口气下潜 2000 多米、屏息约 90 分钟，到漆黑的深海里猎杀大王乌贼！海里黑得什么都看不见，它就用头部发出'咔哒'声——这是动物界最响的声音，比喷气式飞机起飞还响！声音碰到猎物弹回来，它一听回声就知道乌贼在哪，这叫回声定位。它还拥有地球上最大的大脑。抹香鲸的皮肤上常常布满大王乌贼吸盘留下的圆形伤疤，那是深海搏斗的勋章！",
    evolutionFrom: null, evolutionTo: null,
    tags: ["mammal", "marine", "predator", "deep_sea", "echolocation"],
  },
  {
    id: "clownfish_anemone", name: "小丑鱼·海葵之家", nameEn: "Clownfish: Anemone Home",
    type: "character", faction: "nature", subType: "fish", set: "OCEAN",
    cost: 2, rarity: "SR", atk: 1000, hp: 3000, factionRequirement: null,
    skills: [
      { name: "钻进触手", nameEn: "Tentacle Shelter", type: "unique", description: "出场时，看其他队友的血条，给剩下那一截最短的队友加 2000 点护盾。一样短时选最左边的。", descriptionEn: "On play, give 2,000 shield to the other ally with the lowest percentage of health left. Ties go to the leftmost ally.", scienceNote: "小丑鱼身上裹着一层特别厚的黏液（比别的鱼厚 3-4 倍），让海葵的毒刺把它'认成自家人'不发射。于是它能钻进海葵的触手丛里躲天敌——就像给自己披了一层护盾，游戏里表现为给最虚弱的队友加盾。" },
      { name: "海葵蜇人", nameEn: "Anemone Sting", type: "unique", description: "被攻击时，对攻击者反击造成 1000 点伤害", scienceNote: "海葵的触手上长满'刺细胞'，像无数支微型毒针。小丑鱼帮海葵赶走啃食者、清理垃圾、用粪便给它'施肥'、游动带来氧气和食物碎屑；作为回报，海葵的毒刺替小丑鱼蜇退靠近的敌人——这是双方互相帮忙的互利共生。" },
    ],
    scienceCard: "小丑鱼和海葵是大海里最有名的'好搭档'！海葵的触手上长满会射毒针的'刺细胞'，别的鱼一碰就被蜇。可小丑鱼身上裹着一层特别厚的黏液（比普通鱼厚 3-4 倍，可能还会沾上海葵的黏液当'通行证'），毒刺就把它当自家人、不发射。于是小丑鱼住进触手丛里，天敌不敢追进来。它也没白住：帮海葵赶走专啃触手的蝴蝶鱼、清理垃圾、用粪便当肥料，游动时还带来新鲜氧气和食物碎屑。一个出'房子'，一个出'打扫和保安'，谁也离不开谁——这就是'互利共生'。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["fish", "marine", "reef", "mutualism", "symbiosis"],
  },
  {
    id: "sea_star", name: "海星·断肢重生者", nameEn: "Sea Star: Reborn from a Limb",
    type: "character", faction: "nature", subType: "invertebrate_other", set: "OCEAN",
    cost: 3, rarity: "SR", atk: 1500, hp: 4000, factionRequirement: null,
    skills: [
      { name: "断肢重生", nameEn: "Regenerate", type: "unique", description: "被击败时必定原地复活，以 2000 HP（半血）回到战场（每场限一次，复活后不再拥有技能）", scienceNote: "海星再生力惊人：断掉一条腕能慢慢长回来；如果断腕还带着一小块中央的身体（中央盘），这条腕甚至能独自长成一整只全新的海星。它把'失去一部分'变成'再活一次'，所以表现为被击败后必定复活——而不是看运气。复活后的它就像那只重新长成的、还很脆弱的小海星。" },
      { name: "翻胃消化", nameEn: "Stomach Eversion", type: "unique", description: "击败一张敌方卡后，自身回复 1000 HP（把猎物消化吸收）", scienceNote: "海星吃东西很特别：它把胃从嘴里翻出体外，直接塞进贝壳的缝里就地把猎物消化成糊，再把养分吸回身体。击杀后吸收养分回血，正是这套'体外消化'的写照。" },
    ],
    scienceCard: "海星住在海底，看起来软软的、动作慢吞吞，却藏着超能力！第一，它不靠脚走路，身体下面有几百根细细的'管足'，像无数只小吸盘，一拉一放慢慢挪动。第二，它没有大脑，靠分布在每条腕上的神经网就能感知和行动。第三，也是最神奇的：海星的再生力惊人——断掉一条腕能重新长回来；要是断腕还带着一小块中央的身体，这条腕甚至能独自长成一整只全新的海星！第四，它吃东西时会把胃从嘴里翻出来，塞进贝壳缝里就地把猎物消化掉，再把养分吸回去。慢，不等于弱——海星用'重生'和'怎么也打不死'的本事，在海底活得稳稳的。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["marine", "echinoderm", "invertebrate", "regeneration", "benthic"],
  },
  {
    id: "emperor_penguin", name: "帝企鹅·极地守护", nameEn: "Emperor Penguin: Polar Guardian",
    type: "character", faction: "nature", subType: "bird", set: "OCEAN",
    cost: 4, rarity: "SR", atk: 3500, hp: 6000, factionRequirement: null,
    skills: [
      { name: "抱团取暖", nameEn: "Huddle Warmth", type: "unique", description: "回合结束时，为场上每一张自然系友方卡回复 1000 HP（同伴越多，被暖到的越多）", scienceNote: "南极严冬零下数十度，成百上千只帝企鹅紧紧挤成一团'抱团取暖'，挤在最里面的地方温度能升到约 37℃，比外面暖和得多。挤在一起的同伴越多，能被暖到、熬过严冬的就越多——所以表现为自然系同伴越多，回复的总量越大" },
      { name: "轮流取暖", nameEn: "Rotation Relief", type: "unique", description: "回合结束时，额外为 HP 最低的 1 张友方卡回复 1500 HP（把它换到温暖的内圈）", scienceNote: "抱团时外圈的企鹅最冷，它们会不停往里挤、轮流换到中间取暖，没有谁被一直冻在外面。游戏里表现为每回合把最虚弱的队友'换到内圈'回血" },
    ],
    scienceCard: "帝企鹅是世界上潜得最深的鸟！它能一口气潜到五百多米深的海里抓鱼，最长能憋气超过 20 分钟。冬天的南极冷到零下几十度，成百上千只帝企鹅会紧紧挤成一团'抱团取暖'，挤在最里面的地方温度能升到约 37℃——比外面暖和得多，挤得太热的还要轮流换到外圈透透气，谁也不会被一直冻在外面。最了不起的是企鹅爸爸：妈妈把蛋交给爸爸后就去海里吃东西，爸爸把蛋放在脚背上、用肚皮盖住，站在风雪里孵蛋，差不多四个月不吃一口饭，体重掉掉一半，硬是把宝宝熬到孵出来。这就是大自然里最暖的'守护'。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["bird", "marine", "seabird", "cold_adapted", "diver"],
  },
  {
    id: "slime_mold", name: "黏菌·没有脑子的解题高手", nameEn: "Slime Mold: The Brainless Solver",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 3, rarity: "SSR", atk: 1500, hp: 3500,
    factionRequirement: { faction: "nature", count: 1, type: "check", scienceNote: "黏菌靠把一个个食物点连成网络来'解题'——身边得有别的自然系生命当落脚点和食物点，它的网络才铺得开" },
    skills: [
      { name: "觅食网络", nameEn: "Foraging Network", type: "unique", description: "出场时，每有 1 张其他自然系友方卡，自身永久 ATK +500（连成的网络节点越多，发力越强）", scienceNote: "黏菌会把每个食物点连成一张管道网，连上的节点越多，越能把养分高效地汇到一处发力。所以场上自然系同伴越多，它出场时就长得越强——这是把'多点连网更高效'做成了战斗机制" },
      { name: "越练越强", nameEn: "Trial and Error", type: "unique", description: "每回合开始时，随机让自身 ATK 永久 +500，或回复 500 HP（靠一次次试错把自己调得越来越好）", scienceNote: "黏菌没有大脑也没有神经，却靠'哪条管道流量大就让它变粗、流量小的就退掉'这种简单规则反复试错，一点点把自己调到最好。每回合的随机微调，就是它一次次'试错变强'的过程" },
    ],
    scienceCard: "黏菌是个大怪咖：它既不是动物，也不是真正的真菌，而是一团会爬的'变形虫'类小生物。最不可思议的是——它没有大脑，没有神经，连一个脑细胞都没有，却会'解题'！科学家把它放进迷宫，两头放上食物，它居然能缩成一条连接两头、最近最省事的路线。后来科学家在一张地图上、按东京周边各个城市的位置摆好燕麦片，让黏菌从中间长出去，它连成的网络竟然和工程师花了几十年设计出来的东京地铁网几乎一样好用！它的秘诀很简单：有食物的方向，管道里流得多就长粗；没用的方向就慢慢缩掉。靠这条'哪条路有用就加强哪条'的笨办法反复试错，没有脑子也能找出最聪明的走法。它让科学家重新想：'聪明'到底需不需要一个大脑？",
    evolutionFrom: null, evolutionTo: null,
    tags: ["protist", "slime_mold", "myxomycete", "unicellular", "network", "optimization"],
  },
  {
    id: "diatom", name: "硅藻·玻璃造氧师", nameEn: "Diatom: Glass Oxygen Maker",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 3, rarity: "SR", atk: 1500, hp: 3500, factionRequirement: null,
    skills: [
      { name: "一刻不停造氧", nameEn: "Oxygen Workhorse", type: "unique", description: "每回合结束时，为己方所有自然系卡回复 500 HP", scienceNote: "硅藻是当今海洋里最勤劳的产氧小工：它用阳光、水和二氧化碳光合作用造糖、放出氧气。科学家估计地球上每呼吸 5 口气，大约就有 1 口（约 20%）的氧气来自硅藻这样的海洋浮游植物——它们放出的氧气比全世界的雨林加起来还多。所以它持续不断地为整个生态供氧，表现为每回合给自然系队友回血。" },
      { name: "玻璃铠甲", nameEn: "Glass Armor", type: "unique", description: "出场时，为自己添加 2000 点护盾（玻璃外壳替自己挡伤害）", scienceNote: "硅藻给自己穿了一身用二氧化硅（也就是玻璃、沙子的成分）做成的精致几何外壳，叫'硅壳/壳瓣'。这层玻璃盒子又硬又轻，能挡住想咬它的小动物，研究还发现它能帮硅藻挡掉伤害 DNA 的紫外线——所以游戏里表现为出场就给自己套一层护盾。" },
    ],
    scienceCard: "硅藻是住在海里、湖里的单细胞小藻类，是当今地球最重要的'造氧小机器'之一。它最特别的本领有两个。第一，它会光合作用：用阳光+水+二氧化碳造糖、放出氧气。别看它小，海里到处都是漂在水面上、像植物一样会晒太阳造氧的小家伙们（海洋浮游植物），硅藻就是其中的主力，它们放出的氧气加起来非常惊人——科学家估计地球上大约每 5 口氧气就有 1 口来自硅藻这样的海洋浮游植物，比全世界雨林放的还多；它还像个小仓库一样，把空气里的二氧化碳吸进身体里收起来（大人把这个本领叫'碳汇'）。第二，它给自己穿了一身玻璃外壳：用二氧化硅（玻璃和沙子的成分）做成像花纹一样精致的几何小盒子，又硬又透明，能挡住想吃它的小动物，还能挡紫外线。它是海洋食物网最底层的'饭'，几乎所有海里的动物，能量都要从硅藻这一口光合作用开始往上传。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["microbe", "protist", "phytoplankton", "marine", "photosynthesis", "silica", "diatom", "carbon_sink"],
  },
  {
    id: "tardigrade", name: "水熊虫·隐生不死", nameEn: "Tardigrade: Cryptobiosis",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 3, rarity: "SR", atk: 1500, hp: 5000, factionRequirement: null,
    skills: [
      { name: "缩成小桶", nameEn: "Tun Cryptobiosis", type: "unique", description: "出场时，自身进入隐生状态：免疫一切伤害，持续 2 回合（期间靠'装死'硬扛）。", scienceNote: "缺水或环境恶劣时，水熊虫会把身体脱水、缩成一个圆滚滚的'小桶'(tun)，几乎停止身体里的一切活动，像在装死。这种状态叫'隐生'(cryptobiosis)，能扛住真空、太空辐射、煮沸般的高温，还有冷到比地球上任何地方都冷得多的极冷——表现为一段时间内免疫伤害。" },
      { name: "遇水复活", nameEn: "Rehydration Recovery", type: "unique", description: "每回合结束时，自身回复 1000 HP。", scienceNote: "环境一旦回到有水，缩成小桶的水熊虫会重新吸水'复活'、慢慢恢复活动。这种从极端损伤中自我修复、东山再起的能力，表现为每回合稳定自愈。" },
    ],
    scienceCard: "水熊虫（缓步动物）是地球上有名的'最强生存者'，身长不到 1 毫米，要用显微镜才看得清。它最厉害的本领叫'隐生'：当周围没水、太冷、太热或太危险时，它会把身体里的水排掉、缩成一个圆滚滚的'小桶'，几乎停止身体里的一切活动，像在装死。在这种状态下，它扛得住太空的真空和强辐射、扛得住冷到比地球上任何地方都冷得多的极冷（接近绝对零度，宇宙里最冷的极限）、也能挺过滚烫的高温——科学家真的把水熊虫送上过太空，回来还能活！一旦重新遇到水，它就吸水'醒'过来，继续爬来爬去。要记住：它不是真的'不死'，而是靠'缩起来硬扛、遇水再复活'活成了最顽强的小动物。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["microbe", "tardigrade", "invertebrate", "extremophile", "cryptobiosis"],
  },

  // ============================================================
  // 🌊🔬 Phase 2 第三批（OCEAN 深海奇兵·共生伙伴 / MICRO 单细胞·细胞零件）
  // ============================================================
  {
    id: "hermit_crab", name: "寄居蟹·借壳安家", nameEn: "Hermit Crab: Borrowed Home",
    type: "character", faction: "nature", subType: "arthropod", set: "OCEAN",
    cost: 2, rarity: "R", atk: 1500, hp: 4000, factionRequirement: null,
    skills: [
      { name: "借壳换甲", nameEn: "Shell Swap", type: "unique", description: "出场为自己加2000点护盾", scienceNote: "寄居蟹自己不长硬壳，柔软的肚子很怕被咬。它会找一个空的海螺壳钻进去当'房子'保护自己，身体长大了就换一个更大的壳。这层借来的硬壳像一面盾，替它挡下伤害——所以出场就给自己套一层护盾。" },
    ],
    scienceCard: "寄居蟹是个'租房子'高手！它的肚子软软的、没有硬壳保护，所以专门找别人不要的空螺壳钻进去住，把软肚子藏在里面。等身体慢慢长大、旧壳住不下了，它就得搬家——找一个更大的空壳，飞快地从旧壳挪进新壳。有时候好几只寄居蟹还会排成一队'换房子'：大的换走大壳，留下的壳正好给小一号的住。更妙的是，有的寄居蟹会把会蜇人的海葵驮在自己壳上当'保镖'，海葵帮它吓退敌人，它带着海葵到处找吃的——这是互相帮忙的'互利共生'。寄居蟹告诉我们：保护自己不一定靠自己长盔甲，借用、合作也是大自然的好办法。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["arthropod", "crustacean", "marine", "symbiosis"],
  },
  {
    id: "cleaner_shrimp", name: "清洁虾·海底诊所", nameEn: "Cleaner Shrimp: Reef Clinic",
    type: "character", faction: "nature", subType: "arthropod", set: "OCEAN",
    cost: 3, rarity: "SR", atk: 1500, hp: 4500, factionRequirement: null,
    skills: [
      { name: "清洁站", nameEn: "Cleaning Station", type: "unique", description: "我方回合结束时，看谁的血条剩下那一截最短，就给谁补最多 1000 生命。清洁虾也算，一样短时选最左边的。", descriptionEn: "At the end of your turn, heal the ally with the lowest percentage of health left by up to 1,000. The shrimp can heal itself. Ties go to the leftmost ally.", scienceNote: "清洁虾会在珊瑚礁上开一个固定的'清洁站'。大鱼游过来停下，清洁虾就爬上去，把它们身上的寄生虫、坏死的皮和食物残渣一点点吃掉、清理干净——大鱼变得更健康，清洁虾也吃饱了。所以表现为每回合给最虚弱的队友'做清洁'回血。" },
      { name: "信任休战", nameEn: "Trusted Truce", type: "unique", description: "出场时，解除所有友方卡的负面状态（中毒、沉睡等）", scienceNote: "神奇的是：连凶猛的大鱼、海鳗都会乖乖排队、张大嘴巴让小小的清洁虾钻进嘴里和鳃里清理，绝不把它吃掉——因为有清洁虾帮忙，大家都活得更好，这份'信任休战'是双方的互利共生。清理掉病灶和寄生虫，正像替全队解除负面状态。" },
    ],
    scienceCard: "在珊瑚礁里有一种神奇的'海底诊所'，开诊所的就是清洁虾！它会找一个固定的地方当'清洁站'，挥舞着白色的长触须打招呼：'看病的来排队啦～'。大鱼们就一条接一条游过来，安静地停下、张开嘴巴、撑开鳃盖。清洁虾爬上爬下，把它们身上的寄生虫、坏死的皮、食物残渣统统吃掉，连嘴里、牙缝里都清理得干干净净。最不可思议的是：哪怕是会吃虾的凶猛大鱼、长着尖牙的海鳗，也绝不会趁机一口吞掉清洁虾——因为大家都需要它'看病'，吃掉它就再也没人帮忙清理了。大鱼变健康，清洁虾吃饱饭，谁也离不开谁，这就是互利共生。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["arthropod", "crustacean", "marine", "reef", "mutualism", "symbiosis"],
  },
  {
    id: "giant_squid", name: "大王乌贼·深渊巨怪", nameEn: "Giant Squid: Abyssal Kraken",
    type: "character", faction: "nature", subType: "invertebrate_other", set: "OCEAN",
    cost: 7, rarity: "SSR", atk: 9000, hp: 9000,
    factionRequirement: { faction: "nature", count: 3, type: "check", scienceNote: "大王乌贼是深海食物链高位的巨型掠食者，需要一个完整、繁盛的海洋生态（鱼群、深海生物链）才撑得起这样的庞然大物" },
    skills: [
      { name: "十腕缠击", nameEn: "Ten-Arm Grapple", type: "unique", description: "攻击时，使被攻击的敌方卡麻痹 1 回合（被长长的腕足死死缠住，下回合无法行动）", scienceNote: "大王乌贼有 8 条腕和 2 条更长的'触腕'，触腕末端布满带齿的吸盘，能像套索一样弹出去抓住猎物，再把猎物拉向中央那张坚硬的鹦鹉嘴般的喙。被它缠住的猎物几乎挣不开——所以表现为攻击使敌人麻痹、下回合动不了。" },
      { name: "巨眼夜视", nameEn: "Abyssal Eyesight", type: "unique", description: "攻击 HP 不足一半的敌方卡时，额外造成 2000 伤害（动物界最大的眼睛在弱光中精准锁定虚弱猎物）", scienceNote: "大王乌贼长着动物界最大的眼睛，直径可达 27 厘米、像个篮球！在几乎没有阳光的深海里，超大的眼睛能收集到最微弱的光，帮它发现远处游动的猎物（以及抹香鲸这样的天敌）。看得清，就打得准——尤其是对付已经虚弱的目标。" },
    ],
    scienceCard: "大王乌贼是真实存在的'深海巨怪'，能长到十几米长，比一辆公交车还长！它有 8 条腕和 2 条更长的'触腕'，上面布满带齿的吸盘，中间藏着一张像鹦鹉嘴一样坚硬的喙，用来咬碎食物。它最出名的是那双眼睛——直径能有 27 厘米，像篮球那么大，是整个动物界最大的眼睛！在漆黑的深海里，这么大的眼睛能收集到最微弱的一点光，帮它看清远处的猎物和危险。它最大的对手是抹香鲸：抹香鲸潜到深海猎杀大王乌贼，而大王乌贼会用腕足拼命缠斗反抗——抹香鲸皮肤上那些圆形伤疤，就是大王乌贼吸盘留下的'战斗勋章'。人类很久都只见过它的尸体，直到 2004 年才第一次在深海拍到活的大王乌贼。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["mollusk", "cephalopod", "marine", "deep_sea", "predator", "invertebrate"],
  },
  {
    id: "humpback_whale", name: "座头鲸·泡泡网猎手", nameEn: "Humpback Whale: Bubble-Net Hunter",
    type: "character", faction: "nature", subType: "mammal", set: "OCEAN",
    cost: 6, rarity: "SSR", atk: 4500, hp: 10000,
    factionRequirement: { faction: "nature", count: 2, type: "check", scienceNote: "座头鲸群体协作的'泡泡网'捕食需要伙伴配合，要求场上有完整的自然系生态支撑" },
    skills: [
      { name: "泡泡网", nameEn: "Bubble-Net Feeding", type: "unique", description: "出场时，对所有敌方卡造成 2000 点伤害（一群鲸吐气泡织成网把鱼群围在中间，一起张口吞下）", scienceNote: "座头鲸会几头一起合作捕食：它们一边在水下绕圈游、一边从呼吸孔吐出气泡，无数气泡升起像一张圆圆的'泡泡网'，把小鱼群团团围住、越逼越紧。然后大家一起从下往上冲、张开巨口把鱼群连水一起吞掉——这是动物界少见的群体协作捕猎，所以表现为对全体敌人造成范围伤害。" },
      { name: "鲸歌共鸣", nameEn: "Whale Song", type: "unique", description: "回合结束时，为所有自然系友方卡回复 500 HP（悠长的鲸歌在海里传得很远，联络鼓舞同伴）", scienceNote: "雄座头鲸会唱长达几小时、有结构有'段落'的'鲸歌'，声音能在海里传到很远很远的地方。同一片海域的座头鲸还会一起学唱同一首'流行歌'。这种远距离的声音交流帮它们联络同伴、协调行动——表现为持续鼓舞、回复自然系队友。" },
    ],
    scienceCard: "座头鲸是大海里的'歌唱家'和'团队猎手'。它最拿手的绝活是'泡泡网捕食'：几头座头鲸合作，一边绕着鱼群转圈，一边从鼻孔吐出一串串气泡，气泡升起来围成一张圆圆的'网'，把小鱼困在中间不敢游出去；然后大家一起从下面猛冲上来，张开能装下一整个浴缸水的大嘴，把鱼连水一起吞进去，再用嘴里像梳子一样的'鲸须'把水滤出去、留下小鱼。它还会唱歌——雄座头鲸能连续唱好几个小时，歌声有高有低、像真正的乐曲，能在海里传到几十甚至上百公里外；同一片海的座头鲸还会一起'换新歌'。座头鲸的胸鳍特别长，差不多有身体的三分之一，像一对大翅膀，所以它的英文名意思是'长翅膀的鲸'。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["mammal", "marine", "predator", "cooperative", "vocal"],
  },
  {
    id: "blue_ringed_octopus", name: "蓝环章鱼·剧毒警戒", nameEn: "Blue-Ringed Octopus: Venom Warning",
    type: "character", faction: "nature", subType: "invertebrate_other", set: "OCEAN",
    cost: 3, rarity: "SR", atk: 2000, hp: 2500, factionRequirement: null,
    skills: [
      { name: "致命一咬", nameEn: "Venom Bite", type: "unique", description: "攻击时，使被攻击的敌方卡中毒（每回合 1000 伤害，持续 2 回合）", scienceNote: "蓝环章鱼只有巴掌大，却带着剧毒。它咬一口会注入'河豚毒素'(TTX)——一种比许多动物的毒都猛的神经毒素，能让被咬的猎物动弹不得。游戏里表现为咬中目标后持续中毒掉血。（毒素其实是它体内的共生细菌帮忙制造的。）" },
      { name: "蓝环警戒", nameEn: "Warning Rings", type: "unique", description: "被攻击时，对攻击者反击造成 1000 点伤害（生气时全身亮出蓝环警告：别碰我！）", scienceNote: "平时蓝环章鱼颜色暗淡、不起眼；一旦受到威胁，它身上几十个蓝色圆环会在不到一秒内亮起来、闪烁发光，向捕食者发出明确的警告：'我有剧毒，别碰我！'这种用鲜艳颜色警告敌人的本领叫'警戒色'。谁不听劝硬要碰它，就会受到反击。" },
    ],
    scienceCard: "蓝环章鱼是海里有名的'小不点大魔王'：它只有高尔夫球到巴掌那么大，看起来软软的、人畜无害，却是地球上毒性最强的海洋动物之一。它的唾液里有一种叫'河豚毒素'的神经毒素，毒性极猛，一只小小的蓝环章鱼带的毒据说足以放倒好几个大人，而且目前没有专门的解毒药。最特别的是它的'警告系统'：平时它颜色暗暗的趴着不动，可一旦觉得有危险，全身几十个蓝色的圆环会在不到一秒里突然亮起来、一闪一闪，像在大喊'我有毒，离我远点！'——这种用鲜艳颜色提醒敌人'别碰我'的招数叫'警戒色'，自然界里很多有毒的动物都用它。聪明的做法是：在海边看到漂亮的小蓝环章鱼，千万只能看、不能碰。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["mollusk", "cephalopod", "marine", "venomous", "aposematism"],
  },
  {
    id: "archaea", name: "古菌·极端分子", nameEn: "Archaea: The Extremophile",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 4, rarity: "SR", atk: 2500, hp: 6500, factionRequirement: null,
    skills: [
      { name: "极端生存", nameEn: "Extremophile", type: "unique", description: "回合结束时，自身回复 500 HP（住在滚烫温泉、强酸、死咸盐湖里都不怕）", scienceNote: "很多古菌是'极端微生物'：有的住在快烧开的火山温泉里，有的住在酸得能腐蚀金属的酸湖里，有的住在咸到别的生命都活不了的死咸盐湖里。能在这种地狱般的环境里好好活着、不断修复自己，所以表现为每回合稳定自愈。" },
      { name: "产甲烷", nameEn: "Methanogenesis", type: "unique", description: "出场时，本回合获得 +1 能量（在无氧环境里把简单物质变成甲烷，释放能量）", scienceNote: "有一类古菌叫'产甲烷菌'，住在没有氧气的地方（如沼泽、牛的肚子、垃圾堆深处），靠把氢气和二氧化碳变成甲烷气体来获取能量——这也是沼气、天然气的来源之一。它把环境里的简单物质变成能量，所以表现为出场提供额外能量。" },
    ],
    scienceCard: "古菌是一类特别的小生命，小到要用显微镜才看得见。它长得有点像细菌，但其实是完全不同的一大类——科学家把地球上所有生命分成三大'族'（叫'三域'）：细菌、古菌，还有包括动物、植物、真菌和我们人类在内的'真核生物'。古菌最出名的是'专挑最艰苦的地方住'：有的泡在快烧开的火山温泉里，有的住在酸得能化掉金属的酸水里，有的待在咸得发苦、别的生命全都活不了的死咸盐湖里，还有的藏在没有一点氧气的沼泽和动物肚子里。住在无氧环境里的'产甲烷古菌'，会把简单的气体变成甲烷（沼气）来获得能量。正因为古菌能在这些'极端'环境里活下来，科学家相信：地球最早的生命可能就长得像它们，甚至别的星球上若有生命，也可能是这种'极端分子'的样子。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["microbe", "archaea", "prokaryote", "extremophile", "three_domains"],
  },
  {
    id: "ribosome", name: "核糖体·蛋白质打印机", nameEn: "Ribosome: Protein Printer",
    type: "character", faction: "body", subType: "cellular", set: "MICRO",
    cost: 3, rarity: "SR", atk: 1000, hp: 4500, factionRequirement: null,
    skills: [
      { name: "蛋白质打印", nameEn: "Protein Synthesis", type: "unique", description: "回合结束时，为当前 HP 最低的一张友方卡回复 1000 HP（照基因图纸造出修复用的蛋白质）", scienceNote: "核糖体的工作是照着基因（mRNA）的'图纸'，把一个个氨基酸串成蛋白质。身体里修补伤口、组成新细胞用的都是蛋白质。它源源不断地造出修复用的蛋白，所以表现为持续给最虚弱的队友回血。" },
      { name: "翻译加速", nameEn: "Translation Boost", type: "unique", description: "出场时，为 ATK 最高的一张友方卡 ATK 永久 +1000（造出更多功能蛋白让队友更强壮）", scienceNote: "细胞里干活的'机器'几乎都是蛋白质——肌肉的力量、消化的酶、运氧的血红蛋白，全是蛋白质。核糖体造蛋白的速度越快，细胞就越强。它给主力队友'多造点蛋白'，表现为永久强化其攻击力。" },
    ],
    scienceCard: "核糖体是细胞里的'蛋白质 3D 打印机'，小到要用最厉害的显微镜才看得见，可你身体里的每个细胞都有成千上万台！它的工作特别重要：照着从基因（DNA）抄下来的'图纸'（叫 mRNA），把一个个叫'氨基酸'的小积木按顺序串起来，拼成一条条蛋白质。蛋白质是生命的'万能零件'——你的肌肉、皮肤、头发，帮你消化食物的酶，血液里运送氧气的血红蛋白，统统都是蛋白质做的。可以说，基因是'设计图'，核糖体就是照图施工的'工厂'，没有它，再好的基因图纸也变不成真正能干活的零件。有趣的是，植物细胞和细菌里也都有核糖体——它是几乎所有生命共用的'造蛋白机器'，足见它有多重要。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["organelle", "cellular", "protein_synthesis", "molecular_machine"],
  },
  {
    id: "yeast", name: "酵母·发酵小帮手", nameEn: "Yeast: Fermentation Helper",
    type: "character", faction: "nature", subType: "microbe", set: "MICRO",
    cost: 2, rarity: "R", atk: 1500, hp: 4000, factionRequirement: null,
    skills: [
      { name: "发酵产能", nameEn: "Fermentation", type: "unique", description: "回合开始时，本回合+1能量（发酵产能）", scienceNote: "酵母吃糖，会把糖分解、产生二氧化碳气体和酒精，同时为自己获得能量——这个过程叫'发酵'。面包里的气孔是它放出的二氧化碳撑出来的，酒里的酒精也是它造的。它把糖变成能量，所以表现为每回合提供额外能量。" },
    ],
    scienceCard: "酵母是一种小小的真菌，小到一滴水里能装下好几百万个，可它是人类几千年的好帮手！它最爱吃糖，吃完糖会做两件事：放出二氧化碳气体，还有造出酒精——这个本领叫'发酵'。做面包时，面团里的酵母一边吃糖一边放气，气泡撑得面团鼓鼓的，烤出来才松松软软；酿酒、酿酱油也都靠酵母把糖变成酒精和香味。酵母的繁殖方式也很特别，叫'出芽'：母细胞身上先鼓出一个小芽，小芽慢慢长大，再'啵'地分出去变成一个新酵母，就像吹小泡泡一样。别看它小，科学家还特别喜欢研究它——因为酵母也是由细胞构成、和我们人体细胞有不少相似的地方，是了解生命怎么运转的好'模范生'。",
    evolutionFrom: null, evolutionTo: null,
    tags: ["microbe", "fungus", "yeast", "fermentation", "model_organism"],
  },

];

export default cards;
