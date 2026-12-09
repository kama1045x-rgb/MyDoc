const diveraBranches = [
  ['divera-astana-bokeikhan', 'Астана', 'ул. Бокейхана, 18', 3],
  ['divera-astana-mankent', 'Астана', 'пер. Манкент, 2', 3],
  ['divera-astana-kosshygululy', 'Астана', 'ул. Шаймердена Косшыгулулы, 3/1, ВП-2', 3],
  ['divera-astana-kabanbay', 'Астана', 'пр. Кабанбай батыра, 47/2', 3],
  ['divera-almaty-shagabutdinova', 'Алматы', 'ул. Шагабутдинова, 150', 2],
  ['divera-almaty-zhambyla', 'Алматы', 'ул. Жамбыла, 211', 2],
  ['divera-shymkent-baiterekova', 'Шымкент', 'ул. Байтерекова, 51/1', 12],
  ['divera-shymkent-askarova', 'Шымкент', 'ул. Аскарова, 1', 12],
  ['divera-aktobe', 'Актобе', 'ул. Ибатова, 43А', 1],
  ['divera-atyrau', 'Атырау', 'мкр. Нурсая, ул. Рысбай Габдиева, 44А', 4],
  ['divera-karaganda-tereshkova', 'Караганда', 'ул. Терешковой, 29', 5],
  ['divera-karaganda-amanzholova', 'Караганда', 'ул. Аманжолова, 76/3', 5],
  ['divera-kokshetau', 'Кокшетау', 'ул. Ауэзова, 210', 6],
  ['divera-kyzylorda', 'Кызылорда', 'ул. Уали Тореалиева, 50', 13],
  ['divera-semey', 'Семей', 'ул. Байсеитова, 82А', 8],
  ['divera-taldykorgan', 'Талдыкорган', 'ул. Гаухар Ана, 87', 9],
  ['divera-uralsk', 'Уральск', 'ул. Темира Масина, 44/1', 10],
  ['divera-oskemen-kaisenova', 'Усть-Каменогорск', 'ул. К. Кайсенова, 56/1', 11],
  ['divera-oskemen-nazarbaeva', 'Усть-Каменогорск', 'пр. Назарбаева, 82', 11],
];

const medikerBranches = [
  ['mediker-yertis', 'Mediker Yertis', 'Павлодар', 'ул. Павлова, 38/1', 'mc-mediker-yertis'],
  ['mediker-yertis-duisembinov', 'Mediker Yertis', 'Павлодар', 'ул. Братьев Дюсембиновых, 4/1', 'mc-mediker-yertis'],
  ['mediker-kaspij', 'Медикер Каспий', 'Актау', '26-й мкр., зд. 17/1', 'mc-mediker-kaspij'],
  ['uzenmedics', 'Uzenmedics', 'Жанаозен', 'мкр. Самал, корп. 39А', 'mc-uzenmedics'],
  ['mediker-ilek', 'Медикер Ilek', 'Актобе', 'ул. Мәңгілік Ел, 21/1', 'mc-mediker-ilek'],
];

const visibleBranches = new Set(['divera-astana-bokeikhan', 'mediker-yertis', 'uzenmedics']);

module.exports = [
  ...diveraBranches.map(([id, city, street, cityCode]) => ({
    id, archived: !visibleBranches.has(id), name: 'DiVera', city, address: city + ', ' + street, visual: 'divera',
    source: 'https://divera.kz/ru?writecityincookie=' + cityCode,
  })),
  ...medikerBranches.map(([id, name, city, street, slug]) => ({
    id, archived: !visibleBranches.has(id), name, city, address: city + ', ' + street, visual: slug.slice(3),
    source: 'https://mediker.kz/medicinskie-centry/' + slug,
  })),
];
