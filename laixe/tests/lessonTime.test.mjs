import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessonCountedMinutes, sumCountedMinutes } from '../src/lib/lessonTime.js'

test('actualMin > 0 thi dung actualMin', () => {
  assert.equal(lessonCountedMinutes({ actualMin: 45, durationMin: 60 }), 45)
})

test('actualMin = 0 thi roi ve durationMin', () => {
  assert.equal(lessonCountedMinutes({ actualMin: 0, durationMin: 60 }), 60)
})

test('thieu actualMin thi dung durationMin', () => {
  assert.equal(lessonCountedMinutes({ durationMin: 90 }), 90)
})

test('ca hai bang 0 thi 0', () => {
  assert.equal(lessonCountedMinutes({ actualMin: 0, durationMin: 0 }), 0)
})

test('sumCountedMinutes cong dung tung buoi', () => {
  assert.equal(sumCountedMinutes([{ actualMin: 45, durationMin: 60 }, { actualMin: 0, durationMin: 60 }]), 105)
})

test('sumCountedMinutes voi mang rong hoac khong hop le', () => {
  assert.equal(sumCountedMinutes([]), 0)
  assert.equal(sumCountedMinutes(null), 0)
})
