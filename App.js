import BookingCalendar from './BookingCalendar';
import ClinicPicker from './ClinicPicker';
import MyDocSchedule from './MyDocSchedule';
import React, { useCallback, useEffect, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Intro, { Emblem } from './Intro';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { accounts, clinics, firstDay, stepTime, initialState, authenticate, canAccess, listAppointments, availableTimes, book, cancel, saveProtocol } from './demo.cjs';

import { palette as p } from './theme';

const heroPhoto = require('./assets/mydoc-care.jpg');
const storageKey = 'mydoc-demo-state-v1';
const labels = { booked: 'Подтверждена', completed: 'Завершён', cancelled: 'Отменена' };
const dayFormat = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('ru', { month: 'short', timeZone: 'UTC' });
const formatDay = day => dayFormat.format(new Date(day));

function Icon({ name, size = 22, color = p.brand }) {
  return <Ionicons name={name} size={size} color={color} aria-hidden accessibilityElementsHidden importantForAccessibility="no" />;
}
function Button({ children, onPress, secondary = false, disabled = false, icon }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.button, secondary && s.secondary, (disabled || pressed) && s.dim]}>
    {icon && <Icon name={icon} size={19} color={secondary ? p.brand : '#fff'} />}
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
    <TextInput accessibilityLabel={label} placeholderTextColor={p.muted} style={[s.input, props.multiline && s.multiline]} {...props} />
  </View>;
}
function Tile({ icon, title, description, onPress, tone = 'mint' }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.tile, pressed && s.dim]}>
    <View style={[s.tileIcon, { backgroundColor: p[tone] }]}><Icon name={icon} color={tone === 'violet' ? p.violetInk : p.brand} /></View>
    <View style={s.grow}><Text style={s.tileTitle}>{title}</Text><Text style={s.body}>{description}</Text></View>
    <Icon name="chevron-forward" size={18} color={p.muted} />
  </Pressable>;
}

const patientTabs = [
  { page: 'home', label: 'Главная', icon: 'home-outline' },
  { page: 'catalog', label: 'Клиники', icon: 'business-outline' },
  { page: 'visits', label: 'Визиты', icon: 'calendar-outline' },
  { page: 'profile', label: 'Профиль', icon: 'person-outline' },
];
const doctorTabs = [
  patientTabs[0],
  { page: 'visits', label: 'Приёмы', icon: 'calendar-outline' },
];
const statusTone = {
  booked: { background: p.mint, foreground: p.brand, icon: 'calendar-outline' },
  completed: { background: p.violet, foreground: p.violetInk, icon: 'document-text-outline' },
  cancelled: { background: p.dangerSoft, foreground: p.danger, icon: 'close-circle-outline' },
};

function TabBar({ role, page, onNavigate }) {
  const active = page === 'record' ? 'visits' : page === 'book' ? 'home' : page === 'mydoc' ? 'catalog' : page;
  return <View style={s.tabSurface}><View accessibilityRole="tablist" style={s.tabBar}>
    {(role === 'patient' ? patientTabs : doctorTabs).map(tab => {
      const selected = active === tab.page;
      return <Pressable key={tab.page} accessibilityRole="tab" aria-selected={selected} accessibilityState={{ selected }}
        onPress={() => onNavigate(tab.page)} style={s.tab}>
        <View style={[s.tabIcon, selected && s.tabActive]}><Icon name={tab.icon} size={21} color={selected ? p.brand : p.muted} /></View>
        <Text maxFontSizeMultiplier={1.3} style={[s.tabLabel, selected && s.tabLabelActive]}>{tab.label}</Text>
      </Pressable>;
    })}
  </View></View>;
}

function PageTitle({ title, subtitle, icon, tone = 'mint' }) {
  return <View style={s.pageTitle}>
    <View style={[s.titleIcon, { backgroundColor: p[tone] }]}><Icon name={icon} size={22} color={tone === 'violet' ? p.violetInk : p.brand} /></View>
    <View style={s.grow}>
      <Text accessibilityRole="header" style={s.h1}>{title}</Text>
      {!!subtitle && <Text style={s.body}>{subtitle}</Text>}
    </View>
  </View>;
}

