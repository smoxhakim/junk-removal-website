// Homepage content only the owner can supply. Until they do, each entry is null
// and the page shows a clearly marked placeholder in its place (DESIGN.md
// "Photography": never a stock or AI-generated photo, never invented copy).
// Photos go in /public (or the R2 bucket once it exists) with alt text that
// describes the job or the person's role.

export type OwnerPhoto = { src: string; alt: string };

export type HomeContent = {
  /** Crew or truck photo: 4:3 on phones, 3:2 on desktop; the likely LCP element. */
  heroPhoto: OwnerPhoto | null;
  /** A few plain sentences about the crew, in the owner's words. */
  crewIntro: string | null;
  /** Two crew portraits (4:5). Names and roles only if the owner adds them to the alt text. */
  crewPhotos: [OwnerPhoto | null, OwnerPhoto | null];
};

export const HOME_CONTENT: HomeContent = {
  heroPhoto: null,
  crewIntro: null,
  crewPhotos: [null, null],
};

/** Shown in place of copy the owner has not written yet. */
export const COPY_PLACEHOLDER_TEXT = 'Placeholder: the owner writes this.';

/** Shown in place of a business fact the owner has not supplied yet. */
export const FACT_PLACEHOLDER_TEXT = 'Placeholder: owner to confirm';
