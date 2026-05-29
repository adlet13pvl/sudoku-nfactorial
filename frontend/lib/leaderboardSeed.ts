// Псевдо-соперники для лидерборда (детерминированно по дате).
// Не претендуем что это «настоящий» онлайн — но даёт ощущение соревнования.
// В README честно пишем: «MVP-лидерборд, online sync в Pro».

import { dateSeed, mulberry32 } from './sudoku';
import type { LeaderboardEntry } from './storage';

const NAMES = [
  'Айгерим', 'Тимур', 'Данияр', 'Алина', 'Бек', 'Куаныш',
  'Айдар', 'Жанель', 'Нурлан', 'Сабина', 'Ержан', 'Камила',
  'Арман', 'Дина', 'Алишер', 'Гульнара', 'Айбек', 'Лейла',
];
const CITIES = ['Алматы', 'Астана', 'Шымкент', 'Караганда', 'Актобе', 'Атырау'];

export function dailyRivals(date = new Date()): LeaderboardEntry[] {
  const rnd = mulberry32(dateSeed(date));
  const dateKey = date.toISOString().slice(0, 10);
  const out: LeaderboardEntry[] = [];
  for (let i = 0; i < 12; i++) {
    const name = NAMES[Math.floor(rnd() * NAMES.length)];
    const city = CITIES[Math.floor(rnd() * CITIES.length)];
    const seconds = 180 + Math.floor(rnd() * 900); // 3..18 минут
    const mistakes = Math.floor(rnd() * 4);
    out.push({ name, city, date: dateKey, seconds, mistakes });
  }
  out.sort((a, b) => a.seconds - b.seconds);
  return out;
}
