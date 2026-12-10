import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { palette as p } from './theme';

const gateway = (process.env.EXPO_PUBLIC_MYDOC_GATEWAY_URL ?? '').replace(/\/$/, '');
const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeZone: 'UTC' });
const messages = {
  not_configured: 'Сервер MyDoc ещё не настроен.',
  busy: 'Сервис занят. Попробуйте ещё раз через несколько секунд.',
};

function useScheduleResource(path) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!path) return;
    if (!gateway && Platform.OS !== 'web') {
      setResult({ path, attempt, error: messages.not_configured });
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let active = true;
    async function load() {
      try {
        const response = await fetch(gateway + '/api/mydoc/' + path, { signal: controller.signal });
        const body = await response.json();
        if (!response.ok) {
          if (active) setResult({ path, attempt, error: messages[body.error] ?? 'Не удалось получить данные MyDoc.' });
          return;
        }
        if (active) setResult({ path, attempt, data: body.data });
      } catch {
        if (active) setResult({ path, attempt, error: 'Не удалось связаться с сервером MyDoc.' });
      } finally {
        clearTimeout(timeout);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [path, attempt]);

  const current = result && result.path === path && result.attempt === attempt ? result : null;
  return { ...current, pending: !!path && !current, retry: () => setAttempt(value => value + 1) };
}

function Result({ resource, children }) {
  if (resource.pending) {
    return <View style={s.row}><ActivityIndicator color={p.brand} /><Text style={s.body}>Загрузка из MyDoc…</Text></View>;
  }
  if (resource.error) {
    return <View style={s.group}>
      <Text accessibilityRole="alert" style={s.error}>{resource.error}</Text>
      <Pressable accessibilityRole="button" onPress={resource.retry} style={s.choice}>
        <Text style={s.choiceText}>Повторить</Text>
      </Pressable>
    </View>;
  }
  return resource.data ? children(resource.data) : null;
}

function Option({ active, onPress, children }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} aria-selected={active}
    style={[s.choice, active && s.active]} onPress={onPress}>
    <Text style={s.choiceText}>{children}</Text>
  </Pressable>;
}

export default function MyDocSchedule() {
  const [branchId, setBranchId] = useState(null);
  const [serviceId, setServiceId] = useState(null);
  const [staffId, setStaffId] = useState(null);
  const [day, setDay] = useState(null);
  const branches = useScheduleResource('branches');
  const activeBranch = branches.data?.find(branch => branch.id === branchId) ?? branches.data?.[0];
  const branchQuery = activeBranch && 'branch_id=' + activeBranch.id;
  const services = useScheduleResource(branchQuery && 'services?' + branchQuery);
  const staffQuery = branchQuery && serviceId && branchQuery + '&service_id=' + serviceId;
  const staff = useScheduleResource(staffQuery && 'staff?' + staffQuery);
  const availability = useScheduleResource(staffQuery && staffId &&
    'availability?' + staffQuery + '&staff_id=' + staffId + (day ? '&date=' + day : ''));

  return <View style={s.group}>
    <View style={s.header}>
      <Ionicons name="calendar-outline" size={27} color={p.brand} aria-hidden />
      <View style={s.heading}>
        <Text accessibilityRole="header" style={s.title}>Расписание MyDoc</Text>
        <Text style={s.body}>Просмотр данных МИС</Text>
      </View>
    </View>
    <View style={s.card}>
      <Text style={s.label}>Доступные филиалы</Text>
      <Result resource={branches}>{items => items.length ? <View style={s.row}>
        {items.map(branch => <Option key={branch.id} active={branch.id === activeBranch?.id}
          onPress={() => { setBranchId(branch.id); setServiceId(null); setStaffId(null); setDay(null); }}>{branch.name}</Option>)}
      </View> : <Text style={s.body}>MyDoc не вернул доступных филиалов.</Text>}</Result>
    </View>
    {activeBranch && <View style={s.card}>
      <Text style={s.label}>Услуги для онлайн-записи</Text>
      <Result resource={services}>{items => items.length ? <View style={s.row}>
        {items.map(service => <Option key={service.id} active={service.id === serviceId}
          onPress={() => { setServiceId(service.id); setStaffId(null); setDay(null); }}>{service.name}</Option>)}
      </View> : <Text style={s.body}>MyDoc пока не показывает услуги с доступными окнами для этого филиала.</Text>}</Result>
    </View>}
    {!!staffQuery && <View style={s.card}>
      <Text style={s.label}>Специалисты</Text>
      <Result resource={staff}>{items => items.length ? <View style={s.row}>
        {items.map(person => <Option key={person.id} active={person.id === staffId}
          onPress={() => { setStaffId(person.id); setDay(null); }}>{person.fullname}</Option>)}
      </View> : <Text style={s.body}>Нет специалистов с доступными окнами.</Text>}</Result>
    </View>}
    {!!staffId && !!staffQuery && <View style={s.card}>
      <Text style={s.label}>Свободные окна</Text>
      <Result resource={availability}>{result => <>
        {result.available_dates.length > 0 && <View style={s.row}>
          {result.available_dates.map(value => <Option key={value} active={value === result.date}
            onPress={() => setDay(value)}>{dateFormat.format(new Date(value))}</Option>)}
        </View>}
        {result.slots.length ? <View style={s.row}>
          {result.slots.map((slot, index) => <Text key={index} style={s.window}>{slot.from_time}–{slot.to_time}</Text>)}
        </View> : <Text style={s.body}>Свободных окон нет.</Text>}
      </>}</Result>
    </View>}
  </View>;
}

const s = StyleSheet.create({
  group: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: p.mint },
  heading: { flex: 1 },
  title: { color: p.ink, fontSize: 25, fontWeight: '800' },
  label: { color: p.ink, fontSize: 17, fontWeight: '800' },
  body: { color: p.muted, fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: 18, padding: 15, gap: 10 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  choice: { alignSelf: 'flex-start', maxWidth: '100%', minHeight: 44, borderWidth: 1, borderColor: p.line, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 8 },
  active: { backgroundColor: p.mint, borderColor: p.brand },
  choiceText: { color: p.brand, fontSize: 14, fontWeight: '700' },
  window: { color: p.dark, fontSize: 14, fontWeight: '700', borderRadius: 10, backgroundColor: p.mint, padding: 9 },
  error: { color: p.danger, fontSize: 14, fontWeight: '700' },
});
