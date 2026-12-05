import type { FilterState } from "../components/FiltersModal";
import type { Activity, Environment } from "../types/activity";

export function matchesEnvironment(activity: Activity, selected?: Environment[]) {
  if (!selected?.length || selected.includes("Any Environment")) return true;
  return (activity.environments ?? [activity.environment]).some((value) =>
    selected.includes(value),
  );
}

export function matchesActivityFilter(
  activity: Activity,
  filters: FilterState,
  searchText: string,
): boolean {
  if (
    filters.duration &&
    filters.duration.length > 0 &&
    !filters.duration.some(
      (range) => !(activity.duration.max < range.min || activity.duration.min > range.max),
    )
  ) {
    return false;
  }

  if (
    filters.gradeLevel &&
    filters.gradeLevel.length > 0 &&
    !filters.gradeLevel.some(
      (range) => !(activity.gradeLevel.max < range.min || activity.gradeLevel.min > range.max),
    )
  ) {
    return false;
  }

  if (
    filters.groupSize &&
    filters.groupSize.length > 0 &&
    !filters.groupSize.some(
      (range) => !(activity.groupSize.max < range.min || activity.groupSize.min > range.max),
    )
  ) {
    return false;
  }

  if (!matchesEnvironment(activity, filters.environment)) return false;

  if (filters.energyLevel && activity.energyLevel !== filters.energyLevel) {
    return false;
  }

  if (searchText.trim().length > 0) {
    const normalizedSearch = searchText.trim().toLowerCase();
    return (
      activity.title.toLowerCase().includes(normalizedSearch) ||
      activity.description.toLowerCase().includes(normalizedSearch)
    );
  }

  return true;
}
