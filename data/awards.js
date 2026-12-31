/*
 * ═══════════════════════════════════════════════════════════════════
 *  ВСЁ СОДЕРЖИМОЕ ПРЕМИИ — В ЭТОМ ФАЙЛЕ
 * ═══════════════════════════════════════════════════════════════════
 *  Фото — в папке photos/: <id>.jpg (лицо, квадрат), <id>-real.jpg
 *  (обычное фото 3:4) и <id>-poster.jpg (плакат). На вручении обычное
 *  фото переворачивается и превращается в плакат.
 *  Победителей перед вечеринкой можно «засекретить» (см. README).
 * ═══════════════════════════════════════════════════════════════════
 */
window.AWARDS = {
  meta: {
    demo: false,
    title: "Итоги-2026",
    kicker: "Торжественная церемония вручения премии",
    subtitle: "Новогодний огонёк нашего совхоза",
    year: 2026,
    nextYear: 2027,
    host: "",                          // имя ведущего (пусто — без отдельного шага)
    chairman: "Правление совхоза",     // подпись на грамотах
    date: "31 декабря 2026 г.",
    // Адрес сайта на GitHub Pages — для QR-кода, если эфир открыт с диска
    siteUrl: "https://calbenzon.github.io/awards-2026/",
    groupPhoto: "",
    showCountdown: false,              // маленький таймер до Нового года в углу экрана
    lockUntilMidnight: true,           // кнопка «Включить эфир» откроется в 00:00 МСК (R — репетиция)
    showQr: false,                     // QR на страницу грамот в финале (грамоты печатаем)
    gramotaLead: "удостаивается почётного звания",
    chronicleKicker: "Знакомьтесь",
    chronicleTitle: "«Передовики совхоза»",
  },

  /* ── Члены совхоза ──────────────────────────────────────────────── */
  people: [
    { id: "masha",   name: "Маша",           photo: "photos/masha.jpg", real: "photos/masha-real.jpg",   poster: "photos/masha-poster.jpg" },
    { id: "sofia",   name: "София",          photo: "photos/sofia.jpg", real: "photos/sofia-real.jpg",   poster: "photos/sofia-poster.jpg" },
    { id: "katya",   name: "Катя",           photo: "photos/katya.jpg", real: "photos/katya-real.jpg",   poster: "photos/katya-poster.jpg" },
    { id: "anya",    name: "Аня",            photo: "photos/anya.jpg", real: "photos/anya-real.jpg",    poster: "photos/anya-poster.jpg" },
    { id: "polina",  name: "Полина",         photo: "photos/polina.jpg", real: "photos/polina-real.jpg",  poster: "photos/polina-poster.jpg" },
    { id: "vova",    name: "Владимир",       photo: "photos/vova.jpg", real: "photos/vova-real.jpg",    poster: "photos/vova-poster.jpg" },
    { id: "sveta",   name: "Светлана",       photo: "photos/sveta.jpg", real: "photos/sveta-real.jpg",   poster: "photos/sveta-poster.jpg" },
    { id: "ksyusha", name: "Ксюша",          photo: "photos/ksyusha.jpg", real: "photos/ksyusha-real.jpg", poster: "photos/ksyusha-poster.jpg" },
    { id: "guru",    name: "Екатерина", photo: "photos/guru.jpg", real: "photos/guru-real.jpg",    poster: "photos/guru-poster.jpg" },
    { id: "kirill",  name: "Кирилл",         photo: "photos/kirill.jpg", real: "photos/kirill-real.jpg",  poster: "photos/kirill-poster.jpg" },
  ],

  /* ── Почётные звания ─────────────────────────────────────────────
     reason — показывается до вскрытия конверта: зал угадывает, о ком речь.
     winnerNote — финальная фраза при вручении (можно оставить пустой). */
  nominations: [
    {
      id: "masha",
      title: "Передовик заочного образования",
      reason: "За досрочное освобождение от школьной парты и перевод учебного процесса на домашнее производство.",
      winner: "masha",
      winnerNote: "",
    },
    {
      id: "sofia",
      title: "Золотой резерв совхоза",
      reason: "За успешное окончание девятого класса и переход на новую ступень социалистического образования.",
      winner: "sofia",
      winnerNote: "На товарища Софию возлагаются большие надежды!",
    },
    {
      id: "katya",
      title: "Ударник самостоятельного быта",
      reason: "За освоение собственной жилплощади, ведение личного хозяйства и переход на полное самообслуживание без участия родительского комитета.",
      winner: "katya",
      winnerNote: "",
    },
    {
      id: "anya",
      title: "Мастер выездного бытового обслуживания",
      reason: "За организацию бесперебойного парикмахерского обслуживания трудящихся на территории СССР и за его пределами, доставку краски международного значения и поддержание безупречного внешнего вида председателя совхоза.",
      winner: "anya",
      winnerNote: "",
    },
    {
      id: "polina",
      title: "Герой жилищной пятилетки",
      reason: "За успешное переселение в столицу с четырьмя детьми, приобретение двух квартир и досрочное выполнение пятилетнего жилищного плана.",
      winner: "polina",
      winnerNote: "",
    },
    {
      id: "vova",
      title: "Пятилетку за один год!",
      reason: "За досрочное выполнение плана семейного благополучия: приобретение автомобиля, вступление в ряды женихов, переселение на жилплощадь невесты, участие в ремонтно-строительных работах и активную подготовку к созданию новой ячейки общества.",
      winner: "vova",
      winnerNote: "План перевыполнен. Свадьба на контроле у председателя совхоза!",
    },
    {
      id: "sveta",
      title: "Герой продовольственного фронта",
      reason: "За бесперебойное обеспечение трудящихся домашними разносолами, блинами и пирогами, досрочное выполнение плана по приготовлению завтраков и организацию выездного питания коллектива.",
      winner: "sveta",
      winnerNote: "Благодаря товарищу Светлане ни один член совхоза не остался голодным!",
    },
    {
      id: "ksyusha",
      title: "Почётный представитель совхоза за рубежом",
      reason: "За успешный переход к самостоятельной жизни за пределами Советского Союза, освоение быта в Дубае и ведение личного хозяйства без непосредственного надзора председателя совхоза.",
      winner: "ksyusha",
      winnerNote: "",
    },
    {
      id: "guru",
      title: "Мать-героиня на вольных хлебах",
      reason: "За успешный перевод подрастающего поколения на самостоятельное жизнеобеспечение, освоение нового города и возвращение к активной трудовой и личной жизни.",
      winner: "guru",
      winnerNote: "Материнская пятилетка выполнена досрочно. Председатель совхоза вышла на оперативный простор!",
    },
    {
      id: "kirill",
      title: "Пионер года",
      reason: "За успешное вступление в ряды дружного коллектива, проявленную смелость при знакомстве с членами совхоза и готовность к участию в общественной жизни.",
      winner: "kirill",
      winnerNote: "Принят в коллектив единогласно. Испытательный срок пройден. Отныне — свой товарищ!",
    },
  ],

  /* ── «Рекламная пауза» ─────────────────────────────────────────── */
  ads: [
    {
      kicker: "Покупайте",
      title: "Краску международного значения",
      text: "Доставка в любую точку СССР и за его пределы",
      slogan: "Внешний вид — лицо совхоза!",
      theme: "red",
    },
    {
      kicker: "Товарищ!",
      title: "Пироги — не дефицит!",
      text: "Требуйте добавки у героев продовольственного фронта",
      slogan: "Ни один член совхоза не останется голодным",
      theme: "cream",
    },
    {
      kicker: "Внимание!",
      title: "Звони в родной совхоз!",
      text: "Из столицы, из Дубая, с новой жилплощади — председатель ждёт отчёта",
      slogan: "Связь с коллективом — дело чести",
      theme: "blue",
    },
  ],

  /* ── «План перевыполнен!» — итоги года в цифрах ───────────────── */
  stats: [
    { value: 10, label: "почётных званий присвоено" },
    { value: 2,  label: "квартиры приобретено" },
    { value: 4,  label: "ребёнка переехали в столицу" },
    { value: 1,  label: "автомобиль и один жених" },
    { value: 1,  label: "представительство совхоза в Дубае" },
    { value: "∞", label: "блинов и пирогов" },
  ],

  /* ── Кинохроника: знакомство с членами совхоза ────────────────── */
  chronicle: [
    { photo: "photos/masha.jpg",   caption: "Товарищ Маша" },
    { photo: "photos/sofia.jpg",   caption: "Товарищ София" },
    { photo: "photos/katya.jpg",   caption: "Товарищ Катя" },
    { photo: "photos/anya.jpg",    caption: "Товарищ Аня" },
    { photo: "photos/polina.jpg",  caption: "Товарищ Полина" },
    { photo: "photos/vova.jpg",    caption: "Товарищ Владимир" },
    { photo: "photos/sveta.jpg",   caption: "Товарищ Светлана" },
    { photo: "photos/ksyusha.jpg", caption: "Товарищ Ксюша" },
    { photo: "photos/guru.jpg",    caption: "Товарищ Екатерина" },
    { photo: "photos/kirill.jpg",  caption: "Товарищ Кирилл" },
  ],

  /* ── Порядок эфира. Уберите строку — блок пропадёт. ─────────────
     intro · chronicle · nomination:<id> · ads:<№>,<№> · stats ·
     likometr · countdown (отсчёт до 00:00 МСК) · finale                                  */
  program: [
    "intro",
    // "chronicle",   // кинохроника — убрана
    "nomination:masha",
    "nomination:sofia",
    "nomination:katya",
    "nomination:anya",
    "ads:0,1",
    "nomination:polina",
    "nomination:vova",
    "nomination:sveta",
    // "stats",       // итоги в цифрах — убраны
    "nomination:ksyusha",
    "nomination:guru",
    "nomination:kirill",
    "ads:2",
    "likometr",
    // "countdown",   // отсчёт до 00:00 МСК — включим позже
    "finale",
  ],
};
