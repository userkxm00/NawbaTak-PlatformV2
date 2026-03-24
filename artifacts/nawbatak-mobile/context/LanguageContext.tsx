import React, { createContext, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, I18nManager } from "react-native";
import * as Updates from "expo-updates";

type Lang = "ar" | "fr" | "en";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => Promise<void>;
  isRTL: boolean;
  t: (key: string) => string;
}

const translations: Record<Lang, Record<string, string>> = {
  ar: {
    home: "الرئيسية",
    search: "البحث",
    bookings: "حجوزاتي",
    notifications: "الإشعارات",
    profile: "الملف",
    bookNow: "احجز الآن",
    joinQueue: "انضم للطابور",
    makeAppointment: "احجز موعداً",
    services: "الخدمات",
    barbers: "الحلاقون",
    reviews: "التقييمات",
    queuePosition: "رقمك في الطابور",
    waitTime: "وقت الانتظار",
    minute: "دقيقة",
    active: "نشط",
    completed: "مكتمل",
    cancelled: "ملغي",
    signOut: "تسجيل الخروج",
    language: "اللغة",
    editProfile: "تعديل الملف",
    noSalons: "لا توجد صالونات",
    noBookings: "لا توجد حجوزات",
    noNotifications: "لا توجد إشعارات",
    searchPlaceholder: "ابحث عن صالون...",
    rating: "التقييم",
    price: "السعر",
    dzd: "د.ج",
    confirm: "تأكيد",
    cancel: "إلغاء",
    next: "التالي",
    back: "رجوع",
    step: "خطوة",
    selectService: "اختر الخدمة",
    selectBarber: "اختر الحلاق",
    selectDateTime: "اختر التاريخ والوقت",
    appointmentConfirm: "تأكيد الموعد",
    queueSuccess: "تم الانضمام للطابور",
    ticketNumber: "رقم التذكرة",
    trackQueue: "تتبع الطابور",
    peopleAhead: "شخص أمامك",
    estWait: "وقت الانتظار المتوقع",
    yourTurn: "دورك قريباً!",
    called: "تم استدعاؤك!",
    name: "الاسم",
    phone: "الهاتف",
    save: "حفظ",
    markAllRead: "تحديد الكل كمقروء",
    welcomeTitle: "مرحباً بك في نوبتك",
    welcomeSub: "منصة الحجز الذكي للصالونات",
    enterPhone: "أدخل رقم هاتفك",
    sendCode: "إرسال الرمز",
    enterCode: "أدخل رمز التحقق",
    verify: "تحقق",
    codeSentTo: "تم إرسال الرمز إلى",
    resend: "إعادة الإرسال",
    any: "أي حلاق",
    open: "مفتوح",
    closed: "مغلق",
    live: "مباشر",
    statusWaiting: "في الانتظار",
    statusInProgress: "دورك الآن!",
    statusDone: "اكتمل",
    statusCancelled: "ملغي",
    statusNoShow: "لم تحضر",
    statusPending: "قيد الانتظار",
    statusConfirmed: "مؤكد",
    statusCompleted: "مكتمل",
    cancelBookingTitle: "إلغاء الحجز",
    cancelBookingMsg: "هل أنت متأكد من إلغاء هذا الحجز؟",
    cancelNo: "لا",
    cancelYes: "نعم، إلغاء",
    serviceCompleted: "اكتملت الخدمة!",
    queueEmpty: "لا طابور",
    queueLive: "في الانتظار",
    queueAhead: "شخص أمامك",
    returnBtn: "العودة",
    queue: "طابور",
    appointment: "موعد",
    ticket: "رقم",
    greeting: "مرحباً بك",
    discoverSalons: "اكتشف أفضل الصالونات",
    wilaya: "الولاية",
    all: "الكل",
    noBarber: "أي حلاق",
    selectWilaya: "اختر ولاية",
    selectPlan: "اختر خطة",
    premium: "بريميم",
    pro: "برو",
    basic: "أساسي",
    trial: "تجربة",
    minutes: "دقيقة",
  },
  fr: {
    home: "Accueil",
    search: "Chercher",
    bookings: "Réservations",
    notifications: "Notifications",
    profile: "Profil",
    bookNow: "Réserver",
    joinQueue: "Rejoindre la file",
    makeAppointment: "Prendre RDV",
    services: "Services",
    barbers: "Coiffeurs",
    reviews: "Avis",
    queuePosition: "N° dans la file",
    waitTime: "Temps d'attente",
    minute: "min",
    active: "Actif",
    completed: "Terminé",
    cancelled: "Annulé",
    signOut: "Se déconnecter",
    language: "Langue",
    editProfile: "Modifier le profil",
    noSalons: "Aucun salon",
    noBookings: "Aucune réservation",
    noNotifications: "Aucune notification",
    searchPlaceholder: "Chercher un salon...",
    rating: "Note",
    price: "Prix",
    dzd: "DA",
    confirm: "Confirmer",
    cancel: "Annuler",
    next: "Suivant",
    back: "Retour",
    step: "Étape",
    selectService: "Choisir le service",
    selectBarber: "Choisir le coiffeur",
    selectDateTime: "Choisir date et heure",
    appointmentConfirm: "Confirmer le RDV",
    queueSuccess: "File d'attente rejointe",
    ticketNumber: "Numéro de ticket",
    trackQueue: "Suivre la file",
    peopleAhead: "personnes devant vous",
    estWait: "Attente estimée",
    yourTurn: "Votre tour arrive !",
    called: "Vous êtes appelé !",
    name: "Nom",
    phone: "Téléphone",
    save: "Sauvegarder",
    markAllRead: "Tout marquer comme lu",
    welcomeTitle: "Bienvenue sur NawbaTak",
    welcomeSub: "Réservation intelligente de salons",
    enterPhone: "Entrez votre numéro",
    sendCode: "Envoyer le code",
    enterCode: "Entrez le code",
    verify: "Vérifier",
    codeSentTo: "Code envoyé au",
    resend: "Renvoyer",
    any: "Tout coiffeur",
    open: "Ouvert",
    closed: "Fermé",
    live: "En direct",
    statusWaiting: "En attente",
    statusInProgress: "C'est votre tour !",
    statusDone: "Terminé",
    statusCancelled: "Annulé",
    statusNoShow: "Absent",
    statusPending: "En attente",
    statusConfirmed: "Confirmé",
    statusCompleted: "Terminé",
    cancelBookingTitle: "Annuler la réservation",
    cancelBookingMsg: "Voulez-vous vraiment annuler cette réservation ?",
    cancelNo: "Non",
    cancelYes: "Oui, annuler",
    serviceCompleted: "Service terminé !",
    queueEmpty: "Pas de file",
    queueLive: "en attente",
    queueAhead: "personnes devant vous",
    returnBtn: "Retour",
    queue: "File",
    appointment: "RDV",
    ticket: "N°",
    greeting: "Bienvenue",
    discoverSalons: "Découvrez les meilleurs salons",
    wilaya: "Wilaya",
    all: "Tous",
    noBarber: "Tout coiffeur",
    selectWilaya: "Choisir wilaya",
    selectPlan: "Choisir plan",
    premium: "Premium",
    pro: "Pro",
    basic: "Basic",
    trial: "Essai",
    minutes: "min",
  },
  en: {
    home: "Home",
    search: "Search",
    bookings: "Bookings",
    notifications: "Alerts",
    profile: "Profile",
    bookNow: "Book Now",
    joinQueue: "Join Queue",
    makeAppointment: "Make Appointment",
    services: "Services",
    barbers: "Barbers",
    reviews: "Reviews",
    queuePosition: "Queue Position",
    waitTime: "Wait Time",
    minute: "min",
    active: "Active",
    completed: "Completed",
    cancelled: "Cancelled",
    signOut: "Sign Out",
    language: "Language",
    editProfile: "Edit Profile",
    noSalons: "No salons found",
    noBookings: "No bookings yet",
    noNotifications: "No notifications",
    searchPlaceholder: "Search salons...",
    rating: "Rating",
    price: "Price",
    dzd: "DZD",
    confirm: "Confirm",
    cancel: "Cancel",
    next: "Next",
    back: "Back",
    step: "Step",
    selectService: "Select Service",
    selectBarber: "Select Barber",
    selectDateTime: "Pick Date & Time",
    appointmentConfirm: "Confirm Appointment",
    queueSuccess: "Joined the queue!",
    ticketNumber: "Ticket Number",
    trackQueue: "Track Queue",
    peopleAhead: "people ahead of you",
    estWait: "Estimated wait",
    yourTurn: "Your turn is near!",
    called: "You've been called!",
    name: "Name",
    phone: "Phone",
    save: "Save",
    markAllRead: "Mark all as read",
    welcomeTitle: "Welcome to NawbaTak",
    welcomeSub: "Smart barbershop booking",
    enterPhone: "Enter your phone number",
    sendCode: "Send Code",
    enterCode: "Enter verification code",
    verify: "Verify",
    codeSentTo: "Code sent to",
    resend: "Resend",
    any: "Any barber",
    open: "Open",
    closed: "Closed",
    live: "Live",
    statusWaiting: "Waiting",
    statusInProgress: "It's your turn!",
    statusDone: "Done",
    statusCancelled: "Cancelled",
    statusNoShow: "No Show",
    statusPending: "Pending",
    statusConfirmed: "Confirmed",
    statusCompleted: "Completed",
    cancelBookingTitle: "Cancel Booking",
    cancelBookingMsg: "Are you sure you want to cancel this booking?",
    cancelNo: "No",
    cancelYes: "Yes, cancel",
    serviceCompleted: "Service completed!",
    queueEmpty: "No queue",
    queueLive: "waiting",
    queueAhead: "people ahead",
    returnBtn: "Back",
    queue: "Queue",
    appointment: "Appointment",
    ticket: "No.",
    greeting: "Welcome",
    discoverSalons: "Discover top barbershops",
    wilaya: "Wilaya",
    all: "All",
    noBarber: "Any barber",
    selectWilaya: "Select wilaya",
    selectPlan: "Select plan",
    premium: "Premium",
    pro: "Pro",
    basic: "Basic",
    trial: "Trial",
    minutes: "min",
  },
};

