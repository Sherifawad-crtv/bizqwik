// Arabic for the screens that have it (Desk, Clients, client profile). English text is the key.
// Placeholders: {n}. AR_PATTERNS turn the sentences the rules code writes in English into Arabic.
export const AR: Record<string, string> = {
  // Frame
  "Desk": "المكتب", "Bookings": "الحجوزات", "Clients": "العملاء", "Activity": "النشاط", "FRONT DESK": "مكتب الاستقبال", "Account": "الحساب",
  // Desk
  "Find a client or scan": "ابحث عن عميل أو امسح الكود", "Walk-in": "زيارة بدون حجز", "New client": "عميل جديد", "+ New client": "+ عميل جديد",
  "checked in today": "حضور اليوم", "drop-ins": "زيارات فردية", "in the last 2 hours": "في آخر ساعتين",
  "Drop-in pass": "زيارة فردية", "Guest pass": "دعوة ضيف", "See all": "عرض الكل", "Now": "الآن", "Next": "التالية", "Clear": "مسح", "Guest invitation": "دعوة ضيف", "Renew plan": "تجديد اشتراك",
  "Today's classes": "حصص اليوم", "All bookings": "كل الحجوزات", "No classes today": "لا توجد حصص اليوم", "Classes show up here as they're scheduled.": "تظهر الحصص هنا فور جدولتها.", "Open full calendar": "افتح التقويم كاملاً",
  "Needs attention": "يحتاج متابعة", "Recent activity": "آخر النشاط", "Full activity & logs": "كل النشاط والسجلات", "Nothing yet today": "لا شيء حتى الآن اليوم", "Find a client": "ابحث عن عميل",
  "Check-ins and drop-ins show up here as they happen.": "يظهر الحضور والزيارات الفردية هنا فور حدوثها.",
  "No one booked": "لا حجوزات", "NOW": "الآن", "NEXT": "التالية", "DONE": "انتهت",
  "Hi, {name}": "أهلاً، {name}", "Good morning, {name}": "صباح الخير، {name}", "Good afternoon, {name}": "مساء الخير، {name}", "Good evening, {name}": "مساء الخير، {name}",
  "Check in": "تسجيل حضور", "Options": "خيارات", "Done": "تم",
  "Checked in": "حضور", "Drop-ins": "زيارات فردية", "Last 2 hours": "آخر ساعتين",
  // Clients
  "Search by name or phone": "ابحث بالاسم أو الهاتف", "All": "الكل", "Active": "نشط", "Ending soon": "ينتهي قريباً", "Expired": "منتهي", "No plan": "بدون اشتراك",
  "All clients": "كل العملاء", "No clients yet": "لا يوجد عملاء بعد", "No one matches that search": "لا أحد يطابق هذا البحث",
  "Check the spelling, or search by phone number instead.": "راجع الإملاء أو ابحث برقم الهاتف.",
  "Client": "العميل", "Phone": "الهاتف", "Plan": "الاشتراك", "Status": "الحالة", "Ends / left": "الانتهاء / المتبقي", "Coach": "المدرب",
  "Nothing active": "لا يوجد اشتراك نشط", "All sessions used": "استُخدمت كل الجلسات",
  // Profile
  "Overview": "نظرة عامة", "History": "السجل", "Bookings tab": "الحجوزات",
  "Sell PT": "بيع PT", "Sell a plan": "بيع اشتراك", "Renew": "تجديد", "Call": "اتصال", "More": "المزيد", "Back": "رجوع", "Close": "إغلاق",
  "View profile": "عرض الملف", "Open full profile": "فتح الملف كاملاً", "Client profile": "ملف العميل", "Client not found": "العميل غير موجود",
  "days left": "يوم متبقي", "day left": "يوم متبقي", "sessions left": "جلسات متبقية", "classes left": "حصص متبقية", "left": "متبقي",
  "Paid": "المدفوع", "Bought": "تاريخ الشراء", "Sold by": "البائع", "Location": "الفرع", "Not set": "غير محدد", "Plan ended": "انتهى الاشتراك",
  "Renew or sell a drop-in before checking in.": "جدّد الاشتراك أو بع زيارة فردية قبل تسجيل الحضور.",
  "Sell them a plan to check them in.": "بع العميل اشتراكاً لتسجيل حضوره.",
  "Nothing here yet": "لا شيء هنا بعد", "History shows up here as things happen.": "يظهر السجل هنا فور حدوث الأشياء.",
  "No bookings yet": "لا حجوزات بعد", "Class bookings show up here.": "تظهر حجوزات الحصص هنا.",
  "Upcoming": "القادمة", "Past": "السابقة", "Today": "اليوم", "Yesterday": "أمس",
  "Checked in by {name}": "سجّل الحضور {name}", "Earned points": "نقاط مكتسبة", "Refund": "استرداد", "Booked {title}": "حجز {title}",
  "Bought {name}": "اشترى {name}", "Drop-in": "زيارة فردية", "Class booking": "حجز حصة", "Booked": "محجوز", "Arrived": "حضر", "No-show": "لم يحضر",
  "arrived": "حضر", "no-show": "لم يحضر", "booked": "محجوز", "Desk refund": "استرداد من المكتب", "Refunded to wallet": "استرداد إلى المحفظة",
  "Wallet credit": "رصيد المحفظة", "Showing the latest events from the activity log.": "الأحداث الأخيرة من سجل النشاط.",
  "Couldn't load history": "تعذّر تحميل السجل", "Try again": "حاول مرة أخرى", "pts": "نقطة", "by {name}": "بواسطة {name}",
  "Plan left": "المتبقي من الاشتراك", "Started": "بدأ", "Ends": "ينتهي", "Ended": "انتهى", "No location": "بدون فرع",
  "Coach: {name}": "المدرب: {name}", "Language": "اللغة", "No class today": "لا توجد حصص",
};

