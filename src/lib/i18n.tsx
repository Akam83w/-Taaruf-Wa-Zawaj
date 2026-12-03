import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export type AppLanguage = 'ar' | 'ku' | 'en'
type Dictionary = Record<string, string>

const dictionaries: Record<AppLanguage, Dictionary> = {
  ar: {
    loading:'جاري التحميل...', welcome:'أهلاً بك في نصيب', completeProfile:'كمّل ملفك الشخصي حتى نرشّح لك أشخاصاً مناسبين. التسجيل والترشيحات مجانية.',
    saveStart:'احفظ وابدأ', logout:'تسجيل الخروج', suspended:'حسابك موقوف', suspendedText:'تم إيقاف هذا الحساب بسبب مخالفة شروط الاستخدام.',
    hello:'أهلاً', recommendations:'ترشيحات', likes:'الإعجابات', chats:'محادثات', subscription:'الاشتراك', myAccount:'حسابي', admin:'الإدارة',
    language:'لغة التطبيق', arabic:'العربية', kurdish:'الكردية', english:'الإنجليزية', languageSaved:'تم حفظ اللغة',
    aboutYou:'عنك', firstName:'الاسم الأول', gender:'الجنس', cannotChange:'ما يتغير بعد التسجيل', male:'ذكر', female:'أنثى', age:'العمر',
    governorate:'المحافظة', city:'المدينة / القضاء', choose:'اختر', education:'المستوى الدراسي', job:'العمل', whatLookingFor:'شنو تدور؟',
    marriage:'زواج', acquaintance:'تعارف', interests:'اهتماماتك', privacy:'خصوصية معلوماتي', privacyHint:'فعّل فقط المعلومات التي تسمح للآخرين برؤيتها في ملفك. كل الخيارات مخفية افتراضياً.',
    public:'ظهور للعام', private:'أنا فقط', bio:'نبذة عنك (اختياري)', bioPlaceholder:'اكتب بسطرين شخصيتك وشنو تدور بالشريك. لا تكتب رقم هاتفك أو عنوانك.',
    desiredPartner:'الشخص المطلوب', ageFrom:'من عمر', ageTo:'إلى عمر', sameCity:'أريد من نفس مدينتي فقط', confirm:'أؤكد أني أقيم في العراق وعمري 18 سنة فأكثر، وأن معلوماتي صحيحة.',
    chooseGender:'اختر الجنس.', chooseGoal:'اختر هدفك: زواج أو تعارف.', chooseCity:'اختر المحافظة.', chooseEducation:'اختر المستوى الدراسي.',
    save:'حفظ', saving:'جاري الحفظ...', saved:'تم الحفظ.', editProfile:'تعديل معلوماتي', settings:'الإعدادات', accountSettings:'إعدادات الحساب والبريد الإلكتروني',
    email:'البريد الإلكتروني', discover:'اكتشف الأشخاص', discoveryTagline:'رحلة البحث عن شريك', discoverSubtitle:'تعارف جاد يبدأ بتوافق واحترام متبادل.',
    mutualLike:'إعجاب متبادل', privateChat:'محادثة خاصة', filters:'تصفية النتائج', clearFilters:'مسح الفلاتر', searchPlaceholder:'ابحث بالاسم فقط',
    allCities:'كل المحافظات', minAge:'العمر من', maxAge:'العمر إلى', matchingHint:'نسبة التوافق تقديرية حسب المحافظة والعمل أو الدراسة والتحصيل الدراسي.', swipeHint:'اسحب البطاقة يمين للإعجاب أو يسار للتخطي.',
    suggestions:'مقترحات تناسبك', profile:'ملف', noProfiles:'بعد ما عدنا ملفات مناسبة', noFilterResults:'ماكو نتائج بهالفلاتر',
    noProfilesText:'لما ينضم أشخاص جدد وتكتمل ملفاتهم، راح تظهر هنا. ما نعرض حسابات وهمية أو بيانات تجريبية.',
    noResultsText:'غيّر المحافظة أو وسّع نطاق العمر حتى تشوف نتائج أكثر.', resetSearch:'إعادة ضبط البحث', pass:'تخطي', like:'إعجاب',
    hideDetails:'إخفاء التفاصيل', showDetails:'عرض كل التفاصيل', goalHidden:'الهدف غير معلن', educationLabel:'الدراسة', goalLabel:'الهدف',
    interestsLabel:'الاهتمامات', justMoment:'لحظة…', passed:'تم تخطي الملف.', likesSent:'تم إرسال إعجابك.', compatibility:'توافق',
    likesSubtitle:'اعرف من مهتم بملفك، وتواصلوا لما يصير الإعجاب متبادلاً.', received:'وصلتني', sent:'أرسلتها',
    noIncoming:'ما وصلتك إعجابات بعد', noOutgoing:'ما أرسلت إعجابات بعد', completeAndInteract:'كمّل ملفك وتفاعل مع الأشخاص حتى تزيد فرص التوافق.',
    goDiscover:'ارجع إلى صفحة اكتشف الأشخاص وأرسل إعجابك لمن يناسبك.', waiting:'بانتظار الإعجاب المتبادل', passedStatus:'تم التخطي',
    yourChats:'محادثاتك', noChats:'ما عندك محادثات بعد. افتح "ترشيحات" وابدأ محادثة مع شخص يناسبك.',
    lockedChat:'فعّل الاشتراك لقراءة المحادثة', locked:'مقفلة', startGreeting:'ابدأ بالسلام',
    subscriptionText:'التسجيل والترشيحات مجانية. المحادثة تحتاج اشتراكاً فعالاً.', chatFree:'المحادثة مجانية حالياً.',
    noSubscription:'ما عندك اشتراك فعّال.', payment:'الدفع عبر كي كارد', paymentSoon:'الدفع عبر كي كارد قيد التجهيز وسيتفعّل قريباً. ما تحتاج تدفع الآن.',
    payer:'اسم صاحب التحويل', transaction:'رقم العملية في إيصال SuperQi', receipt:'صورة وصل التحويل أو ملف PDF (اختياري)',
    sendPayment:'أرسلت المبلغ، أرسل الطلب', sending:'جاري الإرسال...', pending:'طلبك قيد المراجعة. سيتفعّل اشتراكك بعد التأكد من التحويل.',
    profileTitle:'ملفك الشخصي في نصيب', aboutMe:'نبذة عني', noBio:'لا توجد نبذة حالياً', publicVisibility:'ظهور للعام',
    changePhoto:'تغيير صورة الملف الشخصي', uploadPhoto:'تحميل صورة للملف الشخصي', photoHint:'صورة بصيغة JPG أو PNG أو WebP، بحد أقصى 5 ميغابايت',
    backProfile:'رجوع إلى حسابي', accountEmail:'البريد الإلكتروني', signIn:'تسجيل الدخول', register:'إنشاء حساب جديد', newAccount:'حساب جديد',
    password:'كلمة المرور', passwordHint:'8 أحرف أو أكثر', loginIntro:'سجّل بإيميلك وكلمة المرور. ماكو رمز تحقق ولا رسالة بريد بهالمرحلة التجريبية.',
    enter:'دخول', wait:'لحظة، جاري المعالجة...', home:'الرجوع للصفحة الرئيسية',
    maleLabel:'ذكر', femaleLabel:'أنثى', cityOther:'مدينة عراقية أخرى', profileSaved:'تم الحفظ بنجاح', homeHero:'تعارف وزواج بجدية، داخل العراق', homeText:'ترشيحات حسب العمر والمدينة والاهتمامات، ومحادثة تحت إدارتك مع حظر وإبلاغ لحمايتك.', startFree:'ابدأ مجاناً', step1:'سجّل بإيميلك', step1Text:'أنشئ حسابك أو ادخل بكلمة المرور.', step2:'اكتب ملفك ومواصفاتك', step2Text:'العمر والمدينة والدراسة والاهتمامات وهدفك: زواج أو تعارف.', step3:'شوف ترشيحاتك مجاناً', step3Text:'أشخاص حقيقيون مرتبون حسب نسبة التوافق.', step4:'ابدأ المحادثة', step4Text:'المحادثة بالاشتراك، وتدفع عبر كي كارد.', rules:'شروط أساسية', rule1:'الخدمة للمقيمين في العراق فقط، وللأعمار 18 سنة فأكثر.', rule2:'أي حساب مخالف أو مسيء يُوقف.', rule3:'لا تشارك رقم هاتفك أو مالك مع أحد قبل ما تتأكد منه.', chatBack:'رجوع', chatProfile:'الملف الشخصي', block:'حظر', report:'إبلاغ عن هذا الحساب', reportReason:'سبب البلاغ', reportDetails:'تفاصيل إضافية (اختياري)', sendReport:'أرسل البلاغ', cancel:'إلغاء', closeProfile:'إغلاق الملف', profileLoading:'جاري تحميل الملف...', otherHidden:'هذا الشخص مخلي معلوماته الإضافية مخفية.', greeting:'ابدأ بالسلام والتعارف باحترام.', messagePlaceholder:'اكتب رسالتك...', send:'إرسال', messageError:'ما انرسلت الرسالة. جرّب مرة ثانية.', blockConfirm:'تريد تحظر هذا الشخص؟ ما راح تشوفه وما يشوفك.', blockError:'ما تم الحظر. جرّب مرة ثانية.', reportSuccess:'وصلنا بلاغك وتم حظر هذا الشخص تلقائياً. شكراً لك.', reportError:'ما انرسل البلاغ. جرّب مرة ثانية.', noReason:'اختر سبب البلاغ.', activateSubscription:'فعّل الاشتراك', subscriptionHeading:'الاشتراك', subscriptionText:'التسجيل والترشيحات مجانية. المحادثة تحتاج اشتراكاً فعالاً.', chatFree:'المحادثة مجانية حالياً.', noSubscription:'ما عندك اشتراك فعّال.', activeUntil:'اشتراكك فعّال حتى', payment:'الدفع عبر كي كارد', paymentSoon:'الدفع عبر كي كارد قيد التجهيز وسيتفعّل قريباً. ما تحتاج تدفع الآن.', scanQR:'امسح رمز QR للدفع عبر SuperQi', transferCard:'حوّل مبلغ الباقة من تطبيق كي كارد إلى البطاقة:', payStep1:'ادفع قيمة الباقة المحددة أعلاه باستخدام رمز QR.', payStep2:'اكتب اسم صاحب التحويل ورقم العملية بالأسفل.', payStep3:'نراجع الطلب ونفعّل اشتراكك بعد التأكد من وصول المبلغ.', pending:'طلبك قيد المراجعة. سيتفعّل اشتراكك بعد التأكد من التحويل.', payer:'اسم صاحب التحويل', transaction:'رقم العملية في إيصال SuperQi', receipt:'صورة وصل التحويل أو ملف PDF (اختياري)', receiptSize:'حجم الوصل يجب ألا يتجاوز 5 ميغابايت.', submitPayment:'أرسلت المبلغ، أرسل الطلب', sending:'جاري الإرسال...', sessionExpired:'انتهت جلسة الدخول. سجّل دخولك مرة ثانية.', genericError:'صار خطأ. جرّب مرة ثانية.', blockedUsers:'المحظورون', blockedByMe:'قمت بحظرهم', blockedMe:'قاموا بحظري', noBlockedByMe:'ما حظرت أي شخص.', noBlockedMe:'ماكو أشخاص حاظرينك.', blockedTag:'محظور', youBlockedThis:'أنت حظرت هذا الحساب', blockedYou:'هذا الحساب حظرك', unblock:'إلغاء الحظر', unblockConfirm:'تريد تلغي الحظر عن هذا الشخص؟', unblockSuccess:'تم إلغاء الحظر.', unblockError:'تعذر إلغاء الحظر. جرّب مرة ثانية.'
  },
  ku: {
    loading:'بارکردن...', welcome:'بەخێربێیت بۆ نەسیب', completeProfile:'پرۆفایلەکەت تەواو بکە بۆ ئەوەی کەسانی گونجاوت پێشنیار بکەین. تۆمارکردن و پێشنیارەکان بەخۆڕایین.',
    saveStart:'پاشەکەوت بکە و دەست پێ بکە', logout:'چوونەدەرەوە', suspended:'هەژمارەکەت ڕاگیراوە', suspendedText:'ئەم هەژمارە بەهۆی پێشێلکردنی مەرجەکان ڕاگیراوە.',
    hello:'بەخێربێیت', recommendations:'پێشنیارەکان', likes:'حەزەکان', chats:'چاتەکان', subscription:'بەشداری', myAccount:'هەژمارەکەم', admin:'بەڕێوەبردن',
    language:'زمانی ئەپ', arabic:'عەرەبی', kurdish:'کوردی', english:'ئینگلیزی', languageSaved:'زمانەکە پاشەکەوت کرا',
    aboutYou:'دەربارەی تۆ', firstName:'ناوی یەکەم', gender:'ڕەگەز', cannotChange:'دوای تۆمارکردن ناگۆڕدرێت', male:'نێر', female:'مێ', age:'تەمەن',
    governorate:'پارێزگا', city:'شار / قەزا', choose:'هەڵبژێرە', education:'ئاستی خوێندن', job:'کار', whatLookingFor:'بەدوای چی دەگەڕێیت؟',
    marriage:'هاوسەرگیری', acquaintance:'ناسین', interests:'حەزەکانت', privacy:'تایبەتمەندی زانیارییەکانم', privacyHint:'تەنها ئەو زانیارییانە پیشان بدە کە ڕێگە دەدەیت کەسانی تر بیبینن. هەموو هەڵبژاردەکان لە بنەڕەتدا شاراون.',
    public:'بۆ هەمووان دیارە', private:'تەنها من', bio:'دەربارەی خۆت (ئارەزوومەندانە)', bioPlaceholder:'بە دوو دێڕ کەسایەتی خۆت و ئەوەی لە هاوبەشەکەت دەوێت بنووسە. ژمارەی تەلەفۆن یان ناونیشان مەنووسە.',
    desiredPartner:'هاوبەشی داواکراو', ageFrom:'لە تەمەنی', ageTo:'تا تەمەنی', sameCity:'تەنها لە هەمان شارم دەوێت', confirm:'پشتڕاست دەکەمەوە لە عێراق دەژیم و تەمەنم ١٨ ساڵ یان زیاترە و زانیارییەکانم ڕاستن.',
    chooseGender:'ڕەگەز هەڵبژێرە.', chooseGoal:'ئامانجەکەت هەڵبژێرە: هاوسەرگیری یان ناسین.', chooseCity:'پارێزگا هەڵبژێرە.', chooseEducation:'ئاستی خوێندن هەڵبژێرە.',
    save:'پاشەکەوتکردن', saving:'پاشەکەوت دەکرێت...', saved:'پاشەکەوت کرا.', editProfile:'دەستکاری زانیارییەکانم', settings:'ڕێکخستنەکان', accountSettings:'ڕێکخستنی هەژمار و ئیمەیڵ',
    email:'ئیمەیڵ', discover:'کەسان بدۆزەرەوە', discoveryTagline:'گەڕان بەدوای هاوبەش', discoverSubtitle:'ناسینێکی جدی بە گونجانی و ڕێزگرتنی دوولایەنە دەست پێ دەکات.',
    mutualLike:'حەزی دوولایەنە', privateChat:'چاتی تایبەت', filters:'پاڵاوتنی ئەنجامەکان', clearFilters:'پاککردنەوەی پاڵاوتنەکان', searchPlaceholder:'تەنها بە ناو بگەڕێ',
    allCities:'هەموو پارێزگاکان', minAge:'تەمەن لە', maxAge:'تەمەن تا', matchingHint:'ڕێژەی گونجان بە پێی پارێزگا، کار یان خوێندکاربوون، و ئاستی خوێندن هەژمار دەکرێت.', swipeHint:'کارتیەکە بۆ لای ڕاست ڕابکێشە بۆ حەز، بۆ لای چەپ بۆ تێپەڕاندن.',
    suggestions:'پێشنیارە گونجاوەکان', profile:'پرۆفایل', noProfiles:'هێشتا پرۆفایلی گونجاومان نییە', noFilterResults:'هیچ ئەنجامێک لەم پاڵاوتنانەدا نییە',
    noProfilesText:'کاتێک کەسانی نوێ تۆمار ببن و پرۆفایلەکانیان تەواو بکەن، لێرە دەردەکەون. هەژماری ساختە پیشان نادەین.',
    noResultsText:'پارێزگا بگۆڕە یان مەودای تەمەن فراوان بکە بۆ بینینی ئەنجامی زیاتر.', resetSearch:'ڕێکخستنەوەی گەڕان', pass:'تێپەڕاندن', like:'حەز',
    hideDetails:'شاردنەوەی وردەکارییەکان', showDetails:'بینینی هەموو وردەکارییەکان', goalHidden:'ئامانج دیار نییە', educationLabel:'خوێندن', goalLabel:'ئامانج',
    interestsLabel:'حەزەکان', justMoment:'چاوەڕێ بکە…', passed:'پرۆفایلەکە تێپەڕێندرا.', likesSent:'حەزەکەت نێردرا.', compatibility:'گونجان',
    likesSubtitle:'بزانە کێ گرنگی بە پرۆفایلەکەت دەدات، و کاتێک حەزەکە دوولایەنە بوو پەیوەندی بکەن.', received:'گەیشتووەکان', sent:'نێردراوەکان',
    noIncoming:'هێشتا هیچ حەزێکت پێ نەگەیشتووە', noOutgoing:'هێشتا هیچ حەزێکت نەناردووە', completeAndInteract:'پرۆفایلەکەت تەواو بکە و لەگەڵ کەسانی تر کارلێک بکە بۆ زیادکردنی دەرفەتی گونجان.',
    goDiscover:'بگەڕێوە بۆ بەشی دۆزینەوە و حەز بۆ ئەو کەسانە بنێرە کە گونجاون.', waiting:'چاوەڕێی حەزی دوولایەنەیە', passedStatus:'تێپەڕێندرا',
    yourChats:'چاتەکانت', noChats:'هێشتا چاتت نییە. بڕۆ بۆ پێشنیارەکان و لەگەڵ کەسێکی گونجاو گفتوگۆ دەست پێ بکە.',
    lockedChat:'بەشداری چالاک بکە بۆ خوێندنەوەی چات', locked:'داخراوە', startGreeting:'بە سڵاو دەست پێ بکە',
    subscriptionText:'تۆمارکردن و پێشنیارەکان بەخۆڕایین. چات پێویستی بە بەشدارییەکی چالاک هەیە.', chatFree:'چات ئێستا بەخۆڕاییە.',
    noSubscription:'بەشدارییەکی چالاکت نییە.', payment:'پارەدان بە کی کارد', paymentSoon:'پارەدانی کی کارد ئامادە دەکرێت و بەم نزیکانە چالاک دەبێت. ئێستا پێویست ناکات پارە بدەیت.',
    payer:'ناوی خاوەنی گواستنەوە', transaction:'ژمارەی مامەڵە لە پسوڵەی SuperQi', receipt:'وێنەی پسوڵە یان PDF (ئارەزوومەندانە)',
    sendPayment:'پارەم ناردووە، داواکاری بنێرە', sending:'دەنێردرێت...', pending:'داواکارییەکەت لە پێداچوونەوەدایە. دوای پشتڕاستکردنەوەی گواستنەوە بەشدارییەکەت چالاک دەبێت.',
    profileTitle:'پرۆفایلەکەت لە نەسیب', aboutMe:'دەربارەی من', noBio:'هێشتا هیچ زانیارییەک نییە', publicVisibility:'بۆ هەمووان دیارە',
    changePhoto:'گۆڕینی وێنەی پرۆفایل', uploadPhoto:'بارکردنی وێنەی پرۆفایل', photoHint:'وێنەی JPG یان PNG یان WebP، زۆرترین ٥ مێگابایت',
    backProfile:'گەڕانەوە بۆ هەژمارەکەم', accountEmail:'ئیمەیڵ', signIn:'چوونەژوورەوە', register:'دروستکردنی هەژماری نوێ', newAccount:'هەژماری نوێ',
    password:'وشەی نهێنی', passwordHint:'٨ پیت یان زیاتر', loginIntro:'بە ئیمەیڵ و وشەی نهێنی تۆمار بکە. لەم قۆناغەدا کۆدی پشتڕاستکردنەوە یان نامەی ئیمەیڵ نییە.',
    enter:'چوونەژوورەوە', wait:'کەمێک چاوەڕێ بکە...', home:'گەڕانەوە بۆ پەڕەی سەرەکی',
    maleLabel:'نێر', femaleLabel:'مێ', cityOther:'شاری دیکە لە عێراق', profileSaved:'بە سەرکەوتوویی پاشەکەوت کرا', homeHero:'ناسین و هاوسەرگیری بە جدی، لە ناو عێراق', homeText:'پێشنیارەکان بە پێی تەمەن و شار و حەزەکان، لەگەڵ چات و بلۆک و ڕاپۆرت بۆ پاراستنت.', startFree:'بەخۆڕایی دەست پێ بکە', step1:'بە ئیمەیڵ تۆمار بکە', step1Text:'هەژمارێک دروست بکە یان بە وشەی نهێنی بچۆ ژوورەوە.', step2:'پرۆفایل و تایبەتمەندییەکانت بنووسە', step2Text:'تەمەن و شار و خوێندن و حەزەکان و ئامانجت: هاوسەرگیری یان ناسین.', step3:'پێشنیارەکانت بەخۆڕایی ببینە', step3Text:'کەسانی ڕاستەقینە بە پێی ڕێژەی گونجان ڕیزکراون.', step4:'گفتوگۆ دەست پێ بکە', step4Text:'چات بە بەشدارییە و پارەدان بە کی کارد دەبێت.', rules:'مەرجە سەرەکییەکان', rule1:'خزمەتگوزارییەکە تەنها بۆ دانیشتووانی عێراق و تەمەنی ١٨ ساڵەوەیە.', rule2:'هەر هەژمارێکی پێشێلکار یان سووکایەتی‌کار ڕادەگیرێت.', rule3:'ژمارەی تەلەفۆن یان پارە بە کەس مەدە پێش دڵنیابوونەوە.', chatBack:'گەڕانەوە', chatProfile:'پرۆفایل', block:'بلۆک', report:'ڕاپۆرت لەسەر ئەم هەژمارە', reportReason:'هۆکاری ڕاپۆرت', reportDetails:'وردەکاری زیاتر (ئارەزوومەندانە)', sendReport:'ناردنی ڕاپۆرت', cancel:'هەڵوەشاندنەوە', closeProfile:'داخستنی پرۆفایل', profileLoading:'پرۆفایل بار دەکرێت...', otherHidden:'ئەم کەسە زانیارییە زیادەکانی شاردووەتەوە.', greeting:'بە سڵاو و ڕێزەوە دەست پێ بکە.', messagePlaceholder:'نامەکەت بنووسە...', send:'ناردن', messageError:'نامەکە نەچوو. دووبارە هەوڵ بدەرەوە.', blockConfirm:'دەتەوێت ئەم کەسە بلۆک بکەیت؟ ئیتر یەکتری نابینن.', blockError:'بلۆککردن سەرکەوتوو نەبوو. دووبارە هەوڵ بدەرەوە.', reportSuccess:'ڕاپۆرتەکەت گەیشت و ئەم کەسە بە شێوەیەکی خۆکار بلۆک کرا. سوپاس.', reportError:'ڕاپۆرتەکە نەچوو. دووبارە هەوڵ بدەرەوە.', noReason:'هۆکاری ڕاپۆرت هەڵبژێرە.', activateSubscription:'بەشداری چالاک بکە', subscriptionHeading:'بەشداری', subscriptionText:'تۆمارکردن و پێشنیارەکان بەخۆڕایین. چات پێویستی بە بەشدارییەکی چالاک هەیە.', chatFree:'چات ئێستا بەخۆڕاییە.', noSubscription:'بەشدارییەکی چالاکت نییە.', activeUntil:'بەشدارییەکەت چالاکە تا', payment:'پارەدان بە کی کارد', paymentSoon:'پارەدانی کی کارد ئامادە دەکرێت. ئێستا پێویست ناکات پارە بدەیت.', scanQR:'کۆدی QR بۆ پارەدان بە SuperQi سکان بکە', transferCard:'بڕی پاکێجەکە لە ئەپی کی کارد بۆ کارتەکە بنێرە:', payStep1:'نرخی پاکێجی دیاریکراو بە QR بدە.', payStep2:'ناوی نێرەر و ژمارەی مامەڵەکە لە خوارەوە بنووسە.', payStep3:'داواکارییەکە دەپشکنین و دوای پشتڕاستکردنەوە بەشداری چالاک دەکەین.', pending:'داواکارییەکەت لە پێداچوونەوەدایە و دوای پشتڕاستکردنەوە چالاک دەبێت.', payer:'ناوی نێرەر', transaction:'ژمارەی مامەڵە لە پسوڵەی SuperQi', receipt:'وێنەی پسوڵە یان PDF (ئارەزوومەندانە)', receiptSize:'قەبارەی پسوڵە نابێت لە ٥ مێگابایت زیاتر بێت.', submitPayment:'پارەم ناردووە، داواکاری بنێرە', sending:'دەنێردرێت...', sessionExpired:'ماوەی چوونەژوورەوەت تەواو بوو. دووبارە بچۆ ژوورەوە.', genericError:'هەڵەیەک ڕوویدا. دووبارە هەوڵ بدەرەوە.', blockedUsers:'بلۆککراوەکان', blockedByMe:'ئەوانەی من بلۆکم کردوون', blockedMe:'ئەوانەی منیان بلۆک کردووە', noBlockedByMe:'تۆ هیچ کەسێکت بلۆک نەکردووە.', noBlockedMe:'هیچ کەسێک بلۆکی نەکردوویت.', blockedTag:'بلۆککراوە', youBlockedThis:'تۆ ئەم هەژمارەت بلۆک کردووە', blockedYou:'ئەم هەژمارە بلۆکی کردوویت', unblock:'لابردنی بلۆک', unblockConfirm:'دەتەوێت بلۆک لەم کەسە لاببەیت؟', unblockSuccess:'بلۆکەکە لابرا.', unblockError:'نەتوانرا بلۆکەکە لاببرێت. دووبارە هەوڵ بدەرەوە.'
  },
  en: {
    loading:'Loading...', welcome:'Welcome to Naseeb', completeProfile:'Complete your profile so we can recommend compatible people. Registration and recommendations are free.',
    saveStart:'Save and start', logout:'Sign out', suspended:'Your account is suspended', suspendedText:'This account was suspended for violating the terms of use.',
    hello:'Welcome', recommendations:'Discover', likes:'Likes', chats:'Chats', subscription:'Subscription', myAccount:'My profile', admin:'Admin',
    language:'App language', arabic:'Arabic', kurdish:'Kurdish', english:'English', languageSaved:'Language saved',
    aboutYou:'About you', firstName:'First name', gender:'Gender', cannotChange:'Cannot be changed after registration', male:'Male', female:'Female', age:'Age',
    governorate:'Governorate', city:'City / District', choose:'Choose', education:'Education', job:'Work', whatLookingFor:'What are you looking for?',
    marriage:'Marriage', acquaintance:'Getting to know someone', interests:'Your interests', privacy:'Profile privacy', privacyHint:'Only enable information you allow others to see. All options are hidden by default.',
    public:'Visible to everyone', private:'Only me', bio:'About you (optional)', bioPlaceholder:'Write a couple of lines about yourself and what you seek in a partner. Do not include your phone number or address.',
    desiredPartner:'Your preferences', ageFrom:'Age from', ageTo:'Age to', sameCity:'Only show people from my city', confirm:'I confirm that I live in Iraq, am at least 18, and my information is accurate.',
    chooseGender:'Please select a gender.', chooseGoal:'Choose your goal: marriage or getting to know someone.', chooseCity:'Choose a governorate.', chooseEducation:'Choose your education level.',
    save:'Save', saving:'Saving...', saved:'Saved.', editProfile:'Edit my information', settings:'Settings', accountSettings:'Account and email settings',
    email:'Email', discover:'Discover people', discoveryTagline:'Your journey to find a partner', discoverSubtitle:'Meaningful connections start with compatibility and mutual respect.',
    mutualLike:'Mutual interest', privateChat:'Private chat', filters:'Filter results', clearFilters:'Clear filters', searchPlaceholder:'Search by name only',
    allCities:'All governorates', minAge:'Age from', maxAge:'Age to', matchingHint:'Compatibility is estimated from governorate, work or student status, and education.', swipeHint:'Swipe right to like or left to pass.',
    suggestions:'Recommended for you', profile:'profiles', noProfiles:'No compatible profiles yet', noFilterResults:'No results for these filters',
    noProfilesText:'New people will appear here when they join and complete their profiles. We never show fake or demo accounts.',
    noResultsText:'Change the governorate or widen the age range to see more results.', resetSearch:'Reset search', pass:'Pass', like:'Like',
    hideDetails:'Hide details', showDetails:'View all details', goalHidden:'Goal not shared', educationLabel:'Education', goalLabel:'Goal',
    interestsLabel:'Interests', justMoment:'One moment…', passed:'Profile skipped.', likesSent:'Your like has been sent.', compatibility:'match',
    likesSubtitle:'See who is interested in your profile and connect when interest is mutual.', received:'Received', sent:'Sent',
    noIncoming:'No likes received yet', noOutgoing:'You have not sent any likes yet', completeAndInteract:'Complete your profile and interact with people to improve your chances of a match.',
    goDiscover:'Go back to Discover and like someone who suits you.', waiting:'Waiting for mutual interest', passedStatus:'Passed',
    yourChats:'Your chats', noChats:'No chats yet. Open Discover and start a conversation with someone compatible.',
    lockedChat:'Subscribe to read this conversation', locked:'Locked', startGreeting:'Say hello to get started',
    subscriptionText:'Registration and recommendations are free. Chat requires an active subscription.', chatFree:'Chat is currently free.',
    noSubscription:'You do not have an active subscription.', payment:'Pay with Qi Card', paymentSoon:'Qi Card payments are being prepared and will be available soon. No payment is needed now.',
    payer:'Transfer sender name', transaction:'Transaction reference on SuperQi receipt', receipt:'Transfer receipt image or PDF (optional)',
    sendPayment:'I paid, submit request', sending:'Sending...', pending:'Your request is under review. Your subscription will activate after the transfer is verified.',
    profileTitle:'Your Naseeb profile', aboutMe:'About me', noBio:'No bio yet', publicVisibility:'Visible to everyone',
    changePhoto:'Change profile photo', uploadPhoto:'Upload profile photo', photoHint:'JPG, PNG or WebP image, up to 5 MB',
    backProfile:'Back to my profile', accountEmail:'Email address', signIn:'Sign in', register:'Create a new account', newAccount:'New account',
    password:'Password', passwordHint:'At least 8 characters', loginIntro:'Sign up or sign in with your email and password. No verification code or email is sent in this stage.',
    enter:'Sign in', wait:'Please wait...', home:'Back to homepage',
    maleLabel:'Male', femaleLabel:'Female', cityOther:'Other city in Iraq', profileSaved:'Saved successfully', homeHero:'Serious connections and marriage in Iraq', homeText:'Recommendations based on age, city and interests, with blocking and reporting tools to help protect you.', startFree:'Get started for free', step1:'Sign up with email', step1Text:'Create an account or sign in with your password.', step2:'Complete your profile and preferences', step2Text:'Age, city, education, interests and your goal: marriage or getting to know someone.', step3:'Browse recommendations for free', step3Text:'Real people ranked by compatibility.', step4:'Start a conversation', step4Text:'Chat requires a subscription, payable by Qi Card.', rules:'Basic rules', rule1:'This service is for Iraq residents aged 18 and over.', rule2:'Accounts that violate the rules or abuse others will be suspended.', rule3:'Do not share your phone number or money before verifying the other person.', chatBack:'Back', chatProfile:'Profile', block:'Block', report:'Report this account', reportReason:'Report reason', reportDetails:'Additional details (optional)', sendReport:'Send report', cancel:'Cancel', closeProfile:'Close profile', profileLoading:'Loading profile...', otherHidden:'This person has hidden their additional information.', greeting:'Start with a respectful hello.', messagePlaceholder:'Write your message...', send:'Send', messageError:'Message was not sent. Please try again.', blockConfirm:'Block this person? You will no longer see each other.', blockError:'Could not block this person. Please try again.', reportSuccess:'Your report was received and this person was automatically blocked. Thank you.', reportError:'Report was not sent. Please try again.', noReason:'Choose a report reason.', activateSubscription:'Activate subscription', subscriptionHeading:'Subscription', subscriptionText:'Registration and recommendations are free. Chat requires an active subscription.', chatFree:'Chat is currently free.', noSubscription:'You do not have an active subscription.', activeUntil:'Your subscription is active until', payment:'Pay with Qi Card', paymentSoon:'Qi Card payments are being prepared. No payment is needed now.', scanQR:'Scan the QR code to pay with SuperQi', transferCard:'Transfer the plan amount from Qi Card to this card:', payStep1:'Pay for the selected plan using the QR code above.', payStep2:'Enter the sender name and transaction reference below.', payStep3:'We will review the request and activate your subscription after verifying the payment.', pending:'Your request is under review. Your subscription will activate after the transfer is verified.', payer:'Transfer sender name', transaction:'Transaction reference on SuperQi receipt', receipt:'Transfer receipt image or PDF (optional)', receiptSize:'Receipt must be 5 MB or smaller.', submitPayment:'I paid, submit request', sending:'Sending...', sessionExpired:'Your session expired. Please sign in again.', genericError:'Something went wrong. Please try again.', blockedUsers:'Blocked users', blockedByMe:'Blocked by me', blockedMe:'Blocked me', noBlockedByMe:'You have not blocked anyone.', noBlockedMe:'No one has blocked you.', blockedTag:'Blocked', youBlockedThis:'You blocked this account', blockedYou:'This account blocked you', unblock:'Unblock', unblockConfirm:'Unblock this person?', unblockSuccess:'The block was removed.', unblockError:'Could not remove the block. Please try again.'
  }
}

