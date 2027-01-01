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
])('con scatto di 2,5 kg, da %d passa a %d e a %d', (load, up, down) => {
  expect([nextLoad(load, 1, undefined, machine(2.5)), nextLoad(load, -1, undefined, machine(2.5))]).toEqual([up, down])
})

it('segue lo scatto della macchina anche con i decimali', () => {
  expect(nextLoad(17.5, 1, undefined, machine(1.25))).toBe(18.75)
  expect(nextLoad(0.3, 1, undefined, machine(0.1))).toBe(0.4)
})

it('con i manubri sale di 1 kg fino a 10 e di 2 kg oltre', () => {
  expect([9, 10, 12, 13].map((load) => nextLoad(load, 1, dumbbells('one')))).toEqual([10, 12, 14, 14])
  expect([12, 11, 10].map((load) => nextLoad(load, -1, dumbbells('one')))).toEqual([10, 10, 9])
  expect(nextLoad(24, 1, dumbbells('both'))).toBe(28)
})
