import React, { createContext, useState, useContext, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

// --- Translation Data ---
const translations = {
  en: {
    "nav.home": "Home",
    "nav.features": "Features",
    "nav.pricing": "Pricing",
    "nav.about": "About",
    "nav.contact": "Contact",
    "nav.login": "Log in",
    "nav.dashboard": "Go to Dashboard",
    "nav.start_trial": "Start Free Trial",
    "nav.create_group": "Create Group",
    "nav.logout": "Log out",
    "nav.settings": "Settings",
    "nav.profile": "Profile",
    
    "hero.title1": "Empower Your Community",
    "hero.subtitle1": "Memberships, contributions, attendance & relief plans—built for Africa, mobile-money ready.",
    "hero.title2": "Grow Together",
    "hero.subtitle2": "Manage, engage, and support your members seamlessly from any device.",
    "hero.cta_primary": "Start Free Trial",
    "hero.cta_secondary": "See How It Works",
    "hero.footer": "Built for community associations, savings groups, alumni networks, village and diaspora organizations.",

    "home.how_it_works": "How VillageClaq works",
    "home.how_it_works_sub": "From setup to first meeting, most groups are ready in under 10 minutes.",
    "home.step1": "Create your group",
    "home.step1_desc": "Set up your group name, type and basic rules for contributions and relief. Start with just the basics and refine later.",
    "home.step2": "Add or invite members",
    "home.step2_desc": "Import your existing list or share a join link. Track who is active, manage families and keep attendance records for every meeting.",
    "home.step3": "Track contributions & relief",
    "home.step3_desc": "Record payments, see who is behind, define relief plans and log payouts so every member trusts that every contribution is accounted for.",

    "home.ready_cta": "Ready to put your group’s contributions and relief on autopilot?",
    "home.create_group_now": "Create Your Group Now",

    "pricing.title": "Simple, transparent pricing",
    "pricing.subtitle": "Choose the plan that fits your community size.",
    "pricing.most_popular": "Most Popular",
    "pricing.choose": "Choose",
    "pricing.contact_sales": "Contact Sales",
    "pricing.approx": "Approx.",

    "sidebar.dashboard": "Dashboard",
    "sidebar.communication": "Communication",
    "sidebar.members": "Members",
    "sidebar.roles": "Roles & Permissions",
    "sidebar.events": "Events & Attendance",
    "sidebar.contributions": "Contributions & Finance",
    "sidebar.relief": "Relief Plans",
    "sidebar.reports": "Reports",
    "sidebar.billing": "Billing",
    "sidebar.group_settings": "Group Settings",
    "sidebar.my_contributions": "My Contributions",
    "sidebar.my_relief": "Relief Plans & Claims",
    "sidebar.my_events": "Events & Attendance",
    "sidebar.my_family": "Family Members",
    "sidebar.notifications": "Notifications",
  },
  fr: {
    "nav.home": "Accueil",
    "nav.features": "Fonctionnalités",
    "nav.pricing": "Tarifs",
    "nav.about": "À propos",
    "nav.contact": "Contact",
    "nav.login": "Se connecter",
    "nav.dashboard": "Tableau de bord",
    "nav.start_trial": "Essai Gratuit",
    "nav.create_group": "Créer un groupe",
    "nav.logout": "Déconnexion",
    "nav.settings": "Paramètres",
    "nav.profile": "Profil",

    "hero.title1": "Renforcez votre communauté",
    "hero.subtitle1": "Adhésions, contributions, présences et plans de secours—pensés pour l’Afrique et le mobile money.",
    "hero.title2": "Grandir ensemble",
    "hero.subtitle2": "Gérez, impliquez et accompagnez vos membres depuis n’importe quel appareil.",
    "hero.cta_primary": "Commencer l'essai gratuit",
    "hero.cta_secondary": "Comment ça marche",
    "hero.footer": "Conçu pour les associations, tontines, réseaux d'anciens élèves et organisations de la diaspora.",

    "home.how_it_works": "Comment fonctionne VillageClaq",
    "home.how_it_works_sub": "De la configuration à la première réunion, la plupart des groupes sont prêts en moins de 10 minutes.",
    "home.step1": "Créez votre groupe",
    "home.step1_desc": "Configurez le nom, le type et les règles de base. Commencez simplement et affinez plus tard.",
    "home.step2": "Ajoutez ou invitez des membres",
    "home.step2_desc": "Importez votre liste ou partagez un lien. Suivez l'activité, gérez les familles et notez les présences.",
    "home.step3": "Suivez contributions & secours",
    "home.step3_desc": "Enregistrez les paiements, identifiez les retards, définissez les plans de secours et les paiements pour une transparence totale.",

    "home.ready_cta": "Prêt à automatiser la gestion de votre groupe ?",
    "home.create_group_now": "Créer votre groupe maintenant",

    "pricing.title": "Tarification simple et transparente",
    "pricing.subtitle": "Choisissez le plan adapté à la taille de votre communauté.",
    "pricing.most_popular": "Le plus populaire",
    "pricing.choose": "Choisir",
    "pricing.contact_sales": "Contacter les ventes",
    "pricing.approx": "Env.",

    "sidebar.dashboard": "Tableau de bord",
    "sidebar.communication": "Communication",
    "sidebar.members": "Membres",
    "sidebar.roles": "Rôles & Permissions",
    "sidebar.events": "Événements & Présences",
    "sidebar.contributions": "Finances & Cotisations",
    "sidebar.relief": "Plans de Secours",
    "sidebar.reports": "Rapports",
    "sidebar.billing": "Facturation",
    "sidebar.group_settings": "Paramètres du groupe",
    "sidebar.my_contributions": "Mes Cotisations",
    "sidebar.my_relief": "Plans & Réclamations",
    "sidebar.my_events": "Mes Événements",
    "sidebar.my_family": "Membres de la famille",
    "sidebar.notifications": "Notifications",
  }
};

const I18nContext = createContext();

export function I18nProvider({ children }) {
  const [language, setLanguage] = useState('en');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const initLanguage = async () => {
      // 1. Check local storage
      const stored = localStorage.getItem('villageclaq_locale');
      if (stored && translations[stored]) {
        setLanguage(stored);
        setIsLoaded(true);
        return;
      }

      // 2. Check user profile if logged in
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
           // We assume preferred_language might be on user, but for now fallback to browser
        }
      } catch (e) {}

      // 3. Check browser
      const browserLang = navigator.language.split('-')[0];
      if (translations[browserLang]) {
        setLanguage(browserLang);
      } else {
        setLanguage('en');
      }
      setIsLoaded(true);
    };
    initLanguage();
  }, []);

  const changeLanguage = (lang) => {
    if (translations[lang]) {
      setLanguage(lang);
      localStorage.setItem('villageclaq_locale', lang);
    }
  };

  const t = (key) => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  };

  if (!isLoaded) return null; // Or a spinner

  return (
    <I18nContext.Provider value={{ language, changeLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useTranslation() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return context;
}