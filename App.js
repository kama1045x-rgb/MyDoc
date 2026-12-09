import BookingCalendar from './BookingCalendar';
import ClinicPicker from './ClinicPicker';
import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Intro, { Emblem } from './Intro';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { accounts, clinics, firstDay, stepTime, initialState, authenticate, canAccess, listAppointments, availableTimes, book, cancel, saveProtocol } from './demo.cjs';

const blue = '#254bdc';
const ink = '#172347';
const muted = '#526387';
const border = '#e2e8f5';
const storageKey = 'mydoc-demo-state-v1';
const labels = { booked: 'Подтверждена', completed: 'Завершён', cancelled: 'Отменена' };
const formatDay = (day) => new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(day));

function Icon({ name, size = 22, color = blue }) {
  return <Ionicons name={name} size={size} color={color} aria-hidden accessibilityElementsHidden importantForAccessibility="no" />;
}
function Button({ children, onPress, secondary = false, disabled = false, icon }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.secondary, (disabled || pressed) && s.dim]}>
    {icon && <Icon name={icon} size={19} color={secondary ? blue : '#fff'} />}
    <Text style={[s.buttonText, secondary && s.secondaryText]}>{children}</Text>
  </Pressable>;
}
function Choice({ children, active, onPress }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress} style={[s.choice, active && s.active]}>
    <Text style={[s.choiceText, active && s.activeText]}>{children}</Text>
  </Pressable>;
}
function Field({ label, ...props }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} placeholderTextColor="#657495" style={[s.input, props.multiline && s.multiline]} {...props} />
  </View>;
}
function Tile({ icon, title, description, onPress }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.tile, pressed && s.dim]}>
    <View style={s.tileIcon}><Icon name={icon} /></View>
    <View style={s.grow}><Text style={s.tileTitle}>{title}</Text><Text style={s.body}>{description}</Text></View>
    <Icon name="chevron-forward" size={18} color={muted} />
  </Pressable>;
}

function PatientProfile({ profile, onSave }) {
  const [lastName, setLastName] = useState(profile?.lastName ?? '');
  const [firstName, setFirstName] = useState(profile?.firstName ?? '');
  const [middleName, setMiddleName] = useState(profile?.middleName ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [language, setLanguage] = useState(profile?.language ?? 'Русский');
  const [error, setError] = useState('');

  function save() {
    const details = {
      lastName: lastName.trim(), firstName: firstName.trim(),
      middleName: middleName.trim(), city: city.trim(), language,
    };
    if (!details.lastName || !details.firstName || !details.city) {
      setError('Заполните фамилию, имя и город.');
      return;
    }
    onSave(details);
  }

  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.h1}>{profile ? 'Личные данные' : 'Анкета пациента'}</Text>
    <Text style={s.body}>{profile ? 'Обновите данные профиля.' : 'Заполните анкету, чтобы открыть личный кабинет.'}</Text>
    <Text style={s.body}>Для демо используйте вымышленные данные. Анкета сохраняется на этом устройстве.</Text>
    <Field label="Фамилия" value={lastName} onChangeText={setLastName} autoCapitalize="words" maxLength={60} />
    <Field label="Имя" value={firstName} onChangeText={setFirstName} autoCapitalize="words" maxLength={60} />
    <Field label="Отчество (необязательно)" value={middleName} onChangeText={setMiddleName} autoCapitalize="words" maxLength={60} />
    <Field label="Город" value={city} onChangeText={setCity} autoCapitalize="words" maxLength={80} />
    <Text style={s.label}>Предпочитаемый язык общения</Text>
    <View style={s.row}>
      {['Русский', 'Қазақша'].map(value =>
        <Choice key={value} active={value === language} onPress={() => setLanguage(value)}>{value}</Choice>)}
    </View>
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button onPress={save}>{profile ? 'Сохранить изменения' : 'Сохранить и войти'}</Button>
  </View>;
}

export default function App() {
  const standalone = Platform.OS === 'web' && /^\/intro\/?$/.test(globalThis.location?.pathname ?? '');
  const [showIntro, setShowIntro] = useState(true);
  const finishIntro = useCallback(() => setShowIntro(false), []);
  return <SafeAreaProvider>
    {showIntro ? <Intro standalone={standalone} onFinish={finishIntro} /> :
      <SafeAreaView style={s.root}><MyDoc /></SafeAreaView>}
  </SafeAreaProvider>;
}

