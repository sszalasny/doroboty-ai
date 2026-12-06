import { useEffect } from "react";
import { useLocation } from "react-router";
import { ANALYTICS_ROUTE_CHANGE } from "./route-events";

export function AnalyticsRouteTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.dispatchEvent(new Event(ANALYTICS_ROUTE_CHANGE));
  }, [pathname]);
  return null;
}
