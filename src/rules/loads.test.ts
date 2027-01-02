import { expect, it } from 'vitest'
import type { Exercise, Machine } from '../data/types'
import { nextLoad } from './loads'

const machine = (loadStep: number) => ({ loadStep }) as Machine
const dumbbells = (dumbbellLoad: 'one' | 'both') => ({ tool: 'dumbbells', dumbbellLoad }) as Exercise

it.each([
  [6.25, 7.5, 5],
  [7.5, 10, 5],
  [0, 2.5, 0],
  [13, 15, 12.5],
])('with a 2.5 kg step, from %d it goes to %d and %d', (load, up, down) => {
  expect([nextLoad(load, 1, undefined, machine(2.5)), nextLoad(load, -1, undefined, machine(2.5))]).toEqual([up, down])
})

it('follows the step of the machine, decimals included', () => {
  expect(nextLoad(17.5, 1, undefined, machine(1.25))).toBe(18.75)
  expect(nextLoad(0.3, 1, undefined, machine(0.1))).toBe(0.4)
})

it('with dumbbells it goes up by 1 kg until 10 and by 2 kg beyond', () => {
  expect([9, 10, 12, 13].map((load) => nextLoad(load, 1, dumbbells('one')))).toEqual([10, 12, 14, 14])
  expect([12, 11, 10].map((load) => nextLoad(load, -1, dumbbells('one')))).toEqual([10, 10, 9])
  expect(nextLoad(24, 1, dumbbells('both'))).toBe(28)
})
