import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Exercise } from '../types'
import { DEFAULT_THEME, THEMES } from './themes'
import type { Theme } from './themes'

const DEFAULT_EVERY_MIN = 30
const IDLE_RESET_MS = 10 * 60_000
const SNOOZE_MS = 10 * 60_000
const LONG_TURN_MS = 90_000
const LONG_TURN_TOOLS = 3

const EXERCISES: Omit<Exercise, 'headline' | 'theme'>[] = [
  { name: 'Neck Rolls', steps: 'Roll your head slowly in a full circle, 3 times each way.', why: 'Releases screen tension', seated: true },
  { name: 'Wrist Reset', steps: 'Shake out both hands for 10 sec, then make a fist and spread your fingers 5 times.', why: 'Counters typing strain', seated: true },
  { name: 'Eye Rest', steps: 'Look at something about 20 feet (6 m) away for 20 seconds.', why: 'Relaxes the eye muscles that lock up on a close screen', seated: true },
  { name: 'Shoulder Shrugs', steps: 'Lift your shoulders to your ears, hold 3 sec, release. 8 times.', why: 'Drains built-up tension', seated: true },
  { name: 'Shoulder Rolls', steps: 'Roll both shoulders forward 8 times, then back 8 times.', why: 'Opens your chest and fixes posture', seated: true },
  { name: 'Chest Opener', steps: 'Clasp your hands behind your back, squeeze your shoulder blades, hold 30 sec.', why: 'Counters the typing hunch', seated: true },
  { name: 'Box Breathing', steps: 'Inhale 4s · hold 4s · exhale 4s · hold 4s, 4 rounds.', why: 'Lowers cortisol', seated: true },
  { name: 'Seated Spinal Twist', steps: 'Right hand on left knee, turn left. Hold 20 sec, then switch sides.', why: 'Decompresses your spine', seated: true },
  { name: 'Water Walk', steps: 'Walk to get a full glass of water and drink it slowly.', why: 'Hydration plus a movement reset', seated: false },
  { name: 'Micro-Walk', steps: 'Walk around your space for 2 to 3 minutes.', why: 'Blood flow boosts focus', seated: false },
  { name: 'Hip Flexor Stretch', steps: 'Low lunge with your back knee down, hold 45 sec per side.', why: 'Undoes hours of sitting', seated: false },
  { name: 'Standing Quad Stretch', steps: 'Hold one foot to your glute and balance 30 sec per leg.', why: 'Loosens tight hips', seated: false },
  { name: 'Full Desk Reset', steps: 'Shake out your hands, 5 shoulder rolls, 5 neck tilts, 10 calf raises.', why: 'A full-body reset', seated: false },
  { name: 'Glute Squeeze', steps: 'Seated, squeeze your glutes firmly for 5 sec, then release. 10 times.', why: 'Wakes up muscles that sitting turns off', seated: true },
  { name: 'Ankle Circles', steps: 'Lift one foot and circle the ankle 10 times each way, then switch feet.', why: 'Restores circulation in your legs', seated: true },
  { name: 'Palming', steps: 'Rub your palms together until warm, cup them over closed eyes, hold 30 sec.', why: 'Darkness and warmth relax your eyes', seated: true },
  { name: 'Near-Far Focus', steps: 'Focus on a finger 6 inches away, then on something far away. 10 times.', why: 'Loosens eye muscles locked on the screen', seated: true },
  { name: 'Hip Circles', steps: 'Stand with hands on hips and draw big, slow circles. 10 each way.', why: 'Loosens hips stiff from sitting', seated: false },
  { name: 'Desk Push-ups', steps: 'Hands on the desk edge, do 12 to 15 slow incline push-ups.', why: 'Works your chest and arms', seated: false },
  { name: 'Wall Calf Raises', steps: 'Stand near a wall, rise slowly onto your toes, lower slowly. 15 times.', why: 'Pumps blood back up from your legs', seated: false },
  { name: 'Standing Figure-Four', steps: 'Cross one ankle over the other knee, hinge forward at the hips. Hold 45 sec per side.', why: 'Stretches your outer hip', seated: false },
  { name: 'Modified Sun Salutation', steps: '3 slow rounds: stand, fold, lunge, down dog, cobra, down dog, lunge, fold, stand.', why: 'Moves your whole body out of sitting posture', seated: false },
]

