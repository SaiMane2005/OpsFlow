import assert from 'node:assert/strict'
import { test } from 'node:test'
import { incidentActions, personLabel } from '../src/utils/domain.js'

const user = { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', name: 'Current Engineer', role: 'ENGINEER' }
const other = { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', name: 'Other Engineer' }

test('labels populated names and the current user without a directory', () => {
  assert.equal(personLabel(other, user), 'Other Engineer')
  assert.equal(personLabel(user, user), 'Current Engineer (you)')
  assert.equal(personLabel(user._id, user), 'Current Engineer (you)')
})

test('distinguishes unassigned incidents, deleted users, and legacy references', () => {
  assert.equal(personLabel(null, user, 'Unassigned'), 'Unassigned')
  assert.equal(personLabel(null, user), 'Unknown user')
  assert.equal(personLabel({ _id: other._id, name: null }, user, 'Unassigned'), 'Unknown user')
  assert.equal(personLabel(other._id, user, 'Unassigned'), 'Unknown user')
})

test('preserves assignee actions for populated and legacy user references', () => {
  for (const assignedTo of [user, user._id]) {
    assert.equal(incidentActions({ status: 'OPEN', assignedTo }, user).start, true)
    assert.equal(incidentActions({ status: 'IN_PROGRESS', assignedTo }, user).resolve, true)
  }
  assert.equal(incidentActions({ status: 'OPEN', assignedTo: other }, user).start, false)
})
