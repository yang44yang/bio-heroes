// Only send to explicitly configured services. Never include free text in push notifications.
const labels = {
  stuck: '点不动', reward: '卡牌或奖励不对', connection: '联机断了', display: '画面不对', other: '其他',
  home: '营地', tutorial: '教学', battle: '战斗', lobby: '联机大厅', online: '联机', error: '游戏出错',
  guide: '入门指引', intro: '介绍', play: '练习', main: '出牌', attack: '攻击', place: '放牌',
  target: '选目标', result: '结算', mulligan: '换牌', waiting: '等待',
  classic: '经典', watercolor: '水彩', phone: '手机', tablet: '平板', desktop: '电脑',
}
const rich = content => content ? [{ type: 'text', text: { content } }] : []
const field = content => ({ rich_text: rich(content) })

export function summary({ report: r, ticket }) {
  return [ticket, labels[r.category], labels[r.screen], r.stage, r.turn && '第' + r.turn + '回合',
    labels[r.phase], labels[r.theme], labels[r.device], r.version].filter(Boolean).join(' · ')
}

export function feedbackChannels(env = process.env, request = fetch) {
  const channels = {}
  const post = async (url, body, headers = {}) => {
    const response = await request(url, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(6000),
      headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body),
    })
    if (!response.ok) throw new Error('delivery failed')
    return response.json()
  }
  const source = env.BIO_NOTION_SOURCE
  if (source && env.BIO_NOTION_TOKEN) {
    const notion = (path, body) => post('https://api.notion.com/v1/' + path, body, {
      Authorization: 'Bearer ' + env.BIO_NOTION_TOKEN, 'Notion-Version': '2025-09-03',
    })
    channels.notion = async entry => {
      const { ticket, created, report: r } = entry
      // A previous create may have succeeded even when the response timed out.
      const existing = await notion('data_sources/' + encodeURIComponent(source) + '/query', {
        filter: { property: '反馈编号', rich_text: { equals: ticket } }, page_size: 1,
      })
      if (existing.results.length) return
      const page = await notion('pages', {
        parent: { type: 'data_source_id', data_source_id: source },
        properties: {
          Bug: { title: rich(summary(entry)) }, 反馈编号: field(ticket),
          收到时间: { date: { start: new Date(created).toISOString() } },
          Priority: { select: { name: urgent(r) ? '🟠 High' : '🟡 Medium' } },
          // The tracker may have a wider audience than the private inbox.
          ...(env.BIO_NOTION_INCLUDE_MESSAGE === '1' && r.message
            ? { 'Expected vs Actual': field(r.message) } : {}),
        },
      })
      if (!page.id) throw new Error('missing page id')
    }
  }
  if (env.BIO_WECOM_KEY) {
    channels.phone = async (entry, count) => {
      const url = 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=' + encodeURIComponent(env.BIO_WECOM_KEY)
      const result = await post(url, { msgtype: 'text', text: { content: alertText(entry, count) } })
      if (result.errcode !== 0) throw new Error('push failed')
    }
  } else if (env.BIO_TELEGRAM_TOKEN && env.BIO_TELEGRAM_CHAT) {
    channels.phone = async (entry, count) => {
      const url = 'https://api.telegram.org/bot' + env.BIO_TELEGRAM_TOKEN + '/sendMessage'
      const result = await post(url, { chat_id: env.BIO_TELEGRAM_CHAT, text: alertText(entry, count) })
      if (!result.ok) throw new Error('push failed')
    }
  }
  return channels
}

export const urgent = r => ['stuck', 'reward'].includes(r.category)

function alertText(entry, count) {
  const priority = urgent(entry.report) ? '【优先】' : ''
  return priority + '生物英雄传 · ' + summary(entry) + (count > 1 ? ' · 同类共 ' + count + ' 条' : '')
}
