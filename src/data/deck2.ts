/* The new case-study deck (/deck), one entry per slide. Each `kind` is a
   template in components/deck2/Deck2.astro. */

export type Slide = {
  kind: "statement";
  /** the small uppercase label over the rule */
  label: string;
  /** the statement itself; \n forces a line break */
  text: string;
};

export const deckTitle = "Valentina Padure case study presentation";

export const slides: Slide[] = [
  {
    kind: "statement",
    label: "Problem statement",
    text: "The increasing complexity\nand security risks associated\nwith managing digital assets\nin an interconnected world",
  },
];
