import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  type Command,
  type DemoData,
  type Scenario,
  initialDemo,
  transition,
} from './model'

type DemoStore = {
  data: DemoData
  generation: number
  /** Condition applied to the next collected period (presenter panel). */
  scenario: Scenario
  setScenario: (scenario: Scenario) => void
  dispatch: (command: Command) => void
  reset: () => void
}
export const useDemoStore = create<DemoStore>()(
  persist(
    (set) => ({
      data: initialDemo(),
      generation: 0,
      scenario: 'healthy',
      setScenario: (scenario) => set({ scenario }),
      dispatch: (command) =>
        set((state) => ({ data: transition(state.data, command) })),
      reset: () =>
        set((state) => ({
          data: initialDemo(),
          scenario: 'healthy',
          generation: state.generation + 1,
        })),
    }),
    {
      name: 'zk-sla-console-v2',
      version: 1,
      partialize: (state) => ({ data: state.data }),
    }
  )
)
