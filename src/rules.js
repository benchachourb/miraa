'use strict';
module.exports = {
  'page-direction': { en: ['The page is Arabic but its direction is left to right', 'Add <html lang="ar" dir="rtl">'], ar: ['الصفحة عربية واتجاهها من اليسار', 'أضف <html lang="ar" dir="rtl">'] },
  'scrambled-text': { en: ['Characters are shown in a different order than written', 'Wrap it in <bdi dir="ltr">…</bdi>'], ar: ['الحروف تظهر بترتيب غير الذي كُتبت به', 'ضعه داخل <bdi dir="ltr">…</bdi>'] },
  'letter-spacing': { en: ['letter-spacing on Arabic text can break the letter joins in some browsers (current Chrome keeps them)', 'Use letter-spacing: normal for Arabic text'], ar: ['التباعد بين الحروف قد يقطع وصل العربية في بعض المتصفحات (Chrome الحالي يحافظ عليه)', 'استعمل letter-spacing: normal للنص العربي'] },
  'text-align-left': { en: ['Arabic text is aligned to the left', 'Use text-align: start instead of left'], ar: ['نص عربي محاذى إلى اليسار', 'استعمل text-align: start بدل left'] },
  'arrow-direction': { en: ['Arrow characters do not flip in right-to-left text', 'Check that it points the way you mean'], ar: ['الأسهم لا تنقلب في النص العربي', 'تأكد أنه يشير إلى الجهة المقصودة'] },
  overflow: { en: ['Content sticks out of the screen and the page scrolls sideways', 'Use logical properties (margin-inline-start) and max-width: 100%'], ar: ['محتوى يخرج من الشاشة فتتحرك الصفحة أفقيًا', 'استعمل الخصائص المنطقية مثل margin-inline-start و max-width: 100%'] },
};
