import React from 'react';
import { ChevronLeft, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useLanguage } from '../../LanguageContext';

interface PrivacyPolicyProps {
  onBack: () => void;
}

export default function PrivacyPolicy({ onBack }: PrivacyPolicyProps) {
  const { language } = useLanguage();
  return (
    <div className="h-full bg-gray-50 flex flex-col" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="bg-white p-6 flex items-center justify-between border-b border-gray-100 sticky top-0 z-10">
        <button 
          onClick={onBack}
          className="p-2 hover:bg-gray-50 rounded-full transition-colors"
        >
          <ThreeDIcon icon={ChevronLeft} size={24} color="primary" className={language === 'ar' ? '' : 'rotate-180'} />
        </button>
        <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
          <ThreeDIcon icon={ShieldCheck} size={24} color="accent" />
          سياسة الأمان والخصوصية
        </h2>
        <div className="w-10" />
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto bg-white rounded-[2.5rem] p-8 shadow-sm border border-gray-100 space-y-8"
        >
          <div className="text-center space-y-4">
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
              <ThreeDIcon icon={ShieldCheck} size={40} color="accent" />
            </div>
            <h1 className="text-2xl font-black text-gray-900">يونو شات (Yono Chat)</h1>
            <p className="text-sm font-bold text-gray-400">تاريخ التحديث: 7 أبريل 2026</p>
          </div>

          <div className="prose prose-sm prose-gray max-w-none">
            <p className="text-gray-600 font-medium leading-relaxed text-justify">
              مرحباً بك في يونو شات. نحن نؤمن بأن الخصوصية هي حجر الزاوية في التواصل الصادق. لذا، تم بناء تطبيقنا ليكون مكاناً آمناً يمنحك السيطرة الكاملة على بياناتك ومحادثاتك.
            </p>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">1</span>
              الالتزام بخصوصية البيانات
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-4">
              نحن نجمع الحد الأدنى من المعلومات اللازمة لتشغيل التطبيق وتحسين تجربتك:
            </p>
            <ul className="space-y-2 text-gray-600 font-medium list-disc list-inside pr-4">
              <li><strong>بيانات الحساب:</strong> رقم الهاتف، اسم المستخدم، وصورة الملف الشخصي.</li>
              <li><strong>جهات الاتصال:</strong> نقوم بالوصول إلى جهات اتصالك (بعد إذنك) فقط لتمكينك من العثور على أصدقائك داخل التطبيق، ولا نقوم بتخزين هذه القوائم أو مشاركتها.</li>
              <li><strong>المعلومات التقنية:</strong> نجمع بيانات حول نوع الجهاز ونظام التشغيل لضمان استقرار التطبيق وحل المشكلات الفنية.</li>
            </ul>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">2</span>
              التشفير والأمان الرقمي
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-4">
              أمانك هو أولويتنا القصوى:
            </p>
            <ul className="space-y-2 text-gray-600 font-medium list-disc list-inside pr-4">
              <li><strong>التشفير التام (End-to-End Encryption):</strong> جميع غرف الدردشة الصوتية والمراسلات النصية في "يونو شات" مشفرة بالكامل. هذا يعني أن محتواك يبقى بينك وبين من تتحدث معهم فقط؛ لا يمكننا نحن ولا أي جهة خارجية الوصول إليه.</li>
              <li><strong>حماية المكالمات الصوتية:</strong> تقنياتنا تضمن جودة عالية للصوت مع حماية المسارات الصوتية من الاختراق أو التنصت.</li>
            </ul>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">3</span>
              مشاركة المعلومات
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-4">
              نحن نطبق سياسة صارمة تجاه بياناتك:
            </p>
            <ul className="space-y-2 text-gray-600 font-medium list-disc list-inside pr-4">
              <li><strong>لا نبيع بياناتك:</strong> لن نقوم أبداً ببيع أو تأجير معلوماتك الشخصية لشركات الإعلانات أو أي جهات خارجية.</li>
              <li><strong>التعاون القانوني:</strong> قد نشارك المعلومات فقط إذا كنا ملزمين قانوناً بذلك بموجب أمر قضائي رسمي، وفي أضيق الحدود التي يفرضها القانون.</li>
            </ul>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">4</span>
              التحكم في الخصوصية
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-4">
              نمنحك الأدوات اللازمة لحماية مساحتك الخاصة:
            </p>
            <ul className="space-y-2 text-gray-600 font-medium list-disc list-inside pr-4">
              <li><strong>إدارة الحظر:</strong> يمكنك حظر أي مستخدم فوراً لمنعه من التواصل معك أو رؤية نشاطك.</li>
              <li><strong>إعدادات الظهور:</strong> يمكنك التحكم في من يشاهد حالتك، صورتك الشخصية، ومعلومات ملفك.</li>
              <li><strong>حذف البيانات:</strong> يمكنك حذف حسابك في أي وقت، وسيتم مسح جميع بياناتك المرتبطة به من خوادمنا بشكل نهائي.</li>
            </ul>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">5</span>
              خصوصية القاصرين
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed text-justify">
              يونو شات مصمم للاستخدام من قبل الأفراد الذين تبلغ أعمارهم 13 عاماً أو أكثر (أو السن القانوني في بلدك). نحن لا نجمع بيانات الأطفال بشكل متعمد، وفي حال اكتشاف ذلك، نقوم بحذف المعلومات فوراً.
            </p>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">6</span>
              التحديثات
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed text-justify">
              قد نقوم بتحديث هذه السياسة لتعكس الميزات الجديدة أو التغييرات القانونية. سنقوم بإبلاغك بأي تغييرات رئيسية عبر التطبيق لضمان اطلاعك الدائم.
            </p>

            <h3 className="text-lg font-black text-gray-900 mt-8 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center text-sm">7</span>
              اتصل بنا
            </h3>
            <p className="text-gray-600 font-medium leading-relaxed mb-4">
              إذا كان لديك أي سؤال حول خصوصيتك أو كنت ترغب في تقديم بلاغ أمني، يسعدنا تواصلك معنا مباشرة عبر:
            </p>
            <ul className="space-y-2 text-gray-600 font-medium list-disc list-inside pr-4">
              <li><strong>البريد الإلكتروني:</strong> Admin@yonochat.live</li>
              <li><strong>الدعم الفني:</strong> من خلال قسم "اتصل بنا" داخل إعدادات التطبيق</li>
            </ul>
          </div>
        </motion.div>
        <div className="h-24" />
      </div>
    </div>
  );
}
