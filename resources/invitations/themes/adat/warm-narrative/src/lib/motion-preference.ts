export function motionPreference(animation: boolean | null | undefined, reduced: boolean | null) {
  return {
    enabled: animation ?? !reduced,
    mode: animation === true ? "never" as const : animation === false ? "always" as const : "user" as const,
    attribute: animation === true ? "full" : animation === false ? "reduced" : "user",
  };
}
