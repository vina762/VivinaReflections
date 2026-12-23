import type { ContentLanguage } from '../types';

export interface UiCopy {
  nav: {
    home: string;
    startHere: string;
    blog: string;
    listen: string;
    watch: string;
    journey: string;
    support: string;
    resources: string;
    about: string;
    contact: string;
    compass: string;
    sevenDays: string;
    quietShelf: string;
    search: string;
    privacy: string;
    getFreeJournal: string;
  };
  formats: {
    heading: string;
    sub: string;
    all: string;
    read: string;
    readDesc: string;
    listen: string;
    listenDesc: string;
    watch: string;
    watchDesc: string;
  };
  shelf: {
    title: string;
    subtitle: string;
    save: string;
    saved: string;
    emptyTitle: string;
    emptyBody: string;
    localNotice: string;
  };
  sevenDays: {
    title: string;
    subtitle: string;
    markComplete: string;
    completed: string;
    privateNoteLabel: string;
    privateNoteHint: string;
  };
  languageNotice: string | null;
}

const EN_COPY: UiCopy = {
  nav: {
    home: 'Home',
    startHere: 'Start Here',
    blog: 'The Blog',
    listen: 'Listen',
    watch: 'Watch',
    journey: 'Your Journey',
    support: 'Find Support',
    resources: 'Resources',
    about: 'About',
    contact: 'Contact',
    compass: 'Reflection Compass',
    sevenDays: 'Seven Days of Reflection',
    quietShelf: 'My Quiet Shelf',
    search: 'Search',
    privacy: 'Privacy controls',
    getFreeJournal: 'Get the Free Journal',
  },
  formats: {
    heading: 'Choose how you would like to pause today.',
    sub: 'Read, listen, or watch at your own pace—no account or registration needed.',
    all: 'All formats',
    read: 'Read',
    readDesc: 'Essays, written reflections, and printable guides for quiet focus.',
    listen: 'Listen',
    listenDesc: 'Unhurried audio series with notes, transcripts, and reflection prompts.',
    watch: 'Watch',
    watchDesc: 'Privacy-enhanced video stories with accessible descriptions.',
  },
  shelf: {
    title: 'My Quiet Shelf',
    subtitle:
      'Reflections, audio notes, videos, exercises, and worksheets you saved to revisit later. Stored only on this device—no account required.',
    save: 'Save to Shelf',
    saved: 'Saved',
    emptyTitle: 'Your quiet shelf is open and waiting.',
    emptyBody:
      'As you read, listen, watch, or browse worksheets, select "Save to Shelf" on anything you want to keep close.',
    localNotice:
      'Stored strictly in your browser on this device. Nothing on your shelf is uploaded or shared.',
  },
  sevenDays: {
    title: 'Seven Days of Reflection',
    subtitle:
      'One gentle, practical focus per day—to read, write down privately, or print beside your notebook.',
    markComplete: 'Mark day complete',
    completed: 'Completed',
    privateNoteLabel: 'Your private note for today',
    privateNoteHint: 'Saved only in your browser on this device (never sent to a server).',
  },
  languageNotice: null,
};

const SW_COPY: UiCopy = {
  nav: {
    home: 'Nyumbani',
    startHere: 'Anza Hapa',
    blog: 'Makala',
    listen: 'Sikiliza',
    watch: 'Tazama',
    journey: 'Safari Yako',
    support: 'Pata Msaada',
    resources: 'Rasilimali',
    about: 'Kuhusu',
    contact: 'Wasiliana',
    compass: 'Dira ya Tafakari',
    sevenDays: 'Siku Saba za Tafakari',
    quietShelf: 'Rafu Yangu Tulivu',
    search: 'Tafuta',
    privacy: 'Udhibiti wa faragha',
    getFreeJournal: 'Pata Jarida la Bure',
  },
  formats: {
    heading: 'Chagua njia unayotaka kutafakari leo.',
    sub: 'Soma, sikiliza, au tazama kwa utulivu wako—hakuna akaunti wala usajili unaohitajika.',
    all: 'Aina zote',
    read: 'Soma',
    readDesc: 'Makala, tafakari zilizoandikwa, na miongozo inayoweza kuchapishwa.',
    listen: 'Sikiliza',
    listenDesc: 'Mfululizo wa sauti wenye muhtasari, maandishi, na maswali ya tafakari.',
    watch: 'Tazama',
    watchDesc: 'Video za hadithi na tafakari zenye maelezo ya ufikivu.',
  },
  shelf: {
    title: 'Rafu Yangu Tulivu',
    subtitle:
      'Makala, sauti, video, mazoezi, na karatasi za kazi ulizohifadhi ili urudie baadaye. Zinahifadhiwa kwenye kifaa hiki pekee—bila akaunti.',
    save: 'Hifadhi Kwenye Rafu',
    saved: 'Imehifadhiwa',
    emptyTitle: 'Rafu yako tulivu bado haina vitu.',
    emptyBody:
      'Unaposoma, kusikiliza, kutazama, au kuchagua mazoezi, bonyeza "Hifadhi Kwenye Rafu" ili kuweka unayotaka karibu.',
    localNotice:
      'Vitu vyote vinahifadhiwa kwenye kivinjari cha kifaa hiki pekee. Havipakiwi wala kushirikiwa.',
  },
  sevenDays: {
    title: 'Siku Saba za Tafakari',
    subtitle:
      'Hatua moja tulivu na ya vitendo kwa kila siku—kwa kusoma, kuandika faraghani, au kuchapisha.',
    markComplete: 'Weka kuwa imekamilika',
    completed: 'Imekamilika',
    privateNoteLabel: 'Maelezo yako ya faragha ya leo',
    privateNoteHint: 'Yanahifadhiwa kwenye kifaa hiki pekee (hayatumwi kwenye seva).',
  },
  languageNotice:
    'Lugha ya Kiswahili imewekwa kwa kiolesura cha msingi. Makala kamili za uhariri kwa sasa zipo kwa Kiingereza wakati tafsiri za Kiswahili zinaandaliwa.',
};

export function getUiCopy(language: ContentLanguage): UiCopy {
  return language === 'sw' ? SW_COPY : EN_COPY;
}

export const LANGUAGE_OPTIONS: { value: ContentLanguage; label: string; nativeLabel: string }[] = [
  { value: 'en', label: 'English', nativeLabel: 'English' },
  { value: 'sw', label: 'Kiswahili', nativeLabel: 'Kiswahili' },
];
