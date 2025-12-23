# 🚀 تشغيل التطبيق

## الخطوات المطلوبة:

### 1. تثبيت Flutter SDK
قبل أي شيء، لازم يكون عندك Flutter مثبت:
- تحميل من: https://flutter.dev/docs/get-started/install/windows
- تأكد من التثبيت: `flutter doctor`

### 2. تنصيب المكتبات
```bash
cd c:\Users\Ibrahim\OneDrive\Desktop\cs50\htcsjspyc\hellopy\smart_todo_app
flutter pub get
```

### 3. توليد الكود (Code Generation)
```bash
flutter pub run build_runner build --delete-conflicting-outputs
```

هذا يولد ملفات `.freezed.dart` و `.g.dart` الضرورية.

### 4. تشغيل التطبيق
```bash
flutter run
```

---

## المزايا الحالية:

✅ إضافة مهام
✅ تحديد المهام كمكتملة
✅ حذف المهام  
✅ فلترة (الكل، اليوم، القادمة، المكتملة)
✅ حفظ البيانات محلياً (Offline)
✅ OLED Dark Mode

---

## ملاحظات:

- الخطوط (Cairo/Inter) اختيارية للبداية
- الأصوات والـ Haptics موجودة بس placeholders
- التطبيق يشتغل 100% بدون إنترنت
