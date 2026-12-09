import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const visuals = {
  north: { image: require('./assets/clinics/divera.png'), caption: 'Логотип клиники', logo: true },
  east: { image: require('./assets/clinics/uniserv.jpg'), caption: 'Иллюстрация' },
  medicaline: { image: require('./assets/clinics/medicaline.jpg'), caption: 'Иллюстрация' },
};

export default function ClinicPicker({ clinics, selectedId, onSelect }) {
  return <View style={styles.section}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>{clinics.length > 1 ? 'Выберите клинику' : 'Ваша клиника'}</Text>
      <Text style={styles.note}>Услуги и расписание для демонстрации</Text>
    </View>
    {clinics.map(clinic => {
      const visual = visuals[clinic.id];
      const selected = clinic.id === selectedId;
      return <Pressable key={clinic.id} accessibilityRole="button" accessibilityLabel={clinic.name}
        accessibilityState={{ selected }} onPress={() => onSelect(clinic.id)}
        style={({ pressed }) => [styles.card, selected && styles.selected, pressed && styles.pressed]}>
        <View style={[styles.media, visual.logo && styles.logoMedia]}>
          <Image source={visual.image} resizeMode={visual.logo ? 'contain' : 'cover'}
            accessible={false} style={visual.logo ? styles.logo : styles.photo} />
          <Text style={styles.caption}>{visual.caption}</Text>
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
    })}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  heading: { paddingHorizontal: 2, gap: 3 },
  title: { color: '#172347', fontSize: 20, fontWeight: '800' },
  note: { color: '#526387', fontSize: 13, lineHeight: 18 },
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