interface LanguageContextValue {
  language: AppLanguage
  setLanguage: (language: AppLanguage) => void
  t: (key: string) => string
}
const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>('ar')
  useEffect(() => {
    const stored = window.localStorage.getItem('naseeb-language')
    if (stored === 'ar' || stored === 'ku' || stored === 'en') setLanguageState(stored)
  }, [])
  useEffect(() => {
    document.documentElement.lang = language === 'ku' ? 'ckb' : language
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl'
    document.documentElement.dataset.language = language
    document.documentElement.style.fontFamily = language === 'en' ? 'Inter, system-ui, sans-serif' : "'Tajawal', system-ui, sans-serif"
  }, [language])
  const setLanguage = (next: AppLanguage) => {
    window.localStorage.setItem('naseeb-language', next)
    setLanguageState(next)
  }
  const value = useMemo(() => ({
    language, setLanguage,
    t: (key: string) => dictionaries[language][key] ?? dictionaries.ar[key] ?? key
  }), [language])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

const optionLabels: Record<string, Record<AppLanguage, string>> = {
  'بغداد': { ar:'بغداد', ku:'بەغدا', en:'Baghdad' }, 'نينوى': { ar:'نينوى', ku:'نەینەوا', en:'Nineveh' },
  'البصرة': { ar:'البصرة', ku:'بەسرە', en:'Basra' }, 'أربيل': { ar:'أربيل', ku:'هەولێر', en:'Erbil' },
  'السليمانية': { ar:'السليمانية', ku:'سلێمانی', en:'Sulaymaniyah' }, 'دهوك': { ar:'دهوك', ku:'دهۆک', en:'Duhok' },
  'كركوك': { ar:'كركوك', ku:'کەرکووک', en:'Kirkuk' }, 'الأنبار': { ar:'الأنبار', ku:'ئەنبار', en:'Anbar' },
  'ديالى': { ar:'ديالى', ku:'دیالە', en:'Diyala' }, 'صلاح الدين': { ar:'صلاح الدين', ku:'سەلاحەدین', en:'Saladin' },
  'بابل': { ar:'بابل', ku:'بابڵ', en:'Babylon' }, 'كربلاء': { ar:'كربلاء', ku:'کەربەلا', en:'Karbala' },
  'النجف': { ar:'النجف', ku:'نەجەف', en:'Najaf' }, 'واسط': { ar:'واسط', ku:'واست', en:'Wasit' },
  'ميسان': { ar:'ميسان', ku:'مەیسان', en:'Maysan' }, 'ذي قار': { ar:'ذي قار', ku:'زیقار', en:'Dhi Qar' },
  'المثنى': { ar:'المثنى', ku:'موسەننا', en:'Al-Muthanna' }, 'القادسية': { ar:'القادسية', ku:'قادسیە', en:'Al-Qadisiyyah' },
  'الموصل': { ar:'الموصل', ku:'مووسڵ', en:'Mosul' }, 'الحمدانية': { ar:'الحمدانية', ku:'حەمدانیە', en:'Al-Hamdaniya' },
  'تلعفر': { ar:'تلعفر', ku:'تەلعەفەر', en:'Tal Afar' }, 'سنجار': { ar:'سنجار', ku:'شەنگال', en:'Sinjar' },
  'بعشيقة': { ar:'بعشيقة', ku:'بەعشیقە', en:'Bashiqa' }, 'زاخو': { ar:'زاخو', ku:'زاخۆ', en:'Zakho' },
  'عقرة': { ar:'عقرة', ku:'ئاکرێ', en:'Akre' }, 'حلبجة': { ar:'حلبجة', ku:'هەڵەبجە', en:'Halabja' },
  'الرمادي': { ar:'الرمادي', ku:'ڕەمادی', en:'Ramadi' }, 'الفلوجة': { ar:'الفلوجة', ku:'فەلوجە', en:'Fallujah' },
  'بعقوبة': { ar:'بعقوبة', ku:'بەعقوبە', en:'Baqubah' }, 'خانقين': { ar:'خانقين', ku:'خانەقین', en:'Khanaqin' },
  'تكريت': { ar:'تكريت', ku:'تکریت', en:'Tikrit' }, 'سامراء': { ar:'سامراء', ku:'سامەڕا', en:'Samarra' },
  'الحلة': { ar:'الحلة', ku:'حیللە', en:'Hillah' }, 'النجف': { ar:'النجف', ku:'نەجەف', en:'Najaf' },
  'الكوت': { ar:'الكوت', ku:'کوت', en:'Kut' }, 'العمارة': { ar:'العمارة', ku:'عەمارە', en:'Amarah' },
  'الناصرية': { ar:'الناصرية', ku:'ناسیریە', en:'Nasiriyah' }, 'السماوة': { ar:'السماوة', ku:'سەماوە', en:'Samawah' },
  'الديوانية': { ar:'الديوانية', ku:'دیوانیە', en:'Diwaniyah' }, 'مدينة عراقية أخرى': { ar:'مدينة عراقية أخرى', ku:'شارێکی تری عێراق', en:'Other Iraqi city' },
  'ابتدائية': { ar:'ابتدائية', ku:'سەرەتایی', en:'Primary' }, 'متوسطة': { ar:'متوسطة', ku:'ناوەندی', en:'Middle school' },
  'إعدادية': { ar:'إعدادية', ku:'ئامادەیی', en:'High school' }, 'دبلوم': { ar:'دبلوم', ku:'دبلۆم', en:'Diploma' },
  'بكالوريوس': { ar:'بكالوريوس', ku:'بەکالۆریۆس', en:'Bachelor’s' }, 'دراسات عليا': { ar:'دراسات عليا', ku:'خوێندنی باڵا', en:'Postgraduate' },
  'قراءة': { ar:'قراءة', ku:'خوێندنەوە', en:'Reading' }, 'رياضة': { ar:'رياضة', ku:'وەرزش', en:'Sports' },
  'سفر': { ar:'سفر', ku:'گەشت', en:'Travel' }, 'طبخ': { ar:'طبخ', ku:'چێشتلێنان', en:'Cooking' },
  'تقنية': { ar:'تقنية', ku:'تەکنەلۆژیا', en:'Technology' }, 'دين': { ar:'دين', ku:'ئایین', en:'Faith' },
  'فن': { ar:'فن', ku:'هونەر', en:'Art' }, 'عائلة': { ar:'عائلة', ku:'خێزان', en:'Family' },
  'إساءة أو تحرش': { ar:'إساءة أو تحرش', ku:'سووکایەتی یان ئازاردان', en:'Abuse or harassment' }, 'حساب وهمي': { ar:'حساب وهمي', ku:'هەژماری ساختە', en:'Fake account' },
  'طلب مال أو احتيال': { ar:'طلب مال أو احتيال', ku:'داوای پارە یان فێڵ', en:'Money request or scam' }, 'محتوى غير لائق': { ar:'محتوى غير لائق', ku:'ناوەڕۆکی نەگونجاو', en:'Inappropriate content' }, 'سبب آخر': { ar:'سبب آخر', ku:'هۆکاری تر', en:'Other reason' }
}
export function translateOption(value: string, language: AppLanguage) {
  return optionLabels[value]?.[language] ?? value
}

export function useLanguage() {
  const value = useContext(LanguageContext)
  if (!value) throw new Error('useLanguage must be used inside LanguageProvider')
  return value
}
