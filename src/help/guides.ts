export type Guide = {
  title: string;
  introduction: string;
  topicHeading?: string;
  topics: Record<string, string>;
  links?: { label: string; href: string }[];
};

export const entranceHint = "Open sign-in, account creation or password recovery.";
export const rememberHint =
  "Keep me signed in on this device. Use only on a private device. This preview saves nothing.";

const landing: Guide = {
  title: "Finding your way",
  introduction: "Choose Enter Your Imagination or open a form below. Account services are temporarily unavailable. Use sample details only.",
  links: [
    { label: "Login", href: "/login" },
    { label: "Create Account", href: "/login?tab=create" },
    { label: "Recover", href: "/login?tab=recover" },
  ],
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
  title: "Account access",
  introduction: "Choose Login, Create Account or Recover. Use sample details only. No one can sign in, create an account or send email here yet.",
  topics: {
    "Username or Email": "Use the username or email address associated with your account. Your display name can be different.",
    "Remember Me": rememberHint,
    "Create Account": "Enter a display name for others to see, a permanent username for sign-in, your email address and a password. Existing players don’t need to register again.",
    "Choosing a username": "Choose 3–30 characters using letters A–Z, numbers, periods or underscores. Capitalization doesn’t make a name unique. Availability can only be checked once registration is connected.",
    "Email Address": "Use an address you can access for sign-in and password recovery. Include the full address, such as name@example.com.",
    "Password and Confirm Password": "Choose 8–128 characters. Type or paste the same password into both fields, including any spaces. You can use a password manager.",
    "Show or hide a password": "Show reveals only the adjoining field. Choose Hide before someone else can see it. Switching tabs clears both password fields.",
    "Recover an account": "Enter your account email, then follow the newest recovery link and confirm a new password. The preview shows examples without sending email or validating a real link.",
    "Errors and disabled controls": "Submit to check your entries. Correct the message beside the first highlighted field and try again. While the form is being checked, its controls pause to prevent duplicate submissions.",
    "Back to Home": "Use Back to Home or the Serrian Tide title to leave the forms. Unfinished entries are kept only while switching tabs on this page.",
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