const LanguageContext = createContext<LanguageContextValue>({
  lang: "ar",
  setLang: async () => {},
  isRTL: true,
  t: (k) => k,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    AsyncStorage.getItem("nawbatak_lang").then((stored) => {
      if (stored === "ar" || stored === "fr" || stored === "en") {
        setLangState(stored);
        const shouldBeRTL = stored === "ar";
        if (I18nManager.isRTL !== shouldBeRTL) {
          I18nManager.forceRTL(shouldBeRTL);
        }
      } else {
        I18nManager.forceRTL(true);
      }
    });
  }, []);

  const setLang = async (l: Lang) => {
    await AsyncStorage.setItem("nawbatak_lang", l);
    const shouldBeRTL = l === "ar";
    const rtlChanged = I18nManager.isRTL !== shouldBeRTL;
    if (rtlChanged) {
      I18nManager.forceRTL(shouldBeRTL);
    }
    setLangState(l);
    if (rtlChanged) {
      Alert.alert(
        "تغيير الاتجاه / Changement de direction",
        "يتطلب التطبيق إعادة تشغيل لتطبيق اتجاه النص.\nL'application doit redémarrer pour appliquer la direction du texte.",
        [
          {
            text: "إعادة التشغيل / Redémarrer",
            onPress: async () => {
              try {
                await Updates.reloadAsync();
              } catch {
              }
            },
          },
        ]
      );
    }
  };

  const t = (key: string) => translations[lang]?.[key] ?? translations.ar[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, isRTL: lang === "ar", t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLang = () => useContext(LanguageContext);
