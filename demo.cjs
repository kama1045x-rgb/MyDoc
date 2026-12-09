const clinics = [
  { id: 'north', name: 'Северная клиника', address: 'Петропавловск · филиал «Центр»', services: [
    { id: 'therapy', name: 'Приём терапевта', clinician: 'Алия Тестова', times: ['09:30', '11:00', '14:30'] },
    { id: 'ultrasound', name: 'УЗИ', clinician: 'Марат Примеров', times: ['10:00', '12:00', '15:30'] },
  ] },
  { id: 'east', name: 'Восточная клиника', address: 'Петропавловск · филиал «Восток»', services: [
    { id: 'consult', name: 'Приём врача общей практики', clinician: 'Дана Тестова', times: ['10:30', '13:00', '16:00'] },
  ] },
];
const accounts = {
  patient: { phone: '7000000001', password: 'demo123', name: 'Анна Примерова', clinicIds: ['north', 'east'] },
  doctor: { phone: '7000000002', password: 'demo123', name: 'Тестовый врач', clinicIds: ['north'] },
};
const days = ['2026-12-14', '2026-12-15', '2026-12-16'];
const initialState = {
  appointments: [
    { id: 'prior', clinicId: 'north', serviceId: 'therapy', day: '2026-12-08', time: '11:00', status: 'completed' },
    { id: 'upcoming', clinicId: 'north', serviceId: 'therapy', day: days[0], time: '09:30', status: 'booked' },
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
  const service = clinics.find(item => item.id === clinicId)?.services.find(item => item.id === serviceId);
  if (!days.includes(day) || !service) return [];
  return service.times.filter(time => !state.appointments.some(item =>
    item.id !== exceptId && item.status !== 'cancelled' && item.clinicId === clinicId &&
    item.serviceId === serviceId && item.day === day && item.time === time));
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
module.exports = { clinics, accounts, days, initialState, authenticate, canAccess, listAppointments, availableTimes, book, cancel, saveProtocol };