function MyDoc() {
  const [state, setState] = useState(initialState);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [loginRole, setLoginRole] = useState('patient');
  const [role, setRole] = useState(null);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [clinicId, setClinicId] = useState('north');
  const [page, setPage] = useState('home');
  const [serviceId, setServiceId] = useState('therapy');
  const [day, setDay] = useState(firstDay);
  const [time, setTime] = useState('');
  const [recordId, setRecordId] = useState(null);
  const [observation, setObservation] = useState('');
  const [summary, setSummary] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(storageKey).then(value => {
      if (value) {
        const parsed = JSON.parse(value);
        if (!Array.isArray(parsed.appointments) || !parsed.protocols) throw new Error('Invalid demo data');
        setState(parsed);
      }
    }).catch(() => setStorageError(true)).finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(storageKey, JSON.stringify(state)).catch(() => setStorageError(true));
  }, [state, ready]);

  const profile = state.patientProfile;
  const needsProfile = role === 'patient' && !profile;
  const patientName = profile
    ? [profile.lastName, profile.firstName, profile.middleName].filter(Boolean).join(' ')
    : accounts.patient.name;
  const clinic = clinics.find(item => item.id === clinicId);
  const archivedVisits = role === 'patient' && page === 'visits'
    ? clinics.filter(item => item.archived && item.id !== clinicId && listAppointments(state, role, item.id).length)
    : [];
  const records = listAppointments(state, role, clinicId);
  const record = records.find(item => item.id === recordId);
  const times = availableTimes(state, clinicId, serviceId, day);
  const upcoming = records.find(item => item.status === 'booked');
  const findService = (id) => clinic.services.find(item => item.id === id);
  const selectedService = findService(serviceId);
  const [openingTime, closingTime] = selectedService?.hours ?? [];
  const selectedTime = time || times[0] || openingTime;
  const timeAvailable = times.includes(selectedTime);
  const serviceName = (id) => findService(id)?.name ?? 'Приём';

  function go(destination, message = '') {
    setNotice(message);
    setError('');
    setPage(destination);
  }
  function chooseClinic(id, destination = 'home') {
    if (!canAccess(role, id)) return;
    setClinicId(id);
    setServiceId(clinics.find(item => item.id === id).services[0].id);
    setTime('');
    go(destination);
  }
  function signIn() {
    if (!authenticate(loginRole, phone, password)) {
      setError('Проверьте номер и пароль или подставьте демо-данные.');
      return;
    }
    setRole(loginRole);
    setClinicId('north');
    setServiceId('therapy');
    setDay(firstDay);
    setTime('');
    setPhone('');
    setPassword('');
    go(loginRole === 'patient' && !profile ? 'profile' : 'home');
  }
  function openRecord(item) {
    setRecordId(item.id);
    const protocol = state.protocols[item.id];
    setObservation(protocol?.observation ?? '');
    setSummary(protocol?.summary ?? '');
    go('record');
  }
  function confirmBooking() {
    const next = book(state, role, { clinicId, serviceId, day, time: selectedTime }, 'demo-' + Date.now());
    if (next === state) {
      setError('Это время уже недоступно. Выберите другой слот.');
      return;
    }
    setState(next);
    setTime('');
    go('visits', 'Запись подтверждена.');
  }
  function confirmProtocol() {
    const next = saveProtocol(state, role, clinicId, record.id, { observation, summary });
    if (next === state) {
      setError('Заполните оба поля протокола.');
      return;
    }
    setState(next);
    go('record', 'Протокол сохранён в демо.');
  }

  return <ScrollView keyboardShouldPersistTaps="handled" style={s.grow}
      contentContainerStyle={s.scroll} key={role ? page : 'login'}>
    <View style={s.shell}>
      <View style={s.header}>
        <View style={s.brand}><Emblem size={41} /><Text style={s.brandText}>MyDoc</Text></View>
        {role ? <Pressable accessibilityRole="button" accessibilityLabel="Выйти" onPress={() => { setRole(null); go('home'); }} style={s.logout}>
          <Icon name="log-out-outline" size={19} /><Text style={s.link}>Выйти</Text>
        </Pressable> : <Text style={s.pill}>Демо-режим</Text>}
      </View>

      {!ready ? <Text style={s.body}>Загрузка демо…</Text> : !role ? <>
        <View style={s.hero}>
          <View style={s.heroDecoration} pointerEvents="none"><Icon name="pulse" size={135} color="#ffffff28" /></View>
          <Text style={s.heroTag}>ЛИЧНЫЙ КАБИНЕТ</Text>
          <Text style={s.heroTitle}>Клиника{ '\n' }в вашем телефоне</Text>
          <Text style={s.heroText}>Записи, расписание и документы в одном приложении.</Text>
        </View>
        <View style={s.card}>
          <Text style={s.h2}>Вход в MyDoc</Text>
          <View style={s.row}>
            <Choice active={loginRole === 'patient'} onPress={() => { setLoginRole('patient'); setPhone(''); setPassword(''); setError(''); }}>Пациент</Choice>
            <Choice active={loginRole === 'doctor'} onPress={() => { setLoginRole('doctor'); setPhone(''); setPassword(''); setError(''); }}>Врач</Choice>
          </View>
          <Field label="Номер WhatsApp" value={phone} onChangeText={setPhone} placeholder="+7 (000) 000-00-00" keyboardType="phone-pad" />
          <Field label="Пароль" value={password} onChangeText={setPassword} placeholder="Введите пароль" secureTextEntry onSubmitEditing={signIn} />
          {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
          <Button onPress={signIn}>Войти</Button>
          <Button secondary onPress={() => { setPhone('+7 ' + accounts[loginRole].phone); setPassword(accounts[loginRole].password); setError(''); }}>Подставить демо-данные</Button>
        </View>
        <View style={s.info}><Icon name="information-circle-outline" size={18} /><Text style={[s.body, s.grow]}>Используются вымышленные данные. Подключение к MyDoc отключено.</Text></View>
      </> : needsProfile ? <PatientProfile onSave={details => {
        setState(current => ({ ...current, patientProfile: details }));
        go('home');
      }} /> : <>
        <View style={s.banner}>
          <Icon name="flask-outline" size={16} /><Text style={[s.body, s.grow]}>Демо · {role === 'patient' ? 'Кабинет пациента' : 'Кабинет врача'}</Text>
        </View>
        {page !== 'home' && <Pressable accessibilityRole="button" accessibilityLabel={page === 'record' ? 'К списку' : 'На главную'} style={s.back} onPress={() => {
          if (page === 'record') go('visits');
          else if (clinic.archived) chooseClinic('north');
          else go('home');
        }}>
          <Icon name="arrow-back" size={18} /><Text style={s.link}>{page === 'record' ? 'К списку' : 'На главную'}</Text>
        </Pressable>}
        {page === 'profile' && role === 'patient' && <PatientProfile profile={profile} onSave={details => {
          setState(current => ({ ...current, patientProfile: details }));
          go('home');
        }} />}
        {page === 'home' && <>
          <View style={s.hero}>
            <View style={s.heroDecoration} pointerEvents="none"><Icon name="pulse" size={135} color="#ffffff28" /></View>
            <Text style={s.heroTag}>{role === 'patient' ? 'КАБИНЕТ ПАЦИЕНТА' : 'КАБИНЕТ ВРАЧА'}</Text>
            <Text style={s.heroTitle}>{role === 'patient' ? 'Здравствуйте, ' + profile.firstName : 'Расписание врача'}</Text>
            <Text style={s.heroText}>{role === 'patient' ? 'Управляйте визитами и открывайте результаты приёмов.' : 'Открывайте записи, карточки и протоколы приёмов.'}</Text>
          </View>
          <ClinicPicker clinics={clinics.filter(item => !item.archived && canAccess(role, item.id))}
            selectedId={clinicId} onSelect={chooseClinic} />
          {role === 'patient' && <Tile icon="calendar-outline" title="Записаться на приём" description={clinic.name + ' · услуги и свободное время'} onPress={() => go('book')} />}
          <Tile icon={role === 'patient' ? 'folder-open-outline' : 'calendar-outline'} title={role === 'patient' ? 'Мои посещения' : 'Приёмы и карточки'}
            description={role === 'patient' ? 'Будущие визиты, история и протоколы' : 'Расписание и история пациента'} onPress={() => go('visits')} />
          {role === 'patient' && <Tile icon="person-outline" title="Мой профиль" description={patientName + ' · ' + profile.city}
            onPress={() => go('profile')} />}
          {!!upcoming && <View style={s.card}><Text style={s.label}>Ближайший визит</Text>
            <Text style={s.tileTitle}>{serviceName(upcoming.serviceId)}</Text>
            <Text style={s.body}>{formatDay(upcoming.day)} · {upcoming.time}</Text>
            <Button secondary onPress={() => openRecord(upcoming)}>Открыть запись</Button>
          </View>}
        </>}
        {page === 'book' && role === 'patient' && <View style={s.card}>
          <Text style={s.h1}>Запись на приём</Text>
          <Text style={s.body}>{clinic.name} · {clinic.address}</Text>
          <Text style={s.label}>Услуга и специалист</Text>
          <View style={s.row}>{clinic.services.map(item => <Choice key={item.id} active={item.id === serviceId}
            onPress={() => { setServiceId(item.id); setTime(''); setError(''); }}>{item.name}</Choice>)}</View>
          <Text style={s.body}>
            <Text style={s.label}>{selectedService?.clinician.startsWith('Медсестра') ? 'Специалист: ' : 'Врач: '}</Text>
            {selectedService?.clinician}
          </Text>
          <Text style={s.label}>Дата приёма</Text>
          <BookingCalendar day={day} onSelect={value => { setDay(value); setTime(''); setError(''); }} />
          <Text style={s.label}>Время приёма</Text>
          <View style={s.timePicker}>
            <Text style={s.timeValue}>{selectedTime}</Text>
            <View style={s.timeControls}>
              <Button secondary icon="chevron-up" disabled={selectedTime >= closingTime}
                onPress={() => { setTime(stepTime(selectedTime, 30)); setError(''); }}>+30 мин</Button>
              <Button secondary icon="chevron-down" disabled={selectedTime <= openingTime}
                onPress={() => { setTime(stepTime(selectedTime, -30)); setError(''); }}>−30 мин</Button>
            </View>
          </View>
          <Text style={s.body} accessibilityLiveRegion="polite">{timeAvailable ? 'Время свободно' :
            times.length ? 'Это время занято. Выберите другое.' : 'На эту дату свободных слотов нет.'}</Text>
          {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
          <Button disabled={!timeAvailable} onPress={confirmBooking}>Подтвердить запись</Button>
        </View>}
        {page === 'visits' && <>
          <Text style={s.h1}>{role === 'patient' ? 'Мои посещения' : 'Приёмы и карточки'}</Text>
          <Text style={s.body}>{clinic.name}</Text>
          {!!notice && <Text accessibilityRole="alert" style={s.success}>{notice}</Text>}
          {['booked', 'completed', 'cancelled'].map(status => {
            const group = records.filter(item => item.status === status);
            if (!group.length) return null;
            return <View key={status} style={s.group}>
              <Text style={s.h2}>{({ booked: 'Предстоящие', completed: 'История', cancelled: 'Отменённые' })[status]}</Text>
              {group.map(item => <Tile key={item.id} icon={status === 'completed' ? 'document-text-outline' : 'calendar-outline'}
                title={serviceName(item.serviceId)} description={formatDay(item.day) + ' · ' + item.time}
                onPress={() => openRecord(item)} />)}
            </View>;
          })}
          {!records.length && <Text style={s.body}>В этой клинике пока нет посещений.</Text>}
          {archivedVisits.length > 0 && <View style={s.group}>
            <Text style={s.h2}>Записи из прежнего каталога</Text>
            {archivedVisits.map(item => <Tile key={item.id} icon="archive-outline" title={item.name}
              description={item.address} onPress={() => chooseClinic(item.id, 'visits')} />)}
          </View>}
        </>}
        {page === 'record' && record && <>
          <View style={s.card}>
            <Text style={s.h1}>{role === 'doctor' ? 'Карточка пациента' : serviceName(record.serviceId)}</Text>
            {role === 'doctor' && <Text style={s.h2}>{patientName}</Text>}
            <Text style={s.body}>{clinic.name} · {formatDay(record.day)} · {record.time}</Text>
            <Text style={s.label}>{labels[record.status]}</Text>
            {role === 'patient' && record.status === 'booked' && <Button secondary onPress={() => {
              setState(cancel(state, role, clinicId, record.id));
              go('visits', 'Запись отменена.');
            }}>Отменить запись</Button>}
          </View>
          {role === 'doctor' && <View style={s.group}>
            <Text style={s.h2}>История обращений</Text>
            {records.some(item => item.id !== record.id && item.status === 'completed') ?
              records.filter(item => item.id !== record.id && item.status === 'completed').map(item =>
                <Tile key={item.id} icon="document-text-outline" title={serviceName(item.serviceId)} description={formatDay(item.day)} onPress={() => openRecord(item)} />) :
              <Text style={s.body}>Других завершённых приёмов в этой клинике нет.</Text>}
          </View>}
          {role === 'doctor' && record.status !== 'cancelled' && <View style={s.card}>
            <Text style={s.h2}>Протокол осмотра</Text>
            <Text style={s.body}>Шаблон «Общий осмотр» · тестовые поля</Text>
            <Field label="Наблюдения" value={observation} onChangeText={setObservation} multiline placeholder="Введите тестовые наблюдения" />
            <Field label="Заключение" value={summary} onChangeText={setSummary} multiline placeholder="Введите тестовое заключение" />
            {!!notice && <Text accessibilityRole="alert" style={s.success}>{notice}</Text>}
            {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
            <Button onPress={confirmProtocol}>Сохранить протокол</Button>
          </View>}
          {role === 'patient' && state.protocols[record.id] && <View style={s.card}>
            <Text style={s.h2}>Протокол осмотра</Text>
            <Text style={s.label}>Наблюдения</Text><Text style={s.body}>{state.protocols[record.id].observation}</Text>
            <Text style={s.label}>Заключение</Text><Text style={s.body}>{state.protocols[record.id].summary}</Text>
          </View>}
        </>}
      </>}
      {storageError && <Text style={s.error}>Локальное хранилище недоступно. Изменения могут пропасть при перезапуске.</Text>}
    </View>
  </ScrollView>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5fd' },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingBottom: 36 },
  shell: { width: '100%', maxWidth: 540, gap: 14 },
  grow: { flex: 1 },
  header: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandText: { color: ink, fontSize: 25, fontWeight: '800', letterSpacing: -0.9 },
  pill: { color: blue, fontWeight: '700', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: '#e3ebff', fontSize: 12 },
  hero: { backgroundColor: '#274cce', borderRadius: 25, padding: 24, gap: 9, overflow: 'hidden' },
  heroDecoration: { position: 'absolute', right: -12, bottom: -25, width: 175, height: 175, borderRadius: 100, backgroundColor: '#ffffff0e', alignItems: 'center', justifyContent: 'center' },
  heroTag: { fontSize: 11, fontWeight: '800', letterSpacing: 1.1, color: '#dde6ff' },
  heroTitle: { fontSize: 33, lineHeight: 37, fontWeight: '800', color: '#fff', letterSpacing: -0.6 },
  heroText: { color: '#f2f5ff', fontSize: 14, lineHeight: 21, maxWidth: 285 },
  card: { padding: 17, gap: 11, borderRadius: 21, backgroundColor: '#fff', borderColor: border, borderWidth: 1 },
  h1: { color: ink, fontSize: 25, fontWeight: '800' },
  h2: { color: ink, fontSize: 19, fontWeight: '800' },
  body: { color: muted, fontSize: 14, lineHeight: 20 },
  label: { color: ink, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 42, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12, borderWidth: 1, borderColor: border, justifyContent: 'center' },
  active: { borderColor: blue, backgroundColor: '#edf1ff' },
  choiceText: { color: muted, fontWeight: '700', fontSize: 14 },
  activeText: { color: blue },
  button: { borderRadius: 12, minHeight: 46, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: blue, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  timePicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderWidth: 1, borderColor: border, borderRadius: 13 },
  timeControls: { gap: 6 },
  timeValue: { color: ink, fontSize: 32, fontWeight: '800', fontVariant: ['tabular-nums'] },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  secondary: { backgroundColor: '#edf1ff' },
  secondaryText: { color: blue },
  dim: { opacity: 0.6 },
  field: { gap: 6 },
  input: { minHeight: 46, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9, borderColor: border, borderWidth: 1, backgroundColor: '#f8faff', color: ink, fontSize: 16 },
  multiline: { minHeight: 82, textAlignVertical: 'top' },
  info: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 8 },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#e6edff', borderRadius: 10, padding: 10 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', minHeight: 38 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  link: { color: blue, fontWeight: '700', fontSize: 14 },
  tile: { padding: 13, borderRadius: 17, backgroundColor: '#fff', borderColor: border, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  tileIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#edf1ff' },
  tileTitle: { color: ink, fontWeight: '800', fontSize: 15 },
  group: { gap: 8 },
  error: { color: '#a02037', fontWeight: '600', lineHeight: 20 },
  success: { color: '#126449', fontWeight: '700', padding: 10, backgroundColor: '#def5e9', borderRadius: 10 },
});
