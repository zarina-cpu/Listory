import {
  Apple, BookOpen, CakeSlice, ChefHat, CircleCheckBig, CircleQuestionMark, Dumbbell, Film, Gamepad2, Gift,
  GraduationCap, Heart, House, KeyRound, Keyboard, List, type LucideIcon, MapPin, Music, Palette, PawPrint, Pill,
  Plane, Repeat, ShoppingCart, Sparkles, Star, Target, Utensils, Wallet,
} from "lucide-react";

export const ICONS: Record<string, { icon: LucideIcon; label: string }> = {
  list: { icon: List, label: "Список" },
  cart: { icon: ShoppingCart, label: "Корзина" },
  check: { icon: CircleCheckBig, label: "Галочка" },
  target: { icon: Target, label: "Цель" },
  key: { icon: KeyRound, label: "Ключ" },
  film: { icon: Film, label: "Фильм" },
  book: { icon: BookOpen, label: "Книга" },
  repeat: { icon: Repeat, label: "Повтор" },
  cake: { icon: CakeSlice, label: "Торт" },
  plane: { icon: Plane, label: "Самолёт" },
  pin: { icon: MapPin, label: "Место" },
  gift: { icon: Gift, label: "Подарок" },
  utensils: { icon: Utensils, label: "Приборы" },
  apple: { icon: Apple, label: "Яблоко" },
  chef: { icon: ChefHat, label: "Колпак повара" },
  question: { icon: CircleQuestionMark, label: "Вопрос" },
  pill: { icon: Pill, label: "Таблетка" },
  graduation: { icon: GraduationCap, label: "Учёба" },
  dumbbell: { icon: Dumbbell, label: "Гантель" },
  palette: { icon: Palette, label: "Палитра" },
  keyboard: { icon: Keyboard, label: "Клавиатура" },
  gamepad: { icon: Gamepad2, label: "Геймпад" },
  sparkles: { icon: Sparkles, label: "Блеск" },
  heart: { icon: Heart, label: "Сердце" },
  star: { icon: Star, label: "Звезда" },
  home: { icon: House, label: "Дом" },
  music: { icon: Music, label: "Музыка" },
  paw: { icon: PawPrint, label: "Лапа" },
  wallet: { icon: Wallet, label: "Кошелёк" },
};

export function ListIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (ICONS[name] ?? ICONS.list).icon;
  return <Icon className={className} aria-hidden />;
}
