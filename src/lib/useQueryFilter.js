"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

// True when the value is a non-empty string that is either always allowed
// (allowedValues === null) or listed in allowedValues.
const isAllowedValue = (candidate, allowedValues) =>
  Boolean(candidate) &&
  (allowedValues === null || allowedValues.includes(candidate));

// Keeps a dashboard list filter in the URL (for example ?status=Pending).
// Overview stat cards link to these URLs, so one click opens the matching
// filtered list and the browser Back button returns to the overview.
//
// Returns [value, setValue]. Picking the default value removes the parameter
// so the URL stays clean (for example /dashboard/admin/orders). A value that
// is not in allowedValues (for example a hand-typed ?status=Bogus) falls back
// to the default and is removed from the URL.
export const useQueryFilter = (param, defaultValue, allowedValues = null) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const requested = searchParams.get(param) || "";
  const value = isAllowedValue(requested, allowedValues)
    ? requested
    : defaultValue;

  const replaceParam = useCallback(
    (nextValue) => {
      const params = new URLSearchParams(searchParams.toString());

      if (!nextValue || nextValue === defaultValue) {
        params.delete(param);
      } else {
        params.set(param, nextValue);
      }

      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    },
    [defaultValue, param, pathname, router, searchParams]
  );

  // Drop values the page does not recognise so the URL always matches the list.
  useEffect(() => {
    if (requested && !isAllowedValue(requested, allowedValues)) {
      replaceParam(defaultValue);
    }
  }, [allowedValues, defaultValue, replaceParam, requested]);

  const setValue = useCallback(
    (nextValue) => {
      const next = isAllowedValue(nextValue, allowedValues)
        ? nextValue
        : defaultValue;
      replaceParam(next);
    },
    [allowedValues, defaultValue, replaceParam]
  );

  return [value, setValue];
};
