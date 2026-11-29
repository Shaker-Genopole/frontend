import { describe, expect, it } from 'vitest'
import clips from './clips.json'
import { useCases } from './use-cases'

describe('landing use cases', () => {
  it.each(useCases.map((u) => [u.id, u] as const))(
    '%s has copy for every recorded step',
    (id, useCase) => {
      const clip = clips[id as keyof typeof clips]
      expect(clip.steps.map((s) => s.id)).toEqual(Object.keys(useCase.steps))
      const times = clip.steps.map((s) => s.t)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(Math.max(...times)).toBeLessThan(clip.duration)
    }
  )
})
