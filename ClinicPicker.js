import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const visuals = {
  divera: { image: require('./assets/clinics/divera.png'), caption: 'Логотип клиники', logo: true },
  uniserv: { image: require('./assets/clinics/uniserv.jpg'), caption: 'Иллюстрация' },
  'mediker-yertis': { image: require('./assets/clinics/mediker-yertis.jpg'), caption: 'Фото сети' },
  'mediker-kaspij': { image: require('./assets/clinics/mediker-kaspij.jpg'), caption: 'Фото клиники' },
  uzenmedics: { image: require('./assets/clinics/uzenmedics.jpg'), caption: 'Фото клиники' },
  'mediker-ilek': { image: require('./assets/clinics/mediker-ilek.jpg'), caption: 'Фото клиники' },
  medicaline: { image: require('./assets/clinics/medicaline.jpg'), caption: 'Иллюстрация' },
};

export default function ClinicPicker({ clinics, selectedId, onSelect }) {
  const [open, setOpen] = useState(false);
  const [sourceError, setSourceError] = useState(false);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const selected = clinics.find(clinic => clinic.id === selectedId);
  const cities = [...new Set(clinics.map(clinic => clinic.city))].sort((a, b) => a.localeCompare(b, 'ru'));
  const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const filtered = clinics.filter(clinic => {
    const searchText = [clinic.name, clinic.city, clinic.address].join(' ').toLocaleLowerCase();
    return (!city || clinic.city === city) && words.every(word => searchText.includes(word));
  });

  function selectClinic(id) {
    onSelect(id);
    setOpen(false);
    setSourceError(false);
    setQuery('');
    setCity('');
  }

  return <View style={styles.section}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>{open ? 'Каталог клиник' : 'Ваша клиника'}</Text>
      <Text style={styles.note}>Услуги и расписание для демонстрации</Text>
    </View>
    {clinics.length > 1 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
      onPress={() => setOpen(value => !value)} style={styles.catalogButton}>
      <Ionicons name={open ? 'close-outline' : 'search-outline'} size={18} color="#254bdc" aria-hidden />
      <Text style={styles.catalogButtonText}>{open ? 'Закрыть каталог' : 'Выбрать клинику'}</Text>
      {!open && <Text style={styles.note}>{clinics.length}</Text>}
    </Pressable>}
    {open ? <>
      <TextInput accessibilityLabel="Поиск клиники" value={query} onChangeText={setQuery}
        placeholder="Название, город или улица" placeholderTextColor="#526387" autoCorrect={false}
        style={styles.search} />
      <ScrollView horizontal keyboardShouldPersistTaps="handled" accessibilityLabel="Фильтр по городу"
        contentContainerStyle={styles.filters}>
        {['', ...cities].map(value => <Pressable key={value || 'all'} accessibilityRole="button"
          accessibilityState={{ selected: city === value }} onPress={() => setCity(value)}
          style={[styles.filter, city === value && styles.selected]}>
          <Text style={styles.filterLabel}>{value || 'Все города'}</Text>
        </Pressable>)}
      </ScrollView>
      <Text accessibilityLiveRegion="polite" style={styles.note}>Найдено клиник: {filtered.length}</Text>
      {filtered.length ? filtered.map(clinic => <ClinicCard key={clinic.id} clinic={clinic}
        selected={clinic.id === selectedId} onPress={() => selectClinic(clinic.id)} />) :
        <Text style={styles.note}>Клиник по этому запросу нет. Измените запрос или выберите другой город.</Text>}
    </> : selected && <>
      <ClinicCard clinic={selected} selected onPress={clinics.length > 1 ? () => setOpen(true) : undefined} />
      {selected.source && <Pressable accessibilityRole="link" style={styles.source}
        onPress={() => Linking.openURL(selected.source).catch(() => setSourceError(true))}>
        <Text style={styles.filterLabel}>Источник адреса ↗</Text>
      </Pressable>}
      {sourceError && <Text accessibilityRole="alert" style={styles.note}>Не удалось открыть источник адреса.</Text>}
    </>}
  </View>;
}

function ClinicCard({ clinic, selected, onPress }) {
  const visual = visuals[clinic.visual];
  return <Pressable accessibilityRole={onPress ? 'button' : undefined}
    accessibilityLabel={clinic.name + ', ' + clinic.address}
    accessibilityState={onPress ? { selected } : undefined} onPress={onPress}
    style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}>
    <View style={[styles.media, visual?.logo && styles.logoMedia]}>
      {visual ? <>
        <Image source={visual.image} resizeMode={visual.logo ? 'contain' : 'cover'}
          accessible={false} style={visual.logo ? styles.logo : styles.photo} />
        <Text style={styles.caption}>{visual.caption}</Text>
      </> : <Ionicons name="business-outline" size={30} color="#375a78" aria-hidden />}
    </View>
    <View style={styles.details}>
      <Text style={styles.name}>{clinic.name}</Text>
      <Text style={styles.address}>{clinic.address}</Text>
    </View>
    <View style={[styles.status, selected && styles.statusSelected]}>
      <Ionicons name={selected ? 'checkmark' : 'chevron-forward'} size={16}
        color={selected ? '#fff' : '#425a7b'} aria-hidden accessibilityElementsHidden />
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { paddingHorizontal: 2, gap: 3 },
  title: { color: '#172347', fontSize: 20, fontWeight: '800' },
  note: { color: '#526387', fontSize: 13, lineHeight: 18 },
  catalogButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    borderRadius: 12, backgroundColor: '#e7eeff' },
  catalogButtonText: { color: '#254bdc', fontWeight: '800', flex: 1 },
  search: { minHeight: 46, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, borderColor: '#dce5f1',
    backgroundColor: '#fff', color: '#172347', fontSize: 16 },
  source: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center', paddingHorizontal: 3 },
  filters: { gap: 7, paddingBottom: 5 },
  filter: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12,
    backgroundColor: '#fff', borderColor: '#dce5f1', borderWidth: 1 },
  filterLabel: { color: '#25417b', fontWeight: '700' },
  card: { backgroundColor: '#fff', minHeight: 92, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: '#dce5f1', borderRadius: 16, padding: 6, gap: 12 },
  selected: { borderColor: '#254bdc', backgroundColor: '#f8faff' },
  pressed: { opacity: 0.78 },
  media: { flexShrink: 0, width: 102, height: 78, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderRadius: 10, backgroundColor: '#e2ecf2' },
  logoMedia: { backgroundColor: '#fff' },
  logo: { width: 72, height: 47, marginBottom: 12 },
  photo: { width: '100%', height: '100%' },
  caption: { position: 'absolute', bottom: 3, backgroundColor: '#fff', color: '#283b57', paddingHorizontal: 4,
    paddingVertical: 1, borderRadius: 4, fontSize: 9, fontWeight: '700' },
  details: { flex: 1, gap: 4, paddingVertical: 5 },
  name: { color: '#172347', fontSize: 17, fontWeight: '800' },
  address: { color: '#526387', fontSize: 13, lineHeight: 17 },
  status: { marginRight: 3, width: 23, height: 23, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statusSelected: { backgroundColor: '#254bdc' },
});
