import type { State } from "./model";

export const TAB_PERSON_KEY = "doroboty.prototype.tab-person.v1";

export function mergeSharedState(current: State, incoming: State): State {
  return {
    ...incoming,
    activePersonId: incoming.people.some((person) => person.id === current.activePersonId)
      ? current.activePersonId
      : null,
  };
}

export function restoreTabPerson(state: State, tabPerson: string | null): State {
  if (tabPerson === null) return state;
  return {
    ...state,
    activePersonId: state.people.some((person) => person.id === tabPerson) ? tabPerson : null,
  };
}
