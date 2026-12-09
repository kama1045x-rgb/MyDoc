const { test } = require('node:test');
const assert = require('node:assert/strict');
const { clinics, initialState, authenticate, listAppointments, availableTimes, book, cancel, saveProtocol } = require('./demo.cjs');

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
  const selection = { clinicId: 'medicaline', serviceId: 'medicaline-consult', day: '2026-12-14', time: '10:30' };
  const booked = book(initialState, 'patient', selection, 'east-visit');
  assert.deepEqual(listAppointments(booked, 'doctor', 'medicaline'), []);
  assert.equal(listAppointments(booked, 'patient', 'north').some(item => item.id === 'east-visit'), false);
  assert.equal(cancel(booked, 'patient', 'north', 'east-visit'), booked);
  const cancelled = cancel(booked, 'patient', 'medicaline', 'east-visit');
  assert.ok(availableTimes(cancelled, 'medicaline', 'medicaline-consult', selection.day).includes('10:30'));
});

test('в каждом городе от четырёх до пяти карточек с указанным источником адреса', () => {
  const visible = clinics.filter(clinic => !clinic.archived);
  const cities = new Set(visible.map(clinic => clinic.city));
  assert.equal(cities.size, 16);
  for (const city of cities) {
    const count = visible.filter(clinic => clinic.city === city).length;
    assert.ok(count >= 4 && count <= 5, city);
  }
  assert.ok(visible.every(clinic => clinic.source?.startsWith('https://')));
  assert.equal(visible.filter(clinic => clinic.visual === 'divera').length, 2);
  assert.equal(visible.filter(clinic => clinic.source.includes('mediker.kz')).length, 2);
});

test('старые записи доступны после скрытия филиала, новые записи закрыты', () => {
  const previous = { id: 'old', clinicId: 'east', serviceId: 'consult', day: '2026-12-14', time: '10:30', status: 'booked' };
  const state = { ...initialState, appointments: [...initialState.appointments, previous] };
  assert.deepEqual(listAppointments(state, 'patient', 'east'), [previous]);
  assert.equal(book(state, 'patient', { ...previous, time: '11:00' }, 'new'), state);
  const cancelled = cancel(state, 'patient', 'east', 'old');
  assert.equal(listAppointments(cancelled, 'patient', 'east')[0].status, 'cancelled');
});
