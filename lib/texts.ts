import type { Locale } from "./locales";

export interface Texts {
  articles: string;
  noArticles: string;
  previous: string;
  next: string;
  pagination: string;
  language: string;
  loading: string;
  notFound: string;
  toArticles: string;
  errorTitle: string;
  errorText: string;
  retry: string;
  draftTitle: string;
  draftNotice: string;
  draftExpired: string;
  draftElsewhere: string;
  openDraft: string;
  exitPreview: string;
}

// The site's own texts. The content comes from the host; a locale added to lib/locales.ts does not compile without its texts.
const texts: Record<Locale, Texts> = {
  en: {
    articles: "Articles",
    noArticles: "No articles yet.",
    previous: "Previous",
    next: "Next",
    pagination: "Pagination",
    language: "Language",
    loading: "Loading…",
    notFound: "Page not found",
    toArticles: "Go to the articles",
    errorTitle: "Something went wrong",
    errorText: "The content could not be loaded.",
    retry: "Try again",
    draftTitle: "Draft preview",
    draftNotice: "You are viewing a draft preview.",
    draftExpired: "This preview has expired. Open it again from the admin, or exit to the published site.",
    draftElsewhere: "This page is not the article being previewed.",
    openDraft: "Open the draft",
    exitPreview: "Exit preview",
  },
  fr: {
    articles: "Articles",
    noArticles: "Aucun article pour le moment.",
    previous: "Précédent",
    next: "Suivant",
    pagination: "Pagination",
    language: "Langue",
    loading: "Chargement…",
    notFound: "Page introuvable",
    toArticles: "Voir les articles",
    errorTitle: "Une erreur est survenue",
    errorText: "Le contenu n’a pas pu être chargé.",
    retry: "Réessayer",
    draftTitle: "Aperçu du brouillon",
    draftNotice: "Vous consultez l’aperçu d’un brouillon.",
    draftExpired: "Cet aperçu a expiré. Rouvrez-le depuis l’administration, ou revenez au site publié.",
    draftElsewhere: "Cette page n’est pas l’article en cours d’aperçu.",
    openDraft: "Ouvrir le brouillon",
    exitPreview: "Quitter l’aperçu",
  },
};

export function textsOf(locale: Locale): Texts {
  return texts[locale];
}
