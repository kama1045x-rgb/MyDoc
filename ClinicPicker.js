import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { palette as p } from './theme';

const visuals = {
  divera: { image: require('./assets/clinics/divera.png'), caption: 'Логотип клиники', logo: true },
  uniserv: { image: require('./assets/clinics/uniserv.jpg'), caption: 'Иллюстрация' },
  'mediker-yertis': { image: require('./assets/clinics/mediker-yertis.jpg'), caption: 'Фото сети' },
  'mediker-kaspij': { image: require('./assets/clinics/mediker-kaspij.jpg'), caption: 'Фото клиники' },
  uzenmedics: { image: require('./assets/clinics/uzenmedics.jpg'), caption: 'Фото клиники' },
  'mediker-ilek': { image: require('./assets/clinics/mediker-ilek.jpg'), caption: 'Фото клиники' },
  medicaline: { image: require('./assets/clinics/medicaline.jpg'), caption: 'Иллюстрация' },
};

export default function ClinicPicker({ clinics, selectedId, onSelect, onBrowse, browse = false }) {
  const { width } = useWindowDimensions();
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

  return <View style={styles.section}>
    <View style={[styles.heading, browse && styles.catalogHeading]}>
      {browse && <View style={styles.headingIcon}><Ionicons name="business-outline" size={24} color={p.dark} aria-hidden /></View>}
      <View style={styles.details}>
        <Text accessibilityRole="header" style={browse ? styles.catalogTitle : styles.title}>{browse ? 'Каталог клиник' : 'Ваша клиника'}</Text>
        {browse && <Text style={styles.note}>Услуги и расписание для демонстрации</Text>}
      </View>
    </View>
    {browse ? <>
      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={21} color={p.brand} aria-hidden />
        <TextInput accessibilityLabel="Поиск клиники" value={query} onChangeText={setQuery}
          placeholder="Название, город или улица" placeholderTextColor={p.muted} autoCorrect={false}
          style={styles.search} />
        {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Очистить поиск"
          onPress={() => setQuery('')} style={styles.clear}>
          <Ionicons name="close-circle" size={19} color={p.muted} aria-hidden />
        </Pressable>}
      </View>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" accessibilityLabel="Фильтр по городу"
        contentContainerStyle={styles.filters}>
        {['', ...cities].map(value => <Pressable key={value || 'all'} accessibilityRole="button"
          accessibilityState={{ selected: city === value }} onPress={() => setCity(value)}
          style={[styles.filter, city === value && styles.selected]}>
          <Text style={styles.filterLabel}>{value || 'Все города'}</Text>
        </Pressable>)}
      </ScrollView>
      <Text accessibilityLiveRegion="polite" style={styles.note}>Найдено клиник: {filtered.length}</Text>
      {filtered.length ? <View style={[styles.results, width >= 850 && styles.resultsWide]}>
        {filtered.map(clinic => <View key={clinic.id} style={width >= 850 ? styles.resultWide : undefined}>
          <ClinicCard clinic={clinic} selected={clinic.id === selectedId} onPress={() => onSelect(clinic.id)} />
        </View>)}
      </View> : <View style={styles.empty}>
        <Ionicons name="search-outline" size={25} color={p.brand} aria-hidden />
        <Text style={styles.note}>Клиник по этому запросу нет. Измените запрос или выберите другой город.</Text>
      </View>}
    </> : selected && <>
      <ClinicCard clinic={selected} selected onPress={onBrowse} />
      {onBrowse && clinics.length > 1 && <Pressable accessibilityRole="button" onPress={onBrowse} style={styles.catalogButton}>
        <Ionicons name="search-outline" size={18} color={p.brand} aria-hidden />
        <Text style={styles.catalogButtonText}>Выбрать клинику</Text>
        <Text style={styles.note}>{clinics.length}</Text>
        <Ionicons name="chevron-forward" size={16} color={p.brand} aria-hidden />
      </Pressable>}
      {selected.source && <Pressable accessibilityRole="link" style={styles.source}
        onPress={() => Linking.openURL(selected.source).catch(() => setSourceError(true))}>
        <Text style={styles.filterLabel}>Источник адреса</Text><Ionicons name="open-outline" size={15} color={p.brand} aria-hidden />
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
      </> : <Ionicons name="business-outline" size={30} color={p.brand} aria-hidden />}
    </View>
    <View style={styles.details}>
      <Text style={styles.name}>{clinic.name}</Text>
      <Text style={styles.address}>{clinic.address}</Text>
    </View>
    <View style={[styles.status, selected && styles.statusSelected]}>
      <Ionicons name={selected ? 'checkmark' : 'chevron-forward'} size={16}
        color={selected ? '#fff' : p.muted} aria-hidden accessibilityElementsHidden />
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  heading: { paddingHorizontal: 2 },
  catalogHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4, padding: 13, borderRadius: 18, backgroundColor: p.mint },
  headingIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' },
  title: { color: p.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.35 },
  catalogTitle: { color: p.ink, fontSize: 26, fontWeight: '800', letterSpacing: -0.65 },
  note: { color: p.muted, fontSize: 13, lineHeight: 18 },
  catalogButton: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    borderRadius: 13, backgroundColor: p.mint },
  catalogButtonText: { color: p.brand, fontWeight: '800', flex: 1 },
  searchBox: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 12,
    borderRadius: 14, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface },
  search: { flex: 1, paddingVertical: 9, color: p.ink, fontSize: 16 },
  clear: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
  source: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 3 },
  filters: { gap: 7, paddingBottom: 5 },
  filter: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 21,
    backgroundColor: p.surface, borderColor: p.line, borderWidth: 1 },
  filterLabel: { color: p.brand, fontWeight: '700' },
  results: { gap: 8 },
  resultsWide: { flexDirection: 'row', flexWrap: 'wrap' },
  resultWide: { width: '49.4%' },
  card: { backgroundColor: p.surface, minHeight: 85, flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: p.line, borderRadius: 17, padding: 6, gap: 12 },
  selected: { borderColor: p.brand, backgroundColor: p.mint },
  pressed: { opacity: 0.78 },
  media: { flexShrink: 0, width: 86, height: 70, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', borderRadius: 11, backgroundColor: p.soft },
  logoMedia: { backgroundColor: p.surface },
  logo: { width: 67, height: 42, marginBottom: 11 },
  photo: { width: '100%', height: '100%' },
  caption: { position: 'absolute', bottom: 3, backgroundColor: p.surface, color: p.ink, paddingHorizontal: 4,
    paddingVertical: 1, borderRadius: 4, fontSize: 9, fontWeight: '700' },
  details: { flex: 1, gap: 3, paddingVertical: 4 },
  name: { color: p.ink, fontSize: 16, fontWeight: '800' },
  address: { color: p.muted, fontSize: 13, lineHeight: 17 },
  status: { marginRight: 3, width: 25, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  statusSelected: { backgroundColor: p.brand },
  empty: { minHeight: 105, padding: 14, gap: 8, justifyContent: 'center', alignItems: 'center', backgroundColor: p.violet, borderRadius: 18 },
});
