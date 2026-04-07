import React from 'react';
import { motion } from 'motion/react';
import { ChevronLeft, Info, Shield, Users, Zap, Heart, Star } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';

export default function AboutUs({ onBack }: { onBack: () => void }) {
  return (
    <div className="h-full bg-primary flex flex-col rtl">
      {/* Header */}
      <header className="p-6 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-white/10 transition-colors"
          >
            <ThreeDIcon icon={ChevronLeft} size={24} color="white" />
          </button>
          <h2 className="text-xl font-black">من نحن</h2>
        </div>
        <div className="w-10 h-10 bg-accent/20 rounded-xl flex items-center justify-center text-accent">
          <ThreeDIcon icon={Info} size={24} color="accent" />
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
        {/* Hero Section */}
        <div className="text-center space-y-4 py-8">
          <div className="w-24 h-24 bg-accent rounded-[2.5rem] mx-auto flex items-center justify-center shadow-2xl shadow-accent/20 rotate-3 hover:rotate-0 transition-transform duration-500">
            <ThreeDIcon icon={Zap} size={48} color="primary" />
          </div>
          <h1 className="text-3xl font-black tracking-tighter">تطبيق الدردشة الصوتية</h1>
          <p className="text-white/40 max-w-xs mx-auto leading-relaxed">
            منصة تواصل اجتماعي مبتكرة تجمع الناس من جميع أنحاء العالم في غرف صوتية تفاعلية.
          </p>
        </div>

        {/* Mission Section */}
        <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5 space-y-4">
          <div className="w-12 h-12 bg-red-500/20 rounded-2xl flex items-center justify-center text-red-500">
            <ThreeDIcon icon={Heart} size={24} color="error" />
          </div>
          <h3 className="text-2xl font-black">مهمتنا</h3>
          <p className="text-white/60 leading-relaxed">
            نهدف إلى خلق بيئة آمنة وممتعة للتواصل الإنساني، حيث يمكن للجميع التعبير عن أنفسهم ومشاركة اهتماماتهم وبناء صداقات حقيقية من خلال قوة الصوت.
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FeatureCard 
            icon={<ThreeDIcon icon={Zap} size={24} color="white" />}
            title="سرعة فائقة"
            description="تقنيات بث صوتي متطورة تضمن جودة عالية وبدون تأخير."
            color="bg-blue-500"
          />
          <FeatureCard 
            icon={<ThreeDIcon icon={Shield} size={24} color="white" />}
            title="أمان وخصوصية"
            description="نظام رقابة متطور وحماية كاملة لبياناتك وخصوصيتك."
            color="bg-green-500"
          />
          <FeatureCard 
            icon={<ThreeDIcon icon={Users} size={24} color="white" />}
            title="مجتمع متفاعل"
            description="آلاف المستخدمين النشطين يومياً في مئات الغرف المتنوعة."
            color="bg-purple-500"
          />
          <FeatureCard 
            icon={<ThreeDIcon icon={Star} size={24} color="white" />}
            title="ميزات حصرية"
            description="هدايا افتراضية، مستويات، وألقاب VIP تميزك عن الآخرين."
            color="bg-yellow-500"
          />
        </div>

        {/* Footer Info */}
        <div className="pt-8 pb-12 text-center border-t border-white/5">
          <p className="text-xs text-white/20 font-black uppercase tracking-widest mb-4">الإصدار 1.0.0</p>
          <div className="flex items-center justify-center gap-6 text-white/40">
            <span className="hover:text-accent cursor-pointer transition-colors">شروط الخدمة</span>
            <span className="hover:text-accent cursor-pointer transition-colors">سياسة الخصوصية</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description, color }: { icon: React.ReactNode, title: string, description: string, color: string }) {
  return (
    <div className="bg-white/5 rounded-[2rem] p-6 border border-white/5 hover:bg-white/10 transition-all group">
      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg group-hover:scale-110 transition-transform", color)}>
        {icon}
      </div>
      <h4 className="text-lg font-black mb-2">{title}</h4>
      <p className="text-sm text-white/40 leading-relaxed">{description}</p>
    </div>
  );
}
