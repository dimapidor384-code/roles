window.CONFIG = {

  // Картинка роли в профиле: поле img у роли.
  // Если img не указан — берётся ROLE_IMG_DIR + id роли + ".png" (например assets/roles/r1.png).
  // Если файла нет — показывается голова Стива.
  ROLE_IMG_DIR: "assets/roles/",

  // Если проверка ника не смогла его подтвердить (не найден или сервисы не ответили), показывается кнопка
  // «Мой ник верный — продолжить». В админке такие роли помечаются «ник не проверен». false — убрать кнопку.
  ALLOW_UNVERIFIED: true,

  // Поиск ников, которых нет в кэше Geyser. Без ключа сайт ищет через бесплатные сервисы (иногда они упираются в лимит Xbox).
  // Надёжнее — свой бесплатный ключ OpenXBL: зайди на xbl.io, войди через Microsoft и вставь API Key между кавычками.
  // Ключ будет виден всем, кто откроет сайт, поэтому бери его от отдельного (не основного) аккаунта Microsoft.
  XBL_KEY: "",

  CITIES: [
    {
      id: "city1",
      name: "Бравл Таун",
      roles: [
        { id: "r1", name: "Классическая Шелли", img: "assets/roles/r1.png" },
        { id: "r2", name: "Эль Примо", img: "assets/roles/r2.png" },
        { id: "r3", name: "Алый рикошет", img: "assets/roles/r3.png" },
        { id: "r4", name: "Спайк", img: "assets/roles/r4.png" },
        { id: "r5", name: "Булл", img: "assets/roles/r5.png" },
        { id: "r6", name: "Ураганный Эдгар", img: "assets/roles/r6.png" },
        { id: "r7", name: "Поко", img: "assets/roles/r7.png" },
        { id: "r8", name: "Сэм", img: "assets/roles/r8.png" },
        { id: "r9", name: "Бэлль", img: "assets/roles/r9.png" },
        { id: "r10", name: "Джесси", img: "assets/roles/r10.png" },
        { id: "r11", name: "Роза", img: "assets/roles/r11.png" },
        { id: "r12", name: "Мортис", img: "assets/roles/r12.png" }
      ]
    },
    {
      id: "city2",
      name: "???",
      roles: []
    }
  ],

  ADMIN_IDS: [7965067916],

  DB_URL: "https://roles-7a904-default-rtdb.firebaseio.com"
};
