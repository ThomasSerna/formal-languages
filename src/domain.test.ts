import { expect, it } from 'vitest'
import { nextId } from './domain'

it('asigna identificadores breves sin colisiones tras eliminar o cargar elementos', () => {
  const states = [{ id: 'q2' }, { id: 'q3' }]
  expect(nextId(states, 'q')).toBe('q4')
  expect(states).toEqual([{ id: 'q2' }, { id: 'q3' }])

  const rules = [{ id: 'ac22b0d7-55b3-47ed-abe4-fe7c40748a40' }]
  rules.push({ id: nextId(rules, 'c') })
  expect(nextId(rules, 'c')).toBe('c2')
})
