const clinicDirectory = require('./clinicDirectory.cjs');
const verifiedClinics = require('./verifiedClinics.cjs');

const catalogServices = [
  { id: 'general', name: 'Демо-приём терапевта', clinician: 'Врач демо-приёма', hours: ['09:00', '15:30'] },
  { id: 'checkup', name: 'Демо-консультация', clinician: 'Врач демо-консультации', hours: ['10:00', '16:00'] },
];

const clinics = [
  { id: 'north', name: 'DiVera', city: 'Петропавловск', visual: 'divera', source: 'https://divera.kz/ru?writecityincookie=7', address: 'Петропавловск, ул. Ч. Валиханова, 11', services: [
    { id: 'therapy', name: 'Приём терапевта', clinician: 'Алия Тестова', hours: ['09:30', '14:30'] },
    { id: 'ultrasound', name: 'УЗИ', clinician: 'Марат Примеров', hours: ['10:00', '15:30'] },
    { id: 'pediatrics', name: 'Приём педиатра', clinician: 'Айжан Демо', hours: ['09:00', '15:00'] },
    { id: 'cardiology', name: 'Приём кардиолога', clinician: 'Ерлан Демо', hours: ['10:30', '16:00'] },
    { id: 'ent', name: 'Приём ЛОР-врача', clinician: 'Дарья Демо', hours: ['09:30', '16:00'] },
    { id: 'blood', name: 'Общий анализ крови', clinician: 'Медсестра Амина Демо', hours: ['08:00', '12:00'] },
    { id: 'ecg', name: 'ЭКГ', clinician: 'Ерлан Демо', hours: ['10:30', '16:00'] },
  ] },
  { id: 'east', archived: true, name: 'Uniserv (старое демо)', city: 'Петропавловск', visual: 'uniserv', address: 'Адрес не подтверждён', services: [
    { id: 'consult', name: 'Приём врача общей практики', clinician: 'Дана Тестова', hours: ['10:30', '16:00'] },
    { id: 'east-pediatrics', name: 'Приём педиатра', clinician: 'Асем Демо', hours: ['09:00', '14:00'] },
    { id: 'east-ent', name: 'Приём ЛОР-врача', clinician: 'Виктор Демо', hours: ['10:00', '15:00'] },
    { id: 'east-eye', name: 'Приём офтальмолога', clinician: 'Лаура Демо', hours: ['11:00', '17:00'] },
    { id: 'east-ultrasound', name: 'УЗИ', clinician: 'Руслан Демо', hours: ['09:00', '14:30'] },
    { id: 'east-blood', name: 'Общий анализ крови', clinician: 'Медсестра Элина Демо', hours: ['08:00', '12:00'] },
  ] },
  { id: 'medicaline', name: 'Medicaline', city: 'Петропавловск', visual: 'medicaline', source: 'https://www.google.com/maps?cid=2867327815370540667', address: 'Петропавловск, ул. Панфилова, 84', services: [
    { id: 'medicaline-consult', name: 'Приём врача общей практики', clinician: 'Амина Демо', hours: ['09:00', '15:30'] },
    { id: 'medicaline-pediatrics', name: 'Приём педиатра', clinician: 'Асель Демо', hours: ['10:00', '16:00'] },
    { id: 'medicaline-ecg', name: 'ЭКГ', clinician: 'Рустам Демо', hours: ['09:30', '14:30'] },
    { id: 'medicaline-blood', name: 'Общий анализ крови', clinician: 'Медсестра Айгуль Демо', hours: ['08:00', '11:30'] },
  ] },
  ...[...clinicDirectory, ...verifiedClinics].map(clinic => ({ ...clinic, services: catalogServices })),
];
const accounts = {
  patient: { phone: '7000000001', password: 'demo123', name: 'Анна Примерова', clinicIds: clinics.map(clinic => clinic.id) },
  doctor: { phone: '7000000002', password: 'demo123', name: 'Тестовый врач', clinicIds: ['north'] },
};
const firstDay = '2026-12-14';
const lastDay = '2027-03-14';

function isBookingDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < firstDay || day > lastDay) return false;
  return new Date(day).toISOString().slice(0, 10) === day;
}
function toMinutes(time) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}
function stepTime(time, change) {
  const minutes = toMinutes(time) + change;
  return [Math.floor(minutes / 60), minutes % 60].map(value => String(value).padStart(2, '0')).join(':');
}
const initialState = {
  appointments: [
    { id: 'prior', clinicId: 'north', serviceId: 'therapy', day: '2026-12-08', time: '11:00', status: 'completed' },
    { id: 'upcoming', clinicId: 'north', serviceId: 'therapy', day: firstDay, time: '09:30', status: 'booked' },
  ],
  protocols: { prior: { observation: 'Тестовый осмотр для демонстрации истории посещений.', summary: 'Пример заполненного протокола.' } },
};

function authenticate(role, phone, password) {
  const account = accounts[role];
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 11 && /^[78]/.test(digits) ? digits.slice(1) : digits;
  return account && account.phone === normalized && account.password === password;
}
function canAccess(role, clinicId) {
  return accounts[role]?.clinicIds.includes(clinicId) ?? false;
}
function listAppointments(state, role, clinicId) {
  if (!canAccess(role, clinicId)) return [];
  return state.appointments.filter(item => item.clinicId === clinicId)
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
}
function availableTimes(state, clinicId, serviceId, day, exceptId) {
  const clinic = clinics.find(item => item.id === clinicId);
  const service = clinic?.services.find(item => item.id === serviceId);
  if (clinic?.archived || !isBookingDay(day) || !service) return [];
  const [start, end] = service.hours;
  const slots = Array.from({ length: (toMinutes(end) - toMinutes(start)) / 30 + 1 },
    (_, index) => stepTime(start, index * 30));
  return slots.filter(time => !state.appointments.some(item =>
    item.id !== exceptId && item.status !== 'cancelled' && item.clinicId === clinicId &&
    clinic.services.find(entry => entry.id === item.serviceId)?.clinician === service.clinician && item.day === day && item.time === time));
}
function book(state, role, selection, id) {
  const { clinicId, serviceId, day, time } = selection;
  if (role !== 'patient' || !canAccess(role, clinicId) ||
      !availableTimes(state, clinicId, serviceId, day).includes(time)) return state;
  return { ...state, appointments: [...state.appointments, { id, clinicId, serviceId, day, time, status: 'booked' }] };
}
function cancel(state, role, clinicId, id) {
  if (role !== 'patient' || !listAppointments(state, role, clinicId).some(item => item.id === id && item.status === 'booked')) return state;
  return { ...state, appointments: state.appointments.map(item => item.id === id ? { ...item, status: 'cancelled' } : item) };
}
function saveProtocol(state, role, clinicId, id, fields) {
  if (role !== 'doctor' || !listAppointments(state, role, clinicId).some(item => item.id === id && item.status !== 'cancelled') ||
      !fields.observation.trim() || !fields.summary.trim()) return state;
  return {
    ...state,
    appointments: state.appointments.map(item => item.id === id ? { ...item, status: 'completed' } : item),
    protocols: { ...state.protocols, [id]: { observation: fields.observation.trim(), summary: fields.summary.trim() } },
  };
}
module.exports = { clinics, accounts, firstDay, lastDay, isBookingDay, stepTime, initialState, authenticate, canAccess, listAppointments, availableTimes, book, cancel, saveProtocol };
