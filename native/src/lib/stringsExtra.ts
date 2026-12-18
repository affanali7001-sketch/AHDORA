/**
 * Urdu, Hindi (Devanagari) and Arabic for the first-run and navigation
 * screens. Any key not listed here falls back to Hinglish (Urdu, Hindi)
 * or English (Arabic), so no screen is ever blank. More keys can be
 * added here without touching screens.
 */
export type LangCode = 'ur' | 'hd' | 'ar';
type Dict = Record<string, string>;

export const URDU: Dict = {
  navHome: 'ہوم', navQuran: 'قرآن', navSalah: 'نماز', navFocus: 'فوکس', navMore: 'مزید',
  continueLabel: 'جاری رکھیں', logIn: 'لاگ اِن', createAccount: 'اکاؤنٹ بنائیں', back: 'واپس',
  loginTitle: 'لاگ اِن', loginSub: 'جاری رکھنے کے لیے اپنے اکاؤنٹ میں داخل ہوں۔',
  email: 'ای میل ایڈریس', password: 'پاس ورڈ', confirmPassword: 'پاس ورڈ دوبارہ لکھیں',
  show: 'دکھائیں', hide: 'چھپائیں', loggingIn: 'لاگ اِن ہو رہا ہے…', forgot: 'پاس ورڈ بھول گئے؟',
  signupTitle: 'اکاؤنٹ بنائیں', signupSub: 'اپنا اکاؤنٹ بنائیں — صرف ایک منٹ۔',
  fullName: 'پورا نام', namePlaceholder: 'آپ کا نام',
  passwordHint: 'پاس ورڈ کم از کم 12 حروف کا ہونا چاہیے۔',
  creatingAccount: 'اکاؤنٹ بن رہا ہے…', alreadyHaveAccount: 'پہلے سے اکاؤنٹ ہے؟ لاگ اِن کریں',
  logOut: 'لاگ آؤٹ', loading: 'لوڈ ہو رہا ہے…',
  welcomeTitle: 'خوش آمدید۔', welcomeSub: 'جہاں چھوڑا تھا وہیں سے شروع کریں۔',
  langTitle: 'اپنی زبان منتخب کریں', langSub: 'ایپ کس زبان میں چلے؟ آپ اسے کبھی بھی پروفائل سے بدل سکتے ہیں۔',
  autoPlay: 'آٹو پلے', interleaveLabel: 'آیت بہ آیت', tilawahTilawat: 'تلاوت', tilawahTarjuma: 'ترجمہ کی آواز',
  nextPage: 'اگلا صفحہ ←', prevPage: '→ پچھلا صفحہ', resetBtn: 'ری سیٹ لنک بھیجیں',
};

export const HINDI: Dict = {
  navHome: 'होम', navQuran: 'क़ुरआन', navSalah: 'नमाज़', navFocus: 'फ़ोकस', navMore: 'और',
  continueLabel: 'आगे बढ़ें', logIn: 'लॉग इन', createAccount: 'अकाउंट बनाएँ', back: 'वापस',
  loginTitle: 'लॉग इन', loginSub: 'जारी रखने के लिए अपने अकाउंट में दाख़िल हों।',
  email: 'ईमेल पता', password: 'पासवर्ड', confirmPassword: 'पासवर्ड दोबारा लिखें',
  show: 'दिखाएँ', hide: 'छुपाएँ', loggingIn: 'लॉग इन हो रहा है…', forgot: 'पासवर्ड भूल गए?',
  signupTitle: 'अकाउंट बनाएँ', signupSub: 'अपना अकाउंट बनाएँ — सिर्फ़ एक मिनट।',
  fullName: 'पूरा नाम', namePlaceholder: 'आपका नाम',
  passwordHint: 'पासवर्ड कम से कम 12 अक्षरों का होना चाहिए।',
  creatingAccount: 'अकाउंट बन रहा है…', alreadyHaveAccount: 'पहले से अकाउंट है? लॉग इन करें',
  logOut: 'लॉग आउट', loading: 'लोड हो रहा है…',
  welcomeTitle: 'वापसी पर स्वागत है।', welcomeSub: 'जहाँ छोड़ा था वहीं से शुरू करें।',
  langTitle: 'अपनी भाषा चुनें', langSub: 'ऐप किस भाषा में चले? आप इसे कभी भी प्रोफ़ाइल से बदल सकते हैं।',
  autoPlay: 'ऑटो-प्ले', interleaveLabel: 'आयत दर आयत', tilawahTilawat: 'तिलावत', tilawahTarjuma: 'तर्जुमे की आवाज़',
  nextPage: 'अगला पन्ना →', prevPage: '← पिछला पन्ना', resetBtn: 'रीसेट लिंक भेजें →',
};

export const ARABIC: Dict = {
  navHome: 'الرئيسية', navQuran: 'القرآن', navSalah: 'الصلاة', navFocus: 'التركيز', navMore: 'المزيد',
  continueLabel: 'متابعة', logIn: 'تسجيل الدخول', createAccount: 'إنشاء حساب', back: 'رجوع',
  loginTitle: 'تسجيل الدخول', loginSub: 'أدخل حسابك للمتابعة.',
  email: 'البريد الإلكتروني', password: 'كلمة المرور', confirmPassword: 'تأكيد كلمة المرور',
  show: 'إظهار', hide: 'إخفاء', loggingIn: 'جارٍ تسجيل الدخول…', forgot: 'نسيت كلمة المرور؟',
  signupTitle: 'إنشاء حساب', signupSub: 'أنشئ حسابك — في دقيقة واحدة فقط.',
  fullName: 'الاسم الكامل', namePlaceholder: 'اسمك',
  passwordHint: 'يجب ألا تقل كلمة المرور عن 12 حرفًا.',
  creatingAccount: 'جارٍ إنشاء الحساب…', alreadyHaveAccount: 'لديك حساب؟ سجّل الدخول',
  logOut: 'تسجيل الخروج', loading: 'جارٍ التحميل…',
  welcomeTitle: 'أهلًا بعودتك.', welcomeSub: 'أكمل من حيث توقفت.',
  langTitle: 'اختر لغتك', langSub: 'بأي لغة تريد تشغيل التطبيق؟ يمكنك تغييرها في أي وقت من الملف الشخصي.',
  autoPlay: 'تشغيل تلقائي', interleaveLabel: 'آية بآية', tilawahTilawat: 'التلاوة', tilawahTarjuma: 'صوت الترجمة',
  nextPage: 'الصفحة التالية ←', prevPage: '→ الصفحة السابقة', resetBtn: 'إرسال رابط إعادة التعيين',
};
