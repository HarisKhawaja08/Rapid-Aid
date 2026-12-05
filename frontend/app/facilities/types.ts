import type { Point } from "../incident-map";

export const facilityTypes = {
  ambulance: "Medical facility", police: "Police station", fire_truck: "Fire station", rescue: "Rescue station",
};

export type Facility = Point & {
  id: number; name: string; kind: keyof typeof facilityTypes; email: string; phone: string;
  registration_details: {contact_name: string; address: string; staff_count: number; staff_roles: string; equipment: string} | null;
  status: "pending" | "approved" | "declined";
};
