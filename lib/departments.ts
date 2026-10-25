export type DepartmentCode = "LAPD" | "LASD" | "CHP" | "LAFD" | "DISPATCH" | "AMR";

export const DEPARTMENT_NAMES: Record<DepartmentCode, string> = {
  LAPD: "Los Angeles Police Department",
  LASD: "Los Angeles Sheriff's Department",
  CHP: "California Highway Patrol",
  LAFD: "Los Angeles Fire Department",
  DISPATCH: "California Law Keepers Dispatch",
  AMR: "American Medical Response",
};

export function isDepartmentCode(value: string): value is DepartmentCode {
  return value in DEPARTMENT_NAMES;
}

/** Départements acceptant des candidatures en ce moment — à mettre à jour au fil des ouvertures de WL. */
export const OPEN_DEPARTMENTS: DepartmentCode[] = ["CHP", "DISPATCH", "AMR"];
