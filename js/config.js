const REPO = 'https://github.com/oberortm/taschenrechner';

export const LINKS = {
  repo: REPO,
  bewerten: REPO,
  feedback: `${REPO}/issues/new`,
};

// Die anderen Apps aus dem Dreiteiler. Sobald hier eine Adresse steht, erscheint der Eintrag in den Einstellungen.
export const ANDERE_APPS = [
  { name: 'Wetter', icon: 'wetter', url: '' },
  { name: 'Radio', icon: 'radio', url: '' },
];

// Offenlegung nach § 25 Mediengesetz, steht in der App unter „Über“.
export const MEDIENINHABER = { name: 'Maximilian Oberortner', ort: 'Klagenfurt' };
