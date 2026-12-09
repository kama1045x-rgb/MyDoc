const { test } = require('node:test');
const assert = require('node:assert/strict');
const { initialState, authenticate, listAppointments, availableTimes, book, cancel, saveProtocol } = require('./demo.cjs');

test('демо-вход проверяет роль и пароль', () => {
  assert.equal(authenticate('patient', '+7 7000000001', 'demo123'), true);
  assert.equal(authenticate('doctor', '+7 7000000001', 'demo123'), false);
  assert.equal(authenticate('patient', '+7 7000000001', 'wrong'), false);
});

test('запись попадает к врачу, протокол появляется у пациента', () => {
  const selection = { clinicId: 'north', serviceId: 'therapy', day: '2026-12-14', time: '11:00' };
  const booked = book(initialState, 'patient', selection, 'visit');
  assert.ok(listAppointments(booked, 'doctor', 'north').some(item => item.id === 'visit'));
  assert.equal(book(booked, 'patient', selection, 'duplicate'), booked);
  const fields = { observation: 'Демо', summary: 'Демо' };
  assert.equal(saveProtocol(booked, 'patient', 'north', 'visit', fields), booked);
  const completed = saveProtocol(booked, 'doctor', 'north', 'visit', fields);
  assert.deepEqual(completed.protocols.visit, fields);
  assert.equal(listAppointments(completed, 'patient', 'north').find(item => item.id === 'visit').status, 'completed');
});

test('записи клиник разделены, отмена освобождает слот', () => {
  const selection = { clinicId: 'east', serviceId: 'consult', day: '2026-12-14', time: '10:30' };
  const booked = book(initialState, 'patient', selection, 'east-visit');
  assert.deepEqual(listAppointments(booked, 'doctor', 'east'), []);
  assert.equal(listAppointments(booked, 'patient', 'north').some(item => item.id === 'east-visit'), false);
  assert.equal(cancel(booked, 'patient', 'north', 'east-visit'), booked);
  const cancelled = cancel(booked, 'patient', 'east', 'east-visit');
  assert.ok(availableTimes(cancelled, 'east', 'consult', selection.day).includes('10:30'));
});
