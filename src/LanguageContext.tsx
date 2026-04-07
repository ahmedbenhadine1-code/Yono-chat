import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'en' | 'fr' | 'es';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations = {
  ar: {
    'nav.home': 'الرئيسية',
    'nav.wallet': 'المحفظة',
    'nav.store': 'المتجر',
    'nav.vip': 'VIP',
    'nav.games': 'الألعاب',
    'nav.xara3d': '3D',
    'nav.profile': 'أنا',
    'nav.admin': 'الإدارة',
    
    'profile.title': 'الملف الشخصي',
    'profile.edit': 'تعديل الملف',
    'profile.recharge': 'شحن رصيد',
    'profile.balance': 'الرصيد الحالي',
    'profile.balance.unit': 'نقطة ذهبية',
    'profile.diamonds': 'الماس',
    'profile.diamonds.unit': 'جوهرة زرقاء',
    'profile.achievements': 'الإنجازات الأخيرة',
    'profile.friends': 'الأصدقاء',
    'profile.friends.viewAll': 'عرض الكل',
    
    'profile.menu.admin': 'لوحة الإدارة العامة',
    'profile.menu.friends': 'قائمة الأصدقاء',
    'profile.menu.edit': 'تعديل الملف الشخصي',
    'profile.menu.wallet': 'شحن رصيد',
    'profile.menu.store': 'متجر الرتب والامتيازات',
    'profile.menu.history': 'سجل الدردشات والرسائل',
    'profile.menu.security': 'مركز الأمان والخصوصية',
    'profile.menu.privacy': 'سياسة الأمان والخصوصية',
    'profile.menu.3dname': 'تخصيص نمط الاسم 3D',
    'profile.menu.about': 'من نحن',
    'profile.menu.language': 'تغيير اللغة (Language)',
    
    'language.switch': 'Switch Language',
    
    'level': 'المستوى',
    'level.next': 'المستوى التالي',
    'level.points': 'باقي 450 نقطة خبرة للمستوى التالي',
    
    'user.new': 'مستخدم جديد',
    'user.online': 'متصل الآن',
    'login.welcome': 'أهلاً بك في عالم يونو',
    'login.subtitle': 'تواصل، العب، واربح جوائز حقيقية',
    'login.google': 'تسجيل بواسطة Google',
    'login.phone': 'تسجيل برقم الهاتف',
    'login.or': 'أو',
    'login.guest': 'الدخول كزائر',
    'login.footer': 'الاستمرار يعني انك توافق على شروط الاستخدام و سياسة الخصوصية',
    'login.terms': 'شروط الاستخدام',
    'login.privacy': 'سياسة الخصوصية',
  },
  en: {
    'nav.home': 'Home',
    'nav.wallet': 'Wallet',
    'nav.store': 'Store',
    'nav.vip': 'VIP',
    'nav.games': 'Games',
    'nav.xara3d': '3D',
    'nav.profile': 'Me',
    'nav.admin': 'Admin',
    
    'profile.title': 'Profile',
    'profile.edit': 'Edit Profile',
    'profile.recharge': 'Recharge',
    'profile.balance': 'Current Balance',
    'profile.balance.unit': 'Gold Points',
    'profile.diamonds': 'Diamonds',
    'profile.diamonds.unit': 'Blue Gems',
    'profile.achievements': 'Recent Achievements',
    'profile.friends': 'Friends',
    'profile.friends.viewAll': 'View All',
    
    'profile.menu.admin': 'Admin Dashboard',
    'profile.menu.friends': 'Friends List',
    'profile.menu.edit': 'Edit Profile',
    'profile.menu.wallet': 'Recharge Balance',
    'profile.menu.store': 'Ranks & Privileges Store',
    'profile.menu.history': 'Chat & Message History',
    'profile.menu.security': 'Security & Privacy Center',
    'profile.menu.privacy': 'Privacy Policy',
    'profile.menu.3dname': 'Customize 3D Name Style',
    'profile.menu.about': 'About Us',
    'profile.menu.language': 'Change Language',
    
    'language.switch': 'Switch Language',
    
    'level': 'Level',
    'level.next': 'Next Level',
    'level.points': '450 XP remaining for next level',
    
    'user.new': 'New User',
    'user.online': 'Online',
    'login.welcome': 'Welcome to Yono World',
    'login.subtitle': 'Connect, play, and win real prizes',
    'login.google': 'Sign in with Google',
    'login.phone': 'Sign in with phone number',
    'login.or': 'OR',
    'login.guest': 'Sign in as guest',
    'login.footer': 'Continuing means you agree to the Terms of Use and Privacy Policy',
    'login.terms': 'Terms of Use',
    'login.privacy': 'Privacy Policy',
  },
  fr: {
    'nav.home': 'Accueil',
    'nav.wallet': 'Portefeuille',
    'nav.store': 'Boutique',
    'nav.vip': 'VIP',
    'nav.games': 'Jeux',
    'nav.xara3d': '3D',
    'nav.profile': 'Moi',
    'nav.admin': 'Admin',
    
    'profile.title': 'Profil',
    'profile.edit': 'Modifier le profil',
    'profile.recharge': 'Recharger',
    'profile.balance': 'Solde actuel',
    'profile.balance.unit': 'Points d\'or',
    'profile.diamonds': 'Diamants',
    'profile.diamonds.unit': 'Gemmes bleues',
    'profile.achievements': 'Réalisations récentes',
    'profile.friends': 'Amis',
    'profile.friends.viewAll': 'Voir tout',
    
    'profile.menu.admin': 'Tableau de bord admin',
    'profile.menu.friends': 'Liste d\'amis',
    'profile.menu.edit': 'Modifier le profil',
    'profile.menu.wallet': 'Recharger le solde',
    'profile.menu.store': 'Boutique des rangs et privilèges',
    'profile.menu.history': 'Historique des chats',
    'profile.menu.security': 'Centre de sécurité',
    'profile.menu.privacy': 'Politique de confidentialité',
    'profile.menu.3dname': 'Personnaliser le style de nom 3D',
    'profile.menu.about': 'À propos',
    'profile.menu.language': 'Changer de langue',
    
    'language.switch': 'Changer de langue',
    
    'level': 'Niveau',
    'level.next': 'Niveau suivant',
    'level.points': '450 XP restants pour le niveau suivant',
    
    'user.new': 'Nouvel utilisateur',
    'user.online': 'En ligne',
    'login.welcome': 'Bienvenue dans le monde de Yono',
    'login.subtitle': 'Connectez-vous, jouez et gagnez de vrais prix',
    'login.google': 'Se connecter avec Google',
    'login.phone': 'Se connecter avec un numéro de téléphone',
    'login.or': 'OU',
    'login.guest': 'Se connecter en tant qu\'invité',
    'login.footer': 'Continuer signifie que vous acceptez les conditions d\'utilisation et la politique de confidentialité',
    'login.terms': 'Conditions d\'utilisation',
    'login.privacy': 'Politique de confidentialité',
  },
  es: {
    'nav.home': 'Inicio',
    'nav.wallet': 'Billetera',
    'nav.store': 'Tienda',
    'nav.vip': 'VIP',
    'nav.games': 'Juegos',
    'nav.xara3d': '3D',
    'nav.profile': 'Yo',
    'nav.admin': 'Admin',
    
    'profile.title': 'Perfil',
    'profile.edit': 'Editar perfil',
    'profile.recharge': 'Recargar',
    'profile.balance': 'Saldo actual',
    'profile.balance.unit': 'Puntos de oro',
    'profile.diamonds': 'Diamantes',
    'profile.diamonds.unit': 'Gemas azules',
    'profile.achievements': 'Logros recientes',
    'profile.friends': 'Amigos',
    'profile.friends.viewAll': 'Ver todo',
    
    'profile.menu.admin': 'Panel de administración',
    'profile.menu.friends': 'Lista de amigos',
    'profile.menu.edit': 'Editar perfil',
    'profile.menu.wallet': 'Recargar saldo',
    'profile.menu.store': 'Tienda de rangos y privilegios',
    'profile.menu.history': 'Historial de chats',
    'profile.menu.security': 'Centro de seguridad',
    'profile.menu.privacy': 'Política de privacidad',
    'profile.menu.3dname': 'Personalizar estilo de nombre 3D',
    'profile.menu.about': 'Sobre nosotros',
    'profile.menu.language': 'Cambiar idioma',
    
    'language.switch': 'Cambiar idioma',
    
    'level': 'Nivel',
    'level.next': 'Nivel siguiente',
    'level.points': '450 XP restantes para el siguiente nivel',
    
    'user.new': 'Nuevo usuario',
    'user.online': 'En línea',
    'login.welcome': 'Bienvenido al mundo de Yono',
    'login.subtitle': 'Conéctate, juega y gana premios reales',
    'login.google': 'Iniciar sesión con Google',
    'login.phone': 'Iniciar sesión con número de teléfono',
    'login.or': 'O',
    'login.guest': 'Iniciar sesión como invitado',
    'login.footer': 'Continuar significa que aceptas los Términos de uso y la Política de privacidad',
    'login.terms': 'Términos de uso',
    'login.privacy': 'Política de privacidad',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>('ar');

  useEffect(() => {
    const savedLang = localStorage.getItem('app_language') as Language;
    if (savedLang && (savedLang === 'ar' || savedLang === 'en')) {
      setLanguageState(savedLang);
      document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr';
    } else {
      document.documentElement.dir = 'rtl';
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('app_language', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  };

  const t = (key: string): string => {
    return (translations[language] as any)[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