function LoginHero({ narrow, wide }) {
  return <View style={[s.loginHero, wide && s.loginPanelWide]}>
    <Image source={heroPhoto} style={s.heroPhoto} resizeMode="cover" accessible={false} />
    <View style={s.loginHeroText}>
      <Text style={[s.loginHeroTitle, narrow && s.loginHeroTitleNarrow]}>Медицина{ '\n' }в одном{ '\n' }приложении</Text>
      <Text style={s.loginHeroCaption}>Запись, визиты и документы</Text>
    </View>
  </View>;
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
    <PageTitle title={profile ? 'Личные данные' : 'Анкета пациента'} icon="person-outline" tone="violet" />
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
  const { width } = useWindowDimensions();
  const wide = width >= 850;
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
  function navigate(destination) {
    if (clinic.archived && destination !== 'visits') {
      chooseClinic('north', destination);
      return;
    }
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

  return <View style={s.grow}>
    <ScrollView keyboardShouldPersistTaps="handled" style={s.grow}
        contentContainerStyle={s.scroll} key={role ? page : 'login'}>
      <View style={[s.shell, role && (needsProfile || !['home', 'catalog'].includes(page)) && s.shellNarrow]}>
        <View style={s.header}>
          <View style={s.brand}><View style={s.brandMark}><Emblem size={34} /></View><Text style={s.brandText}>MyDoc</Text></View>
          {role ? <Pressable accessibilityRole="button" accessibilityLabel="Выйти" onPress={() => { setRole(null); go('home'); }} style={s.logout}>
            <Icon name="log-out-outline" size={19} /><Text style={s.link}>Выйти</Text>
          </Pressable> : <Text style={s.pill}>Демо-режим</Text>}
        </View>

        {!ready ? <Text style={s.body}>Загрузка демо…</Text> : !role ? <>
          <View style={[s.loginLayout, wide && s.loginWide]}>
            <LoginHero narrow={width < 380} wide={wide} />
            <View style={[s.card, wide && s.loginPanelWide]}>
              <Text accessibilityRole="header" style={s.h1}>Вход в MyDoc</Text>
              <View style={s.row}>
                <Choice active={loginRole === 'patient'} onPress={() => { setLoginRole('patient'); setPhone(''); setPassword(''); setError(''); }}>Пациент</Choice>
                <Choice active={loginRole === 'doctor'} onPress={() => { setLoginRole('doctor'); setPhone(''); setPassword(''); setError(''); }}>Врач</Choice>
              </View>
              <Field label="Номер WhatsApp" value={phone} onChangeText={setPhone} placeholder="+7 (000) 000-00-00" keyboardType="phone-pad" />
              <Field label="Пароль" value={password} onChangeText={setPassword} placeholder="Введите пароль" secureTextEntry onSubmitEditing={signIn} />
              {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
              <Button icon="arrow-forward-outline" onPress={signIn}>Войти</Button>
              <Button secondary onPress={() => { setPhone('+7 ' + accounts[loginRole].phone); setPassword(accounts[loginRole].password); setError(''); }}>Подставить демо-данные</Button>
            </View>
          </View>
          <View style={s.info}><Icon name="information-circle-outline" size={18} /><Text style={[s.body, s.grow]}>Для входа используйте демонстрационные данные.</Text></View>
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
          {page === 'catalog' && <>
            <Tile icon="calendar-outline" title="Расписание MyDoc" description="Филиалы и свободные окна из МИС"
              onPress={() => go('mydoc')} />
            <ClinicPicker browse clinics={clinics.filter(item => !item.archived && canAccess(role, item.id))}
              selectedId={clinicId} onSelect={chooseClinic} />
          </>}
          {page === 'mydoc' && role === 'patient' && <MyDocSchedule />}
          {page === 'home' && <>
            <View style={s.hero}>
              <View style={s.heroOrb} pointerEvents="none" />
              <View style={s.heroDecoration} pointerEvents="none"><Icon name={role === 'patient' ? 'heart-outline' : 'pulse'} size={105} color="#9ee4c6" /></View>
              <Text accessibilityRole="header" style={[s.heroTitle, width < 380 && s.heroTitleNarrow]}>{role === 'patient' ? 'Здравствуйте, ' + profile.firstName : 'Расписание врача'}</Text>
              <Text style={s.heroText}>{role === 'patient' ? profile.city : clinic.name}</Text>
              <Pressable accessibilityRole="button" onPress={() => go(role === 'patient' ? 'book' : 'visits')} style={s.heroAction}>
                <Icon name="calendar-outline" size={18} />
                <Text style={s.heroActionText}>{role === 'patient' ? 'Записаться на приём' : 'Приёмы и карточки'}</Text>
                <Icon name="arrow-forward-outline" size={17} />
              </Pressable>
            </View>
            {!!upcoming && <View style={s.appointment}>
              <View style={s.appointmentDate} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <Text style={s.appointmentDay}>{Number(upcoming.day.slice(-2))}</Text>
                <Text style={s.appointmentMonth}>{monthFormat.format(new Date(upcoming.day))}</Text>
              </View>
              <View style={s.grow}>
                <Text style={s.appointmentLabel}>Ближайший визит</Text>
                <Text style={s.tileTitle}>{serviceName(upcoming.serviceId)}</Text>
                <Text style={s.body}>{formatDay(upcoming.day)} · {upcoming.time}</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Открыть запись" style={s.appointmentAction}
                onPress={() => openRecord(upcoming)}><Icon name="arrow-forward" size={19} /></Pressable>
            </View>}
            <View style={[s.dashboard, wide && s.dashboardWide]}>
              <View style={s.dashboardColumn}>
                <ClinicPicker clinics={clinics.filter(item => !item.archived && canAccess(role, item.id))}
                  selectedId={clinicId} onBrowse={role === 'patient' ? () => go('catalog') : undefined} />
              </View>
              {role === 'patient' && <View style={s.dashboardColumn}>
                <Text accessibilityRole="header" style={s.h2}>Личный кабинет</Text>
                <Tile icon="folder-open-outline" title="Мои посещения" description="Будущие визиты, история и протоколы"
                  tone="violet" onPress={() => go('visits')} />
                <Tile icon="person-outline" title="Мой профиль" description={patientName} tone="peach" onPress={() => go('profile')} />
              </View>}
            </View>
          </>}
          {page === 'book' && role === 'patient' && <>
            <PageTitle icon="calendar-outline" title="Запись на приём" subtitle={clinic.name + ' · ' + clinic.address} />
            <View style={s.card}>
              <Text style={s.h2}>Услуга и специалист</Text>
              <View style={s.row}>{clinic.services.map(item => <Choice key={item.id} active={item.id === serviceId}
                onPress={() => { setServiceId(item.id); setTime(''); setError(''); }}>{item.name}</Choice>)}</View>
              <Text style={s.body}>
                <Text style={s.label}>{selectedService?.clinician.startsWith('Медсестра') ? 'Специалист: ' : 'Врач: '}</Text>
                {selectedService?.clinician}
              </Text>
            </View>
            <View style={s.card}>
              <Text style={s.h2}>Дата и время</Text>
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
            </View>
            <Button disabled={!timeAvailable} icon="checkmark-outline" onPress={confirmBooking}>Подтвердить запись</Button>
          </>}
          {page === 'visits' && <>
            <PageTitle title={role === 'patient' ? 'Мои посещения' : 'Приёмы и карточки'} subtitle={clinic.name}
              icon="folder-open-outline" tone="violet" />
            {!!notice && <Text accessibilityRole="alert" style={s.success}>{notice}</Text>}
            {['booked', 'completed', 'cancelled'].map(status => {
              const group = records.filter(item => item.status === status);
              if (!group.length) return null;
              return <View key={status} style={s.group}>
                <Text style={s.h2}>{({ booked: 'Предстоящие', completed: 'История', cancelled: 'Отменённые' })[status]}</Text>
                {group.map(item => <Tile key={item.id} icon={statusTone[status].icon} tone={status === 'completed' ? 'violet' : status === 'cancelled' ? 'peach' : 'mint'}
                  title={serviceName(item.serviceId)} description={formatDay(item.day) + ' · ' + item.time}
                  onPress={() => openRecord(item)} />)}
              </View>;
            })}
            {!records.length && <View style={s.empty}><Icon name="calendar-clear-outline" size={28} /><Text style={s.body}>В этой клинике пока нет посещений.</Text></View>}
            {archivedVisits.length > 0 && <View style={s.group}>
              <Text style={s.h2}>Записи из прежнего каталога</Text>
              {archivedVisits.map(item => <Tile key={item.id} icon="archive-outline" title={item.name}
                description={item.address} onPress={() => chooseClinic(item.id, 'visits')} />)}
            </View>}
          </>}
          {page === 'record' && record && <>
            <View style={s.card}>
              <PageTitle icon={role === 'doctor' ? 'person-outline' : 'calendar-outline'}
                title={role === 'doctor' ? 'Карточка пациента' : serviceName(record.serviceId)}
                subtitle={role === 'doctor' ? patientName : clinic.name} />
              {role === 'doctor' && <Text style={s.body}>{clinic.name} · {serviceName(record.serviceId)}</Text>}
              <View style={s.recordMeta}><Icon name="time-outline" size={18} /><Text style={s.label}>{formatDay(record.day)} · {record.time}</Text></View>
              <Text style={[s.status, { color: statusTone[record.status].foreground, backgroundColor: statusTone[record.status].background }]}>{labels[record.status]}</Text>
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
    </ScrollView>
    {role && !needsProfile && <TabBar role={role} page={page} onNavigate={navigate} />}
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: p.canvas },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18, paddingBottom: 24 },
  shell: { width: '100%', maxWidth: 1000, gap: 15 },
  shellNarrow: { maxWidth: 670 },
  grow: { flex: 1 },
  header: { minHeight: 69, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface },
  brandText: { color: p.ink, fontSize: 27, fontWeight: '800', letterSpacing: -1.5 },
  pill: { color: p.brand, fontWeight: '800', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, backgroundColor: p.mint, fontSize: 12 },
  loginLayout: { gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' },
  loginWide: { maxWidth: 1000, flexDirection: 'row', alignItems: 'stretch', gap: 20 },
  loginHero: { minHeight: 222, backgroundColor: p.mint, borderRadius: 25, overflow: 'hidden', justifyContent: 'center' },
  heroPhoto: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  loginHeroText: { paddingVertical: 23, paddingHorizontal: 20, width: '67%', gap: 10 },
  loginHeroTitle: { color: p.dark, fontSize: 31, lineHeight: 33, fontWeight: '800', letterSpacing: -1.1 },
  loginHeroCaption: { color: p.dark, fontSize: 13, lineHeight: 18, fontWeight: '600' },
  loginHeroTitleNarrow: { fontSize: 24, lineHeight: 27 },
  loginPanelWide: { flex: 1 },
  hero: { backgroundColor: p.dark, minHeight: 205, borderRadius: 25, padding: 22, gap: 8, overflow: 'hidden', justifyContent: 'center' },
  heroOrb: { position: 'absolute', right: -46, top: -46, width: 220, height: 220, borderRadius: 110,
    backgroundColor: '#225a4e', borderWidth: 1, borderColor: '#3d7667' },
  heroDecoration: { position: 'absolute', right: 12, top: 12, width: 122, height: 122, alignItems: 'center', justifyContent: 'center',
    transform: [{ rotate: '-15deg' }], opacity: 0.33 },
  heroTitle: { fontSize: 32, lineHeight: 36, fontWeight: '800', color: '#fff', letterSpacing: -0.9, maxWidth: '100%' },
  heroTitleNarrow: { fontSize: 28, lineHeight: 32 },
  heroText: { color: '#dbede5', fontSize: 15, lineHeight: 21 },
  heroAction: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12,
    minHeight: 46, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 14, backgroundColor: p.lime },
  heroActionText: { color: p.dark, fontSize: 14, fontWeight: '800', flexShrink: 1 },
  appointment: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 20, padding: 12, backgroundColor: p.violet },
  appointmentDate: { width: 60, minHeight: 62, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: p.surface },
  appointmentDay: { color: p.violetInk, fontSize: 25, lineHeight: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  appointmentMonth: { color: p.violetInk, fontSize: 11, fontWeight: '700' },
  appointmentLabel: { color: p.violetInk, fontSize: 12, fontWeight: '800', marginBottom: 2 },
  appointmentAction: { width: 44, height: 44, borderRadius: 14, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' },
  dashboard: { gap: 17 },
  dashboardWide: { flexDirection: 'row', gap: 18 },
  dashboardColumn: { flex: 1, gap: 8 },
  card: { padding: 17, gap: 12, borderRadius: 22, backgroundColor: p.surface, borderColor: p.line, borderWidth: 1 },
  pageTitle: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 55 },
  titleIcon: { width: 47, height: 47, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  h1: { color: p.ink, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: -0.65 },
  h2: { color: p.ink, fontSize: 19, lineHeight: 24, fontWeight: '800', letterSpacing: -0.35 },
  body: { color: p.muted, fontSize: 14, lineHeight: 20 },
  label: { color: p.ink, fontSize: 14, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { minHeight: 43, maxWidth: '100%', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 20,
    borderWidth: 1, borderColor: p.line, backgroundColor: p.surface, justifyContent: 'center' },
  active: { borderColor: p.brand, backgroundColor: p.mint },
  choiceText: { color: p.muted, fontWeight: '700', fontSize: 14 },
  activeText: { color: p.brand },
  button: { borderRadius: 15, minHeight: 48, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: p.brand,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  timePicker: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, backgroundColor: p.soft, borderRadius: 16 },
  timeControls: { gap: 6 },
  timeValue: { color: p.dark, fontSize: 33, fontWeight: '800', fontVariant: ['tabular-nums'] },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  secondary: { backgroundColor: p.mint },
  secondaryText: { color: p.brand },
  dim: { opacity: 0.6 },
  field: { gap: 6 },
  input: { minHeight: 48, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9, borderColor: p.line, borderWidth: 1,
    backgroundColor: '#f7faf8', color: p.ink, fontSize: 16 },
  multiline: { minHeight: 94, textAlignVertical: 'top' },
  info: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 6, alignSelf: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: p.mint, borderRadius: 12, padding: 10 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', minHeight: 44 },
  logout: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 9, minHeight: 44 },
  link: { color: p.brand, fontWeight: '700', fontSize: 14 },
  tile: { padding: 12, borderRadius: 17, backgroundColor: p.surface, borderColor: p.line, borderWidth: 1,
    flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 67 },
  tileIcon: { width: 41, height: 41, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tileTitle: { color: p.ink, fontWeight: '800', fontSize: 15 },
  group: { gap: 8 },
  empty: { padding: 20, minHeight: 112, alignItems: 'center', justifyContent: 'center', backgroundColor: p.violet, borderRadius: 18, gap: 6 },
  recordMeta: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: p.soft, padding: 10, borderRadius: 11 },
  status: { alignSelf: 'flex-start', fontWeight: '800', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 20, fontSize: 13 },
  error: { color: p.danger, fontWeight: '600', lineHeight: 20 },
  success: { color: p.brand, fontWeight: '700', padding: 11, backgroundColor: p.mint, borderRadius: 12 },
  tabSurface: { borderTopWidth: 1, borderTopColor: p.line, backgroundColor: p.surface, alignItems: 'center' },
  tabBar: { flexDirection: 'row', width: '100%', maxWidth: 540, paddingHorizontal: 12, paddingVertical: 5 },
  tab: { flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3 },
  tabIcon: { width: 48, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: p.mint },
  tabLabel: { color: p.muted, fontSize: 11, fontWeight: '600' },
  tabLabelActive: { color: p.brand, fontWeight: '800' },
});