const active = atom({ plugin: 'stretch-break', key: 'active' } as const, null)
const status = atom({ plugin: 'stretch-break', key: 'status' } as const, '')

type Streak = { day: string; count: number }

type $ = EngineInterface

let turnStartedAt = 0
let toolsThisTurn = 0

async function num($: $, key: string, fallback: number) {
  return Number((await $.store.get(key)) ?? fallback)
}

async function everyMs($: $) {
  return (await num($, 'everyMin', DEFAULT_EVERY_MIN)) * 60_000
}

function today(now: number) {
  return new Date(now).toDateString()
}

async function todayCount($: $, now: number) {
  const streak = (await $.store.get('streak')) as Streak | undefined
  return streak?.day === today(now) ? streak.count : 0
}

async function themeName($: $) {
  const name = String((await $.store.get('theme')) ?? DEFAULT_THEME)
  return name in THEMES ? name : DEFAULT_THEME
}

async function theme($: $): Promise<Theme> {
  return THEMES[await themeName($)]!
}

async function refreshStatus($: $) {
  const now = await $.clock.now()
  if (await $.store.get('off')) {
    const t = await theme($)
    await update($, status, () => `${t.emoji} ${t.label}s off`)
    return
  }
  const left = (await num($, 'lastBreakAt', now)) + (await everyMs($)) - now
  const count = await todayCount($, now)
  const t = await theme($)
  const when = left > 0 ? `${t.label} in ${Math.ceil(left / 60_000)}m` : `${t.label} due on the next long task`
  const seated = (await $.store.get('seated')) ? ' · seated' : ''
  await update($, status, () => `${t.emoji} ${when}${seated}${count ? ` · ${count} today` : ''}`)
}

async function showBreak($: $, now: number) {
  const shown = await num($, 'shown', 0)
  const pool = (await $.store.get('seated')) ? EXERCISES.filter(x => x.seated) : EXERCISES
  const pick = pool[Math.floor(Math.random() * pool.length)]!
  const t = await theme($)
  const headline = t.headlines[shown % t.headlines.length]!
  await $.store.set('shown', shown + 1)
  const name = await themeName($)
  await update($, active, () => ({ ...pick, headline, theme: name }))
  await $.store.set('lastBreakAt', now)
  void $.ui.notify(pick.steps, { title: `${t.emoji} ${t.label}: ${pick.name}`, key: 'stretch-break' })
  await refreshStatus($)
}

async function maybeBreak($: $) {
  if ((await read($, active)) || (await $.store.get('off'))) return
  const now = await $.clock.now()
  const last = await num($, 'lastBreakAt', 0)
  if (last === 0) {
    await $.store.set('lastBreakAt', now)
    return
  }
  if (now - last < (await everyMs($))) return
  const isRealWork = toolsThisTurn >= LONG_TURN_TOOLS || now - turnStartedAt >= LONG_TURN_MS
  if (isRealWork) await showBreak($, now)
}

async function close($: $, how: 'done' | 'snooze' | 'skip') {
  const now = await $.clock.now()
  if (how === 'done') {
    await $.store.set('streak', { day: today(now), count: (await todayCount($, now)) + 1 })
  }
  if (how === 'snooze') {
    await $.store.set('lastBreakAt', now - (await everyMs($)) + SNOOZE_MS)
  }
  await update($, active, () => null)
  await refreshStatus($)
}