export const AR_PATTERNS: [RegExp, string][] = [
  [/^ENDS IN (\d+) DAYS$/, "ينتهي خلال $1 أيام"], [/^ENDS TODAY$/, "ينتهي اليوم"], [/^ENDS TOMORROW$/, "ينتهي غداً"],
  [/^(\d+) LEFT$/, "متبقي $1"], [/^PT ONLY · (\d+) LEFT$/, "PT فقط · متبقي $1"], [/^ACTIVE$/, "نشط"], [/^EXPIRED$/, "منتهي"], [/^NO PLAN$/, "بدون اشتراك"], [/^FROZEN$/, "مجمّد"], [/^NO SESSIONS$/, "لا جلسات"],
  [/^Ends in (\d+) days$/, "ينتهي خلال $1 أيام"], [/^Ends today$/, "ينتهي اليوم"], [/^Ends tomorrow$/, "ينتهي غداً"],
  [/^(\d+) sessions? left$/, "متبقي $1 جلسات"], [/^(\d+) PT sessions? left$/, "متبقي $1 جلسات PT"],
  [/^(\d+) plans? ending soon$/, "$1 اشتراكات تنتهي قريباً"], [/^(\d+) expired plans?$/, "$1 اشتراكات منتهية"],
  [/^(\d+) booked$/, "$1 محجوز"], [/^(\d+) of (\d+) sessions left$/, "$1 من $2 جلسة متبقية"], [/^(\d+) of (\d+) classes left$/, "$1 من $2 حصة متبقية"],
  [/^just now$/, "الآن"], [/^(\d+) min ago$/, "منذ $1 دقيقة"], [/^(\d+) hrs? ago$/, "منذ $1 ساعة"],
  [/^Checked in · by (.+)$/, "حضور · بواسطة $1"], [/^Checked in · \+(\d+) pts$/, "حضور · +$1 نقطة"], [/^Checked in$/, "حضور"],
  [/^Renew to let them check in$/, "جدّد ليتمكنوا من تسجيل الحضور"],
];
