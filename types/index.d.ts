export type Exercise = { name: string; steps: string; why: string; seated: boolean; headline: string; theme: string }

declare module 'claude-code' {
  interface PluginState {
    'stretch-break': { active: Exercise | null; status: string }
  }
}
