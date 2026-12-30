import {review} from "./review.mjs";

export function communityGallery(folder){
  return review(folder,{
    "The Commons":{"commons-1920":"Desktop · 1920 × 1080","commons-1600":"Desktop · 1600 × 900","commons-1366":"Laptop · 1366 × 768",
      "commons-1280":"Laptop · 1280 × 720","commons-1024":"Tablet · 1024 × 768","commons-768":"Tablet · 768 × 1024",
      "commons-390":"Phone · 390 × 844","commons-360":"Phone · 360 × 800"},
    "Meeting members":{welcome:"First visit",guide:"Guided tour",request:"Incoming request",direct:"Private conversation",privacy:"Privacy settings",notices:"Notifications"},
    "Mobile navigation":{"mobile-rooms":"Rooms","mobile-people":"Members","mobile-privacy":"Privacy","mobile-guide":"Walkthrough"},
    "Community Management":{staff:"Full community permissions","staff-guide":"Moderation tour",muted:"Timed mute",delegated:"Limited moderator","delegated-guide":"Filtered staff guidance"}
  },"Phase 2A","Rooms, reports and messages shown here are synthetic examples. The Commons remains In Development.");
}
