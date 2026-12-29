export type Guide = {
  title: string;
  introduction: string;
  topicHeading?: string;
  topics: Record<string, string>;
};

export const entranceHint =
  "View account options. Sign-in is temporarily unavailable.";

const landing: Guide = {
  title: "Finding your way",
  introduction: "Choose Enter Your Imagination for sign-in, registration and password recovery options. These services are temporarily unavailable here.",
  topicHeading: "On the existing site",
  topics: {
    "Existing accounts": "Your account is unchanged. You don’t need to register again.",
    "G.O.D.": "G.O.D. means the person running your game.",
    "The Heavens": "G.O.D. authoring and campaign-management tools, including Races, Creatures, Skills, Items and NPCs.",
    Worlds: "A private narrative workshop for worlds, historical eras and entries, with an interactive timeline and chronological reading view.",
    "The Realms": "Player campaign access, Character creation and management, advancement, Spellbooks and magic tools.",
    "Access and Switch Path": "Return to Access or use Switch Path to enter another role available to your account. This does not change the selected Character’s game rules.",
  },
};

const accounts: Guide = {
  title: "Account options",
  introduction: "Sign-in, registration and password recovery are temporarily unavailable here. This version does not collect account details.",
  topics: {
    "Existing accounts": "Keep using your existing account on the original site. There is no need to create a new one.",
    "Returning home": "Select the Serrian Tide title or Return to the beginning to get back to the landing page.",
  },
};

const navigation: Guide = {
  title: "Returning home",
  introduction: "Use Return to the beginning to get back to the Serrian Tide landing page.",
  topics: {},
};

const guides: Record<string, Guide> = {
  "/": landing,
  "/login": accounts,
  "/register": accounts,
  "/forgot-password": accounts,
};

export function guideFor(pathname: string): Guide {
  return guides[pathname] ?? navigation;
}