async function onPrompt($: $) {
  const now = await $.clock.now()
  const lastActive = await num($, 'lastActiveAt', now)
  if (now - lastActive >= IDLE_RESET_MS) {
    await $.store.set('lastBreakAt', now)
  }
  await $.store.set('lastActiveAt', now)
  turnStartedAt = now
  toolsThisTurn = 0
  if (await read($, active)) await update($, active, () => null)
  await refreshStatus($)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'stretch',
      description: 'Stretch breaks: now, off, on, <minutes>, seated on|off, theme <name>',
    })
    $.ui.status(undefined)
    $.clock.every(60_000, () => void refreshStatus($))
    await refreshStatus($)
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    await onPrompt($).catch(() => {})
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    toolsThisTurn += 1
    await maybeBreak($).catch(() => {})
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await $.store.set('lastActiveAt', await $.clock.now()).catch(() => {})
    return next(e)
  })

  on('command.run', { command: 'stretch' }, async ($, e) => {
    const [word = '', value] = e.args.trim().split(/\s+/)
    const now = await $.clock.now()
    if (word === 'off') {
      await $.store.set('off', true)
      await update($, active, () => null)
    } else if (word === 'on') {
      await $.store.delete('off')
      await $.store.set('lastBreakAt', now)
    } else if ((word === 'every' && Number(value) >= 1) || Number(word) >= 1) {
      await $.store.set('everyMin', Number(word === 'every' ? value : word))
    } else if (word === 'seated' && (value === 'on' || value === 'off')) {
      if (value === 'on') await $.store.set('seated', true)
      else await $.store.delete('seated')
    } else if (word === 'theme') {
      if (!value || !(value in THEMES)) {
        return { text: `Themes: ${Object.keys(THEMES).join(', ')}. Use /stretch theme ${DEFAULT_THEME}` }
      }
      await $.store.set('theme', value)
    } else if (word === '' || word === 'now') {
      await showBreak($, now)
    } else {
      return { text: 'Use /stretch, /stretch off, /stretch on, /stretch 45, /stretch seated on|off, or /stretch theme <name>' }
    }
    await refreshStatus($)
    const every = await num($, 'everyMin', DEFAULT_EVERY_MIN)
    const mode = `, ${await themeName($)} theme${(await $.store.get('seated')) ? ', seated exercises only' : ''}`
    return { text: (await $.store.get('off')) ? 'Stretch breaks are off.' : `Stretch breaks every ${every} minutes${mode}.` }
  })

  on('ui.render', { component: 'StatusLine' }, async ($, e, next) => {
    const mine = await read($, status)
    if (!mine) return next(e)
    const text = e.props.text ? `${e.props.text}\n${mine}` : mine
    return next({ ...e, props: { ...e.props, text } })
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const card = await read($, active)
    if (!card || e.props.hasSurvey) return next(e)
    const { Box, Text, Button } = $.ui.resolve(e)

    const showFace = (e.viewport?.columns ?? 80) >= 60
    const t = THEMES[card.theme] ?? THEMES[DEFAULT_THEME]!
    const color = (ch: string | undefined) => (ch && ch !== '.' ? (t.palette[ch] ?? null) : null)
    const face = []
    for (let y = 0; y < t.art.length; y += 2) {
      const top = t.art[y] ?? ''
      const below = t.art[y + 1] ?? ''
      const cells = [...top].map((ch, x) => {
        const up = color(ch)
        const down = color(below[x])
        if (!up && !down) return <Text> </Text>
        if (!up) return <Text color={down!}>▄</Text>
        if (!down) return <Text color={up}>▀</Text>
        return <Text color={up} backgroundColor={down}>▀</Text>
      })
      face.push(<Box flexDirection="row" width={16} flexShrink={0}>{cells}</Box>)
    }

    return (
      <Box flexDirection="row" gap="md" borderStyle="round" borderColor={t.border} paddingX={1}>
        {showFace && <Box mono flexDirection="column" width={16} flexShrink={0}>{face}</Box>}
        <Box flexDirection="column" flexShrink={1}>
          <Text bold color={t.accent}>{card.headline}</Text>
          <Text> </Text>
          <Text bold>{card.name}</Text>
          <Text>{card.steps}</Text>
          <Text dimColor>✦ {card.why}</Text>
          <Text> </Text>
          <Text> </Text>
          <Box flexDirection="row" gap="sm">
            <Button key="done" variant="primary" label="Done ✓" onPress={() => close($, 'done')} />
            <Button key="snooze" label="Snooze 10m" onPress={() => close($, 'snooze')} />
            <Button key="skip" label="Skip" onPress={() => close($, 'skip')} />
          </Box>
        </Box>
      </Box>
    )
  })
}
