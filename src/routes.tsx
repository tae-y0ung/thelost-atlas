import type { RouteObject } from "react-router";
import App from "./App";
import Home from "./pages/Home";
import { MapView, Maps, Missing } from "./pages/DiaryPages";
import { Favorites, Records } from "./pages/RecordShelf";
import { Write } from "./pages/Write";
import { NewMap } from "./pages/NewMap";
import { WritingCalendar, WritingStats } from "./pages/WritingHabits";
import { DesignSettings } from "./pages/DesignSettings";

// Every page of the app is listed here, and only here. main.tsx builds the router from this
// array and exposes it as window.__baze.routes so the BAZE preview can list the pages.
// App (src/App.tsx) is the shell around every page; it renders the current page in <Outlet />.
// A page only the owner opens carries handle: { owner: true }: the preview's page list groups it
// apart from the visitor pages. The owner layer is in src/owner/ (src/owner/OWNER.md).
export const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: "write", element: <Write /> },
      { path: "map", element: <MapView /> },
      { path: "maps", element: <Maps /> },
      { path: "maps/new", element: <NewMap /> },
      { path: "records", element: <Records /> },
      { path: "favorites", element: <Favorites /> },
      { path: "calendar", element: <WritingCalendar /> },
      { path: "stats", element: <WritingStats /> },
      { path: "settings", element: <DesignSettings /> },
      { path: "*", element: <Missing /> },
    ],
  },
];
