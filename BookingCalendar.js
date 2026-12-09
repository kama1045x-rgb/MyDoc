import { palette as p } from './theme';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { firstDay, lastDay, isBookingDay } from './demo.cjs';

const monthLabel = new Intl.DateTimeFormat('ru', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateLabel = new Intl.DateTimeFormat('ru', { dateStyle: 'long', timeZone: 'UTC' });
const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const iso = date => date.toISOString().slice(0, 10);

export default function BookingCalendar({ day, onSelect }) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(day.slice(0, 7));
  const [year, monthNumber] = month.split('-').map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const dayCount = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const offset = (start.getUTCDay() + 6) % 7;

  function move(change) {
    setMonth(iso(new Date(Date.UTC(year, monthNumber - 1 + change, 1))).slice(0, 7));
  }

  return <View style={s.group}>
    <Pressable accessibilityRole="button" accessibilityLabel="Выбрать дату" accessibilityState={{ expanded: open }}
      style={s.control} onPress={() => { setMonth(day.slice(0, 7)); setOpen(value => !value); }}>
      <Text style={s.accent}>{dateLabel.format(new Date(day))}</Text><Text style={s.accent}>{open ? '▴' : '▾'}</Text>
    </Pressable>
    {open && <View style={s.calendar}>
      <View style={s.header}>
        <MonthArrow label="Предыдущий месяц" disabled={month <= firstDay.slice(0, 7)} onPress={() => move(-1)}>‹</MonthArrow>
        <Text style={s.heading}>{monthLabel.format(start)}</Text>
        <MonthArrow label="Следующий месяц" disabled={month >= lastDay.slice(0, 7)} onPress={() => move(1)}>›</MonthArrow>
      </View>
      <View style={s.grid}>
        {weekdays.map(value => <View key={value} style={s.cell}><Text style={s.weekday}>{value}</Text></View>)}
        {Array.from({ length: offset }, (_, index) => <View key={'empty-' + index} style={s.cell} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const value = month + '-' + String(index + 1).padStart(2, '0');
          const disabled = !isBookingDay(value);
          const selected = day === value;
          return <View key={value} style={s.cell}>
            <Pressable accessibilityRole="button" accessibilityLabel={dateLabel.format(new Date(value))}
              accessibilityState={{ disabled, selected }} disabled={disabled} style={[s.day, selected && s.selected]}
              onPress={() => { onSelect(value); setOpen(false); }}>
              <Text style={[s.date, disabled && s.disabled, selected && s.selectedText]}>{index + 1}</Text>
            </Pressable>
          </View>;
        })}
      </View>
    </View>}
  </View>;
}

function MonthArrow({ label, disabled, onPress, children }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress} style={s.arrow}>
    <Text style={[s.arrowText, disabled && s.disabled]}>{children}</Text>
  </Pressable>;
}

const s = StyleSheet.create({
  group: { gap: 8 },
  control: { minHeight: 46, paddingHorizontal: 13, borderRadius: 14, backgroundColor: p.soft, borderWidth: 1, borderColor: p.line, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  accent: { color: p.brand, fontWeight: '700', fontSize: 15 },
  calendar: { borderWidth: 1, borderColor: p.line, borderRadius: 17, padding: 6, backgroundColor: p.soft },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: p.ink, fontWeight: '800', fontSize: 16 },
  arrow: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: p.brand, fontSize: 26, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.28%', padding: 1 },
  day: { minHeight: 42, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  weekday: { textAlign: 'center', color: p.muted, paddingVertical: 5, fontSize: 12, fontWeight: '700' },
  date: { color: p.ink, fontWeight: '600' },
  disabled: { color: '#778e84' },
  selected: { backgroundColor: p.brand },
  selectedText: { color: '#fff' },
});
